/* ============================================
   CONTACT FORM HANDLER - Teanbris Studio
   Backend: /api/contact with Netlify and Firestore fallbacks
   ============================================ */

(function () {
    'use strict';

    const DRAFT_KEY = 'teanbris_contact_draft_v2';
    const MESSAGE_LIMIT = 2000;

    function safeJsonParse(text) {
        if (!text) return {};
        try {
            return JSON.parse(text);
        } catch (_) {
            return { message: text };
        }
    }

    async function postJson(url, payload) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(payload),
                signal: controller.signal
            });

            const raw = await response.text();
            const data = safeJsonParse(raw);
            if (!response.ok || data.success !== true) {
                throw new Error(data.message || 'Request failed');
            }

            return data;
        } finally {
            clearTimeout(timeout);
        }
    }

    function sanitizeText(value) {
        return String(value || '').trim();
    }

    async function mirrorContactToFirestore(payload) {
        // Wait briefly for firebase-config.js modular handles
        for (let i = 0; i < 40; i++) {
            if (window._db && window._firestoreModule) break;
            await new Promise((r) => setTimeout(r, 50));
        }
        if (!window._db || !window._firestoreModule) return;

        const fs = window._firestoreModule;
        const ref = await fs.addDoc(fs.collection(window._db, 'contact-submissions'), {
            name: payload.name,
            email: payload.email,
            phone: payload.phone || '',
            service: payload.service || 'General Inquiry',
            message: payload.message,
            submittedAt: fs.serverTimestamp(),
            source: 'website-contact-form',
            status: 'new',
            deliveryStatus: 'stored-client-fallback'
        });
        return ref.id;
    }

    function getPayload() {
        return {
            name: sanitizeText(document.getElementById('name')?.value),
            email: sanitizeText(document.getElementById('email')?.value),
            phone: sanitizeText(document.getElementById('phone')?.value),
            service: sanitizeText(document.getElementById('service')?.value),
            message: sanitizeText(document.getElementById('message')?.value),
            _honey: sanitizeText(document.getElementById('honey-field')?.value),
            website: sanitizeText(document.querySelector('input[name=\"website\"]')?.value),
            formStartedAt: Number(document.querySelector('input[name=\"formStartedAt\"]')?.value || 0)
        };
    }

    function trackEvent(eventName, params) {
        if (typeof window.trackTeanbrisEvent === 'function') {
            window.trackTeanbrisEvent(eventName, params || {});
        }
    }

    function validatePayload(payload) {
        if (!payload.name || !payload.email || !payload.message) {
            return 'Please fill in all required fields.';
        }

        if (payload.name.length < 2) {
            return 'Please enter your full name.';
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(payload.email)) {
            return 'Please provide a valid email address.';
        }

        if (payload.phone) {
            const phoneRegex = /^[+()\-.\s0-9]{7,20}$/;
            if (!phoneRegex.test(payload.phone)) {
                return 'Please provide a valid phone number, or leave it blank.';
            }
        }

        if (payload.message.length < 20) {
            return 'Please add a few more details so we can understand your scope.';
        }

        if (payload.message.length > MESSAGE_LIMIT) {
            return 'Project details are too long. Please keep within 2000 characters.';
        }

        return null;
    }

    function saveDraft(form) {
        if (!form) return;
        const payload = getPayload();
        localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    }

    function loadDraft() {
        const raw = localStorage.getItem(DRAFT_KEY);
        if (!raw) return null;

        try {
            return JSON.parse(raw);
        } catch (_) {
            return null;
        }
    }

    function setCounter(textarea, counter) {
        if (!textarea || !counter) return;
        const length = textarea.value.length;
        counter.textContent = length + ' / ' + MESSAGE_LIMIT;
    }

    function refreshFormStartedAt() {
        const startedAt = document.querySelector('input[name=\"formStartedAt\"]');
        if (startedAt) {
            startedAt.value = String(Date.now());
        }
    }

    function initContactForm() {
        const form = document.getElementById('contact-form');
        if (!form) return;

        const statusBox = document.getElementById('form-status');
        const submitBtn = form.querySelector('button[type="submit"]');
        const submitText = submitBtn ? submitBtn.querySelector('span') : null;
        const defaultText = submitText ? submitText.textContent : 'Submit Requirement';

        const messageInput = document.getElementById('message');
        const counter = document.getElementById('message-counter');

        const showStatus = (message, type) => {
            if (!statusBox) return;
            statusBox.textContent = message;
            statusBox.className = type ? 'form-status ' + type : 'form-status';
            statusBox.style.display = 'block';
        };

        const clearStatus = () => {
            if (!statusBox) return;
            statusBox.className = 'form-status';
            statusBox.textContent = '';
            statusBox.style.display = 'none';
        };

        const setSubmitting = (isSubmitting) => {
            if (!submitBtn) return;
            submitBtn.disabled = isSubmitting;
            if (submitText) {
                submitText.textContent = isSubmitting ? 'Sending...' : defaultText;
            }
        };

        const draft = loadDraft();
        if (draft) {
            if (draft.name) document.getElementById('name').value = draft.name;
            if (draft.email) document.getElementById('email').value = draft.email;
            if (draft.phone) document.getElementById('phone').value = draft.phone;
            if (draft.service) document.getElementById('service').value = draft.service;
            if (draft.message) document.getElementById('message').value = draft.message.slice(0, MESSAGE_LIMIT);
        }

        const serviceFromQuery = new URLSearchParams(window.location.search).get('service');
        if (serviceFromQuery && !document.getElementById('service').value) {
            const serviceSelect = document.getElementById('service');
            const options = Array.from(serviceSelect.options);
            const matched = options.find((option) =>
                option.value.toLowerCase() === serviceFromQuery.toLowerCase()
            );
            if (matched) {
                serviceSelect.value = matched.value;
            }
        }

        setCounter(messageInput, counter);

        form.querySelectorAll('input, select, textarea').forEach((field) => {
            field.addEventListener('input', () => {
                clearStatus();
                saveDraft(form);
                if (field.id === 'message') {
                    setCounter(messageInput, counter);
                }
            });
        });

        form.addEventListener('submit', async (event) => {
            event.preventDefault();

            const honeyField = document.getElementById('honey-field');
            if (honeyField && honeyField.value) {
                showStatus('Thanks. We will be in touch soon.', 'success');
                form.reset();
                localStorage.removeItem(DRAFT_KEY);
                setCounter(messageInput, counter);
                refreshFormStartedAt();
                trackEvent('contact_spam_blocked', { event_category: 'form' });
                return;
            }

            const payload = getPayload();
            const validationError = validatePayload(payload);
            if (validationError) {
                showStatus(validationError, 'error');
                return;
            }

            setSubmitting(true);
            showStatus('Sending your message...', 'info');
            trackEvent('contact_form_submit_started', {
                event_category: 'form',
                service: payload.service || 'General'
            });

            try {
                // Firebase Hosting and the local Express server both expose /api/contact.
                // Netlify remains a deployment fallback. If neither transport is reachable,
                // the Firestore mirror still preserves the enquiry for the admin queue.
                let response = null;
                let transportError = null;
                try {
                    response = await postJson('/api/contact', payload);
                } catch (apiErr) {
                    transportError = apiErr;
                    try {
                        response = await postJson('/.netlify/functions/contact', payload);
                    } catch (netlifyErr) {
                        transportError = netlifyErr;
                    }
                }

                // The Firebase function already persisted the record. Other hosting paths
                // are mirrored so the admin Contacts panel always has one source of truth.
                let mirrored = Boolean(response && response.stored);
                if (!mirrored) {
                    try {
                        mirrored = Boolean(await mirrorContactToFirestore(payload));
                    } catch (fsErr) {
                        console.warn('[contact] Firestore mirror failed:', fsErr && fsErr.message);
                    }
                }

                if (!mirrored && !response?.emailed) {
                    throw transportError || new Error('The message could not be saved.');
                }

                showStatus(
                    (response?.stored || response?.emailed) && response?.message
                        ? response.message
                        : 'Your message has been saved. Our team will review it shortly.',
                    'success'
                );
                form.reset();
                localStorage.removeItem(DRAFT_KEY);
                setCounter(messageInput, counter);
                refreshFormStartedAt();
                trackEvent('generate_lead', {
                    event_category: 'conversion',
                    event_label: payload.service || 'General Inquiry',
                    value: 1
                });
            } catch (error) {
                console.error('Contact submission failed:', error);
                showStatus(
                    error.message || 'Something went wrong. Please email us directly at official@teanbrisstudio.in',
                    'error'
                );
                trackEvent('contact_form_submit_failed', {
                    event_category: 'form',
                    error_message: error?.message || 'unknown'
                });
            } finally {
                setSubmitting(false);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initContactForm);
    } else {
        initContactForm();
    }
})();
