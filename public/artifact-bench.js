(function () {
    'use strict';

    const MODALITY_META = {
        speech: {
            kicker: '01 · Speech and audio',
            title: 'Turn-level speaker capture, ready for ASR and voice agents.',
            desc: 'Click any utterance bar to inspect turn boundaries, acoustic notes, and exception routing before packaging.',
            rows: [
                ['Capture modes', 'Read · Spontaneous · Paired'],
                ['Audio formats', 'WAV / FLAC + JSONL manifest'],
                ['Review path', 'Auto signal gate + native listening']
            ],
            href: '/speech-data-collection',
            cta: 'Explore speech data guide'
        },
        vision: {
            kicker: '02 · Image and video',
            title: 'Explicit boundary rules instead of ambiguous boxes.',
            desc: 'Click a bounding box on the image to inspect occlusion rules and review routing live.',
            rows: [
                ['Primitives', 'Classify · Detect · Segment · Track'],
                ['Export schemas', 'COCO JSON · YOLO · JSONL'],
                ['Review path', 'Geometry check + edge-case review']
            ],
            href: '/image-video-annotation',
            cta: 'Explore vision annotation guide'
        },
        rlhf: {
            kicker: '03 · RLHF and evaluation',
            title: 'Preference data with the reasoning attached.',
            desc: 'Select Response A, Tie, or Response B below to watch the live JSONL preference record update in real time.',
            rows: [
                ['Task formats', 'Pairwise · Pointwise · Red-team'],
                ['Export schemas', 'JSONL preference pairs + rubric ID'],
                ['Review path', 'Pilot calibration + adjudication']
            ],
            href: '/human-evaluation-rlhf',
            cta: 'Explore human evaluation guide'
        },
        qa: {
            kicker: '04 · Quality gate',
            title: 'Trace every accepted batch back to the original brief.',
            desc: 'Toggle any gate check below to simulate batch readiness and inspect the updated handover manifest.',
            rows: [
                ['Gate structure', 'Schema · Coverage · Human · Adjudicate'],
                ['Audit record', 'Guideline version + limits log'],
                ['Scope option', 'Integrated or third-party audit']
            ],
            href: '/ai-data-quality-assurance',
            cta: 'Explore data quality guide'
        }
    };

    const HERO_PROGRAMS = {
        speech: {
            title: 'Indian Language Speaker Registration Form',
            id: 'lBpzydH2qehXGKxg8FlM',
            spec: 'WAV / FLAC · Speaker manifests',
            href: '/projects',
            cta: 'Inspect live project',
            stages: {
                capture: [
                    'Native & regional speaker eligibility screening',
                    'Acoustic environment & consent verification logged',
                    'Utterance batches assigned per language brief'
                ],
                review: [
                    'Automated clipping, silence, and format checks',
                    'Native listening QA on sampled conversation turns',
                    'Overlaps and noise exceptions routed to reviewers'
                ],
                deliver: [
                    'Clean audio bundles paired with JSONL manifests',
                    'Guideline version and known limits recorded',
                    'Audit trail preserved in soft-archived ledger'
                ]
            }
        },
        vision: {
            title: 'Object Image Collection Project',
            id: 'ljJmwNupnkkwFQw0EmAF',
            spec: 'COCO JSON / YOLO · Field imagery',
            href: '/projects',
            cta: 'Inspect live project',
            stages: {
                capture: [
                    'Real-world smartphone capture against scene checklist',
                    'Lighting, angle, and distance diversity tracked',
                    'Participant code linked atomically under approved vendor'
                ],
                review: [
                    'Duplicate, blur, and resolution screening automated',
                    'Boundary tightness and occlusion labels spot-checked',
                    'Ambiguous classes escalated for adjudication'
                ],
                deliver: [
                    'Structured image exports with verified class map',
                    'Rejection reasons logged for traceable rework',
                    'Ready for downstream training and evaluation pipelines'
                ]
            }
        }
    };

    function initHeroConsole() {
        const consoleEl = document.getElementById('v3-hero-console');
        if (!consoleEl) return;

        let activeProg = 'speech';
        let activeStage = 'capture';

        const progBtns = Array.from(consoleEl.querySelectorAll('[data-hc-prog]'));
        const stageBtns = Array.from(consoleEl.querySelectorAll('[data-hc-stage]'));
        const checksEl = consoleEl.querySelector('#v3-hc-checks');
        const specEl = consoleEl.querySelector('#v3-hc-spec');
        const linkEl = consoleEl.querySelector('#v3-hc-link');

        function render() {
            const prog = HERO_PROGRAMS[activeProg];
            if (!prog) return;
            progBtns.forEach((b) => b.setAttribute('aria-selected', String(b.getAttribute('data-hc-prog') === activeProg)));
            stageBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-hc-stage') === activeStage)));
            if (checksEl) {
                const items = prog.stages[activeStage] || [];
                checksEl.innerHTML = items.map((text) =>
                    `<li><i data-lucide="check-circle-2"></i><span>${text}</span></li>`
                ).join('');
            }
            if (specEl) specEl.textContent = prog.spec;
            if (linkEl) linkEl.href = prog.href;
            if (window.lucide && typeof window.lucide.createIcons === 'function') {
                window.lucide.createIcons();
            }
        }

        progBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                activeProg = btn.getAttribute('data-hc-prog');
                render();
            });
        });
        stageBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                activeStage = btn.getAttribute('data-hc-stage');
                render();
            });
        });
        render();
    }

    function initBentoSpotlight() {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        document.querySelectorAll('.v3-bento-card').forEach((card) => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                card.style.setProperty('--mx', `${((e.clientX - rect.left) / rect.width) * 100}%`);
                card.style.setProperty('--my', `${((e.clientY - rect.top) / rect.height) * 100}%`);
            });
        });
    }

    function initArtifactBench() {
        const bench = document.getElementById('tf-artifact-bench');
        if (!bench) return;

        const tabs = Array.from(bench.querySelectorAll('[data-bench-tab]'));
        const panels = Array.from(bench.querySelectorAll('[data-bench-panel]'));
        const viewBtns = Array.from(bench.querySelectorAll('[data-bench-view-btn]'));
        const kickerEl = bench.querySelector('#tf-side-kicker');
        const titleEl = bench.querySelector('#tf-side-title');
        const descEl = bench.querySelector('#tf-side-desc');
        const metaEl = bench.querySelector('#tf-side-meta');
        const linkEl = bench.querySelector('#tf-side-link');

        function selectTab(key) {
            const info = MODALITY_META[key];
            if (!info) return;
            tabs.forEach((tab) => tab.setAttribute('aria-selected', String(tab.getAttribute('data-bench-tab') === key)));
            panels.forEach((panel) => panel.classList.toggle('is-active', panel.getAttribute('data-bench-panel') === key));
            if (kickerEl) kickerEl.textContent = info.kicker;
            if (titleEl) titleEl.textContent = info.title;
            if (descEl) descEl.textContent = info.desc;
            if (linkEl) {
                linkEl.href = info.href;
                linkEl.textContent = info.cta + ' ↗';
            }
            if (metaEl) {
                metaEl.innerHTML = info.rows.map(([label, val]) => `<div><dt>${label}</dt><dd>${val}</dd></div>`).join('');
            }
        }

        function selectView(view) {
            bench.setAttribute('data-bench-view', view);
            viewBtns.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.getAttribute('data-bench-view-btn') === view)));
        }

        tabs.forEach((tab) => tab.addEventListener('click', () => selectTab(tab.getAttribute('data-bench-tab'))));
        viewBtns.forEach((btn) => btn.addEventListener('click', () => selectView(btn.getAttribute('data-bench-view-btn'))));

        // Interactive Speech timeline inspection + playhead sweep
        const speechStatus = bench.querySelector('#v3-speech-status');
        const timeline = bench.querySelector('.tf-timeline');
        const playBtn = bench.querySelector('#v3-play-btn');
        const cursor = bench.querySelector('#v3-play-cursor');
        let animId = null;
        let playing = false;
        let pct = 2;

        bench.querySelectorAll('[data-seg-info]').forEach((seg) => {
            seg.addEventListener('click', () => {
                bench.querySelectorAll('[data-seg-info]').forEach((s) => s.classList.remove('is-selected'));
                seg.classList.add('is-selected');
                if (speechStatus) speechStatus.textContent = seg.getAttribute('data-seg-info');
            });
        });

        function stepPlayhead() {
            if (!playing) return;
            pct += 0.35;
            if (pct > 96) pct = 2;
            if (cursor) cursor.style.left = `${pct}%`;
            animId = requestAnimationFrame(stepPlayhead);
        }

        playBtn?.addEventListener('click', () => {
            playing = !playing;
            timeline?.classList.toggle('is-playing', playing);
            playBtn.textContent = playing ? 'Pause sweep' : 'Play sweep';
            if (playing) stepPlayhead();
            else if (animId) cancelAnimationFrame(animId);
        });

        // Interactive Vision bounding box inspection
        const visionStatus = bench.querySelector('#v3-vision-status');
        bench.querySelectorAll('[data-box-info]').forEach((box) => {
            box.addEventListener('click', () => {
                bench.querySelectorAll('[data-box-info]').forEach((b) => b.classList.remove('is-selected'));
                box.classList.add('is-selected');
                if (visionStatus) visionStatus.textContent = box.getAttribute('data-box-info');
            });
        });

        // Interactive RLHF preference switcher updating JSONL live
        const rlhfJson = bench.querySelector('#v3-rlhf-schema');
        const cardA = bench.querySelector('#v3-rlhf-a');
        const cardB = bench.querySelector('#v3-rlhf-b');
        const pillA = bench.querySelector('#v3-rlhf-pill-a');
        const pillB = bench.querySelector('#v3-rlhf-pill-b');

        bench.querySelectorAll('[data-rlhf-choice]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const choice = btn.getAttribute('data-rlhf-choice');
                bench.querySelectorAll('[data-rlhf-choice]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
                cardA?.classList.toggle('tf-rlhf-card--pref', choice === 'response_a');
                cardB?.classList.toggle('tf-rlhf-card--pref', choice === 'response_b');
                if (pillA) {
                    pillA.textContent = choice === 'response_a' ? 'Preferred' : choice === 'tie' ? 'Tied' : 'Unselected';
                    pillA.className = 'tf-rlhf-pill' + (choice === 'response_a' ? ' tf-rlhf-pill--mint' : '');
                }
                if (pillB) {
                    pillB.textContent = choice === 'response_b' ? 'Preferred' : choice === 'tie' ? 'Tied' : 'Unselected';
                    pillB.className = 'tf-rlhf-pill' + (choice === 'response_b' ? ' tf-rlhf-pill--mint' : '');
                }
                if (rlhfJson) {
                    rlhfJson.textContent = JSON.stringify({
                        task_id: 'EV-PAIR-0912',
                        rubric_version: 'eval-rubric-v2',
                        blind_order_randomized: true,
                        preference: choice,
                        tie_allowed: true,
                        criteria: {
                            groundedness: choice === 'response_b' ? 'pass' : choice === 'tie' ? 'review' : 'partial',
                            instruction_following: choice === 'response_b' ? 'pass' : 'review'
                        },
                        reviewer_note: choice === 'response_b'
                            ? 'Response B preserves the source exception without inventing deadlines.'
                            : choice === 'response_a'
                                ? 'Response A selected in interactive preview — reviewer justification attached.'
                                : 'Marked as tie — routed to secondary adjudication.'
                    }, null, 2);
                }
            });
        });

        // Interactive Quality Gate checklist updating handover JSON
        const qaJson = bench.querySelector('#v3-qa-schema');
        const gateToggles = Array.from(bench.querySelectorAll('[data-gate-key]'));
        function syncQaJson() {
            const gates = {};
            gateToggles.forEach((el) => {
                gates[el.getAttribute('data-gate-key')] = el.getAttribute('aria-pressed') === 'true' ? 'passed' : 'pending';
            });
            const ready = Object.values(gates).every((v) => v === 'passed');
            if (qaJson) {
                qaJson.textContent = JSON.stringify({
                    batch_id: 'BATCH-SAMPLE-01',
                    guideline_version: 'v1.4',
                    gates,
                    release_ready: ready,
                    traceable_to_brief: true
                }, null, 2);
            }
        }
        gateToggles.forEach((btn) => {
            btn.addEventListener('click', () => {
                const next = btn.getAttribute('aria-pressed') !== 'true';
                btn.setAttribute('aria-pressed', String(next));
                const badge = btn.querySelector('.tf-gate-state');
                if (badge) badge.textContent = next ? btn.getAttribute('data-gate-on') : 'Pending';
                syncQaJson();
            });
        });

        selectTab('speech');
        selectView('preview');
    }

    function init() {
        initHeroConsole();
        initBentoSpotlight();
        initArtifactBench();
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();
