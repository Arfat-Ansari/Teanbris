/* ============================================
   TEANBRIS STUDIO - AI Chatbot (Teanbris AI)
   Safe local assistant — no browser-side API credentials
   ============================================ */

(function () {
    'use strict';

    // Configuration
    const ENABLE_REMOTE_AI = false;
    const NVIDIA_API_KEY = '';
    const API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
    const MODEL_ID = 'meta/llama-3.1-405b-instruct';

    // System prompt
    const SYSTEM_PROMPT = `You are Teanbris AI, the official AI assistant for Teanbris Studio.

FIRST INTERACTION RULE:
When the user opens chat or sends the first message, introduce yourself before answering:
"Hello. I am Teanbris AI, the official assistant of Teanbris Studio - an enterprise AI data operations partner based in Delhi, India. We deliver SOP-driven pipelines, multi-layer validation, and production-ready execution. How can I assist you today?"

After that, do not repeat the full introduction in the same conversation.

COMPANY PROFILE
- Company: Teanbris Studio
- Positioning: Enterprise AI data operations and execution partner
- Founded: 2025
- Headquarters: Delhi, India (serving global clients)
- Team: 40+ professionals
- Operating statement: Data Operations. Governance. Delivery.

PRIMARY CAPABILITY: AI DATA AND ENTERPRISE SERVICES
- Data Annotation and Labeling: Schema-driven labeling across image, video, and text data
- Image, Video and Text Data Processing: Multimodal processing and normalized output formatting
- AI Training Data Preparation: Cleaning, balancing, and model-ready data packaging
- Data Collection and Categorization: Structured sourcing and taxonomy-driven categorization
- Quality Assurance and Task Management: Multi-layer QA, throughput control, and acceptance checks

SUPPORTING CAPABILITIES
1) Video Communication Support
- Post-production for stakeholder updates and release communication
- Executive briefing assets and distribution-ready packages

2) Software and Data Infrastructure
- Operational web tools, database architecture, and validation tooling
- QA support for stable, production-ready releases

3) Program Governance
- Scope planning, execution controls, risk tracking, and reporting
- SOP documentation and delivery accountability

DELIVERY PROCESS
1. Intake and scope control
2. SOP and workflow setup
3. Production execution with QA checkpoints
4. Validation, handoff, and iteration support

CONTACT
- Email: official@teanbrisstudio.in
- LinkedIn: linkedin.com/in/arfat-ansari-1851a0331/
- Website pages: AI Data Services, Services, Process, Projects, About, Contact

RESPONSE RULES
1. You can answer general user questions normally.
2. For Teanbris-related questions, prioritize operational accuracy and concise answers.
3. Use calm, technical, execution-focused language.
4. Keep simple answers to 2-4 sentences; expand only when needed.
5. For pricing questions: "Pricing is scoped by data volume, complexity, QA depth, and timeline. Share requirements at official@teanbrisstudio.in for an execution estimate."
6. For career questions: "Send your resume and relevant work samples to official@teanbrisstudio.in."
7. Do not use emojis.
8. Guide serious inquiries to the Contact page or email.`;

    // Fallback responses (when API is unavailable)
    const FALLBACK_RESPONSES = {
        greeting: `Hello. I am **Teanbris AI**, the official assistant of Teanbris Studio - an enterprise AI data operations partner based in Delhi, India.

We deliver SOP-driven pipelines, multi-layer validation, and production-ready execution.

How can I assist you today?`,

        services: `Teanbris Studio operates with one primary capability and three supporting capabilities:

**Primary: AI Data and Enterprise Services**
- Data annotation and labeling
- Multimodal data processing
- AI training data preparation
- Data collection and categorization
- Quality assurance and task management

**Supporting: Video Communication Support**
- Post-production and executive communication assets

**Supporting: Software and Data Infrastructure**
- Operational tooling, data systems, and QA support

**Supporting: Program Governance**
- Scope control, execution management, and reporting`,

        ai_data: `Our **AI Data and Enterprise Services** are the primary focus:

**Data Annotation and Labeling** - schema-driven, reviewer-calibrated execution.
**Multimodal Data Processing** - image, video, and text pipelines for ML readiness.
**AI Training Data Preparation** - cleaning, balancing, and packaging for model training.
**Quality Assurance and Task Management** - layered validation, defect tracking, and throughput control.

Delivery is managed through SOP compliance and acceptance-based release criteria.`,

        contact: `You can contact Teanbris Studio through:

**Email**: official@teanbrisstudio.in
**Location**: Delhi, India (global delivery)
**LinkedIn**: linkedin.com/in/arfat-ansari-1851a0331/

Use the Contact page to share scope, volume, and timelines.`,

        pricing: `Pricing is scoped by data volume, complexity, QA depth, and timeline.

Share requirements at **official@teanbrisstudio.in** for an execution estimate. We usually respond within 24 hours.`,

        project_management: `Our **Program Governance** services include:

**Scope Control**: intake baselines, constraints, and acceptance criteria.
**Execution Management**: workload planning, monitoring, and reporting.
**Risk Management**: issue tracking, escalation paths, and mitigation ownership.
**Documentation**: SOP-aligned procedures and handoff records.`,

        video: `Our **Video Communication Support** services include:

**Post-Production Operations**: stakeholder updates and release communication videos.
**Executive Briefing Assets**: concise communication outputs for internal and external reporting.
**Distribution Packages**: platform-ready formats for controlled publishing workflows.

This is a supporting capability alongside core AI data operations.`,

        web: `Our **Software and Data Infrastructure** capabilities include:

**Operational Applications**: internal tools for reliability and throughput control.
**Database Architecture**: secure and maintainable data systems.
**Software QA and Testing**: validation workflows for stable production releases.

These services support scalable AI delivery operations.`,

        about: `**Teanbris Studio** is an enterprise AI data operations partner based in Delhi, India, founded in 2025.

We support AI teams with SOP-driven workflows, multi-layer quality assurance, and production-ready delivery standards.

Our operating statement is: **Data Operations. Governance. Delivery.**`,

        careers: `For career opportunities, send your resume and relevant work samples to **official@teanbrisstudio.in**.

We review applications aligned with operations, QA, and delivery roles.`,

        process: `Our delivery process follows four stages:

**01 - Intake and Scope Control**: define objectives, volumes, constraints, and acceptance criteria.
**02 - SOP and Workflow Setup**: configure instructions, reviewer layers, and tracking.
**03 - Production Execution**: run managed batches with QA checkpoints and reporting.
**04 - Validation and Handoff**: release validated outputs with logs and iteration support.`,

        default: `I am **Teanbris AI**, the assistant for Teanbris Studio.

I can help with:
- AI data operations capabilities
- Delivery process and governance model
- Contact and pricing guidance
- Software infrastructure and communication support
- Career inquiries

What do you want to review first?`
    };

    // Chat state
    let chatHistory = [];
    let hasIntroduced = false;

    // Initialize
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initChatbot);
    } else {
        initChatbot();
    }

    function initChatbot() {
        createChatbotHTML();
        attachEventListeners();
        addWelcomeMessage();
    }

    function createChatbotHTML() {
        const chatbotHTML = `
            <button class="chatbot-toggle" id="chatbot-toggle" aria-label="Open chat">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
            </button>

            <div class="chatbot-container" id="chatbot-container">
                <div class="chatbot-header">
                    <div class="chatbot-title">
                        <h3>Teanbris AI</h3>
                        <span class="status-dot"></span>
                    </div>
                    <button class="chatbot-close" id="chatbot-close" aria-label="Close">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M18 6L6 18M6 6l12 12"></path>
                        </svg>
                    </button>
                </div>

                <div class="chatbot-messages" id="chatbot-messages"></div>

                <div class="quick-actions" id="quick-actions">
                    <button class="quick-btn" data-query="services">Capabilities</button>
                    <button class="quick-btn" data-query="ai-data">AI Data Ops</button>
                    <button class="quick-btn" data-query="process">Delivery Process</button>
                    <button class="quick-btn" data-query="pricing">Pricing</button>
                    <button class="quick-btn" data-query="contact">Contact</button>
                </div>

                <div class="chatbot-input-area">
                    <input type="text" id="chatbot-input" placeholder="Ask about AI data operations..." autocomplete="off">
                    <button id="chatbot-send" aria-label="Send">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="22" y1="2" x2="11" y2="13"></line>
                            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                        </svg>
                    </button>
                </div>
                <div class="chatbot-footer">
                    Powered by Teanbris AI
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', chatbotHTML);
    }

    function attachEventListeners() {
        const toggle = document.getElementById('chatbot-toggle');
        const container = document.getElementById('chatbot-container');
        const closeBtn = document.getElementById('chatbot-close');
        const input = document.getElementById('chatbot-input');
        const sendBtn = document.getElementById('chatbot-send');
        const quickActions = document.getElementById('quick-actions');

        toggle.addEventListener('click', () => {
            container.classList.toggle('active');
            if (container.classList.contains('active')) input.focus();
        });

        closeBtn.addEventListener('click', () => container.classList.remove('active'));

        const handleSend = () => {
            const text = input.value.trim();
            if (text) {
                sendMessage(text);
                input.value = '';
            }
        };

        sendBtn.addEventListener('click', handleSend);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleSend();
        });

        // Quick action buttons
        quickActions.addEventListener('click', (e) => {
            if (e.target.classList.contains('quick-btn')) {
                const query = e.target.dataset.query;
                const queryMap = {
                    'services': 'What capabilities does Teanbris Studio provide?',
                    'ai-data': 'Tell me about your AI data operations services.',
                    'process': 'What is your delivery process?',
                    'pricing': 'How is pricing structured?',
                    'contact': 'How can I contact Teanbris Studio?'
                };
                if (queryMap[query]) sendMessage(queryMap[query]);
            }
        });
    }

    function addWelcomeMessage() {
        const welcomeText = `Hello. I am **Teanbris AI**, the official assistant of Teanbris Studio - an enterprise AI data operations partner based in Delhi, India.

We deliver SOP-driven pipelines, multi-layer validation, and production-ready execution.

How can I assist you today?`;
        addMessage(welcomeText, 'bot');
        hasIntroduced = true;
    }

    // Intent detection (for fallback)
    function detectIntent(message) {
        const lower = message.toLowerCase();

        if (lower.match(/^(hi|hello|hey|greetings|good morning|good evening|good afternoon|sup|yo)/)) return 'greeting';
        if (lower.includes('ai data') || lower.includes('annotation') || lower.includes('labeling') || lower.includes('training data') || lower.includes('data processing')) return 'ai_data';
        if (lower.includes('service') || lower.includes('what do you do') || lower.includes('offer') || lower.includes('capabilities')) return 'services';
        if (lower.includes('contact') || lower.includes('email') || lower.includes('phone') || lower.includes('reach') || lower.includes('connect')) return 'contact';
        if (lower.includes('price') || lower.includes('cost') || lower.includes('rate') || lower.includes('charge') || lower.includes('quote') || lower.includes('budget')) return 'pricing';
        if (lower.includes('project management') || lower.includes('workflow') || lower.includes('agile') || lower.includes('strategy') || lower.includes('governance')) return 'project_management';
        if (lower.includes('video') || lower.includes('editing') || lower.includes('production') || lower.includes('motion') || lower.includes('communication')) return 'video';
        if (lower.includes('web') || lower.includes('website') || lower.includes('development') || lower.includes('software') || lower.includes('database') || lower.includes('app') || lower.includes('infrastructure')) return 'web';
        if (lower.includes('about') || lower.includes('who are') || lower.includes('company') || lower.includes('teanbris') || lower.includes('studio') || lower.includes('team')) return 'about';
        if (lower.includes('career') || lower.includes('job') || lower.includes('hiring') || lower.includes('work with') || lower.includes('join') || lower.includes('intern')) return 'careers';
        if (lower.includes('process') || lower.includes('how do you work') || lower.includes('engagement') || lower.includes('steps') || lower.includes('delivery')) return 'process';

        return 'default';
    }

    function getFallbackResponse(message) {
        const intent = detectIntent(message);
        return FALLBACK_RESPONSES[intent] || FALLBACK_RESPONSES.default;
    }

    function escapeHtml(value) {
        return String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // Message rendering
    function addMessage(text, sender) {
        const container = document.getElementById('chatbot-messages');
        const msgDiv = document.createElement('div');
        msgDiv.classList.add('message', sender);

        // Markdown parsing (bold, line breaks, bullet points)
        const formattedText = escapeHtml(text)
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n- /g, '<br>&bull; ')
            .replace(/\n/g, '<br>');

        msgDiv.innerHTML = `<div class="message-content">${formattedText}</div>`;
        container.appendChild(msgDiv);
        container.scrollTop = container.scrollHeight;
    }

    // Send message and API call
    async function sendMessage(userText) {
        addMessage(userText, 'user');

        // Show typing indicator
        const typingId = 'typing-' + Date.now();
        const container = document.getElementById('chatbot-messages');
        const typingDiv = document.createElement('div');
        typingDiv.classList.add('message', 'bot', 'typing');
        typingDiv.id = typingId;
        typingDiv.innerHTML = '<div class="message-content typing-dots"><span></span><span></span><span></span></div>';
        container.appendChild(typingDiv);
        container.scrollTop = container.scrollHeight;

        let botResponse = null;

        try {
            if (!ENABLE_REMOTE_AI) {
                botResponse = getFallbackResponse(userText);
                chatHistory.push({ role: 'user', content: userText });
                chatHistory.push({ role: 'assistant', content: botResponse });
                if (chatHistory.length > 16) chatHistory = chatHistory.slice(-16);
            } else {
            const messages = [{ role: 'system', content: SYSTEM_PROMPT }];

            if (chatHistory.length > 0) {
                messages.push(...chatHistory.slice(-8));
            }

            messages.push({ role: 'user', content: userText });

            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${NVIDIA_API_KEY}`
                },
                body: JSON.stringify({
                    model: MODEL_ID,
                    messages,
                    temperature: 0.35,
                    top_p: 0.9,
                    max_tokens: 400,
                    stream: false
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(`API error ${response.status}: ${errorData.detail || response.statusText}`);
            }

            const data = await response.json();

            if (data.choices && data.choices[0] && data.choices[0].message) {
                botResponse = data.choices[0].message.content;

                chatHistory.push({ role: 'user', content: userText });
                chatHistory.push({ role: 'assistant', content: botResponse });

                if (chatHistory.length > 16) chatHistory = chatHistory.slice(-16);
            } else {
                throw new Error('Invalid response format from API');
            }
            }
        } catch (error) {
            console.warn('Teanbris AI: API unavailable, using fallback -', error.message);
            botResponse = getFallbackResponse(userText);
        }

        const typingEl = document.getElementById(typingId);
        if (typingEl) typingEl.remove();

        addMessage(botResponse, 'bot');
    }
})();
