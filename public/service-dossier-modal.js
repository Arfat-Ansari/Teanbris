// =========================================================================
// TEANBRIS STUDIO - Detailed Service Dossier & Specification Modal
// Enables interactive inspection of services on click across service pages
// =========================================================================

(function () {
    'use strict';

    const SERVICE_DATABASE = {
        'data annotation & labeling': {
            category: 'AI Data & Annotation Workflow',
            badge: 'ENTERPRISE DATA SPECIFICATION',
            title: 'Data Annotation & Labeling',
            tagline: 'Schema-driven classification, tagging, and multi-layer reviewer validation across multimodal datasets.',
            detailedNote: 'Teanbris Studio provides schema-driven data annotation and labeling for computer vision, natural language processing, and speech recognition. Our annotation workflows operate under calibrated SOP guidelines with multi-tier reviewer validation. Every dataset undergoes blind inter-annotator agreement scoring (Fleiss\' Kappa > 0.88), edge-case taxonomy audits, and structured metadata enrichment to ensure zero training divergence for downstream ML models.',
            deliverables: [
                'Bounding Box, Polygon & Keypoint Annotations (COCO, YOLO, VOC formats)',
                'Named Entity Recognition (NER), Intent Classification & Sentiment Tagging',
                'Phonetic Audio Transcription with Speaker Diarization',
                'Pre-balanced Train, Validation & Holdout Test Split Packages',
                'Comprehensive QA Audit Trails & Reviewer Sign-off Logs'
            ],
            pipeline: [
                { step: '01', name: 'Schema Formulation', desc: 'Custom taxonomy structuring, boundary conditions, and annotation rulebooks.' },
                { step: '02', name: 'Pilot Calibration', desc: 'Annotator calibration on benchmark gold sets to align agreement standards.' },
                { step: '03', name: 'Production Annotation', desc: 'Batch execution with automated linting and peer-reviewer inspection.' },
                { step: '04', name: 'Acceptance & Release', desc: 'Statistical acceptance sampling, defect remediation, and secure delivery.' }
            ],
            sla: '99.4% Verified Label Accuracy threshold with 48-72h turnaround on standard batches.',
            tech: ['CVAT', 'Label Studio', 'Python', 'JSON/Parquet', 'SOP Governance']
        },
        'image, video & text data processing': {
            category: 'Multimodal Data Engineering',
            badge: 'PIPELINE ARCHITECTURE',
            title: 'Image, Video & Text Data Processing',
            tagline: 'Task-based pipelines for computer vision and NLP workflows with quality checks at every stage.',
            detailedNote: 'Enterprise-scale preprocessing and tokenization pipelines designed to convert unstructured raw data into model-ready tensor inputs. We handle video frame extraction at designated FPS/scene changes, audio phonetic timecoding, optical character recognition (OCR), resolution standardization, automated deduplication, and synthetic augmentation with traceable provenance.',
            deliverables: [
                'Normalized High-Resolution Frame Batches & Metadata Manifests',
                'Time-aligned Phonetic Audio Tracks with Background Noise Filtering',
                'Deduplicated Text & Vector Embeddings with Outlier Pruning',
                'Structured Parquet & JSONL Datasets Ready for Training Loaders'
            ],
            pipeline: [
                { step: '01', name: 'Raw Ingestion', desc: 'Integrity hashing, corrupted file quarantine, and format standardization.' },
                { step: '02', name: 'Filtering & Deduplication', desc: 'Perceptual hashing and semantic embedding similarity trimming.' },
                { step: '03', name: 'Feature Extraction', desc: 'Metadata tagging, OCR extraction, and multi-modal alignment.' },
                { step: '04', name: 'Export Formatting', desc: 'Batch compression, checksum verification, and structured manifest packing.' }
            ],
            sla: 'Automated processing throughput up to 250,000 items/day with 100% data integrity guarantees.',
            tech: ['FFmpeg', 'OpenCV', 'Pandas', 'PyTorch', 'AWS S3 / GCS']
        },
        'ai training data preparation': {
            category: 'Machine Learning Infrastructure',
            badge: 'DATASET HYGIENE & COMPLIANCE',
            title: 'AI Training Data Preparation',
            tagline: 'Dataset formatting, balancing, and pre-validation designed for training and fine-tuning performance.',
            detailedNote: 'End-to-end dataset preparation and curation for training, fine-tuning, and evaluating foundation models. We curate class distributions, perform bias audits, eliminate corrupted samples, and construct comprehensive data sheets and lineage manifests to satisfy corporate AI governance, SOC-2 readiness, and legal compliance.',
            deliverables: [
                'Balanced Class Distribution Partitions (Train / Val / Test)',
                'Model Card, Dataset Lineage & Provenance Documentation',
                'Demographic & Class Bias Evaluation Reports',
                'Synthetic Data Augmentation & Perturbation Batches'
            ],
            pipeline: [
                { step: '01', name: 'Distribution Profiling', desc: 'Identifying long-tail imbalances, label skew, and frequency distribution.' },
                { step: '02', name: 'Balancing & Resampling', desc: 'Targeted synthetic augmentation and balanced stratified sampling.' },
                { step: '03', name: 'Data Hygiene Scrubbing', desc: 'PII anonymization, artifact scrubbing, and formatting normalization.' },
                { step: '04', name: 'Release Packaging', desc: 'Partitioned data packs with verification certificates and loading scripts.' }
            ],
            sla: 'Zero-divergence guarantee with certified data sheets and immutable commit tracking.',
            tech: ['HuggingFace Datasets', 'Scikit-Learn', 'DVC', 'Docker', 'Parquet']
        },
        'data collection & categorization': {
            category: 'Field Operations & Sourcing',
            badge: 'ETHICAL SOURCING STANDARD',
            title: 'Data Collection & Categorization',
            tagline: 'Structured data sourcing and taxonomy-led categorization to ensure coverage and traceability.',
            detailedNote: 'Targeted, legally compliant data sourcing and taxonomy-led categorization across diverse geographical demographics and modalities. We deploy managed collection teams to record natural acoustic environments, domain-specific vocabularies, rare visual objects, and contextual conversations, backed by clear contributor consent and compensation documentation.',
            deliverables: [
                'Demographically Stratified Speech Recordings (Accents, Dialects, Environments)',
                'Multi-Angle Hardware, Environmental & Product Imagery',
                'Domain-Specific Technical & Clinical Text Corpora',
                'Verified Contributor IP Release Forms & Anonymization Manifests'
            ],
            pipeline: [
                { step: '01', name: 'Participant Recruitment', desc: 'Screening participants based on target demographic and device profiles.' },
                { step: '02', name: 'Controlled Collection', desc: 'Scripted and spontaneous task recording with live quality monitoring.' },
                { step: '03', name: 'Categorization & Tagging', desc: 'Taxonomy classification, language verification, and acoustic gating.' },
                { step: '04', name: 'Audit & Archival', desc: 'Legal clearance validation, consent binding, and encrypted delivery.' }
            ],
            sla: '100% GDPR, CCPA, and enterprise IP consent compliance with strict provenance logging.',
            tech: ['Mobile SDKs', 'Secure Cloud Intake', 'Acoustic Analysers', 'Metadata Schema']
        },
        'quality assurance & task management': {
            category: 'Operational Excellence & SLAs',
            badge: 'CONTINUOUS CALIBRATION',
            title: 'Quality Assurance & Task Management',
            tagline: 'Tiered QA review and managed task operations built for enterprise-scale throughput and SLAs.',
            detailedNote: 'Dedicated operational oversight with tiered quality checkpoints and dynamic throughput balancing. We maintain dedicated reviewer layers who conduct spot checks, consensus audits, and statistical defect rate tracking to uphold stringent client SLAs and eliminate downstream rework.',
            deliverables: [
                'Real-Time Project Analytics & QA Progress Dashboards',
                'Weekly Defect Rate, Agreement Kappa & Calibration Reports',
                'Milestone Burndown Schedules with SLA Adherence Metrics',
                'Dedicated Senior Delivery Manager & Escalation Contact'
            ],
            pipeline: [
                { step: '01', name: 'Guideline Calibration', desc: 'Translating client objectives into enforceable reviewer checklists.' },
                { step: '02', name: 'Operational QA Tracking', desc: 'Monitoring annotator pacing, defect flags, and accuracy rates.' },
                { step: '03', name: 'Consensus Resolution', desc: 'Adjudicating edge cases through Senior Reviewer panels.' },
                { step: '04', name: 'SLA Sign-off', desc: 'Batch sign-off certificates with detailed acceptance criteria audits.' }
            ],
            sla: 'Strict client acceptance standard with rework coverage on flagged batches.',
            tech: ['Statistical Sampling (AQL)', 'BI Dashboards', 'Jira / Linear', 'Automated Linters']
        },
        'video post-production': {
            category: 'Visual Communications',
            badge: 'BROADCAST MASTERING',
            title: 'Video Post-Production',
            tagline: 'Editing, pacing, finishing, and format control for stakeholder-ready communication outputs.',
            detailedNote: 'Studio-grade post-production for executive communication, internal product demos, program updates, and high-visibility stakeholder briefings. We handle narrative pacing, sound design, motion graphics integration, and multi-format delivery with turnaround agility.',
            deliverables: [
                'Master 4K Video Cuts (ProRes 422 HQ & Optimized H.265)',
                'Multi-Aspect Social & Platform Bundles (16:9, 9:16, 1:1)',
                'Spatial Sound Design, Dialogue Leveling & Custom Foley',
                'Timecoded SRT/VTT Subtitles & Burned-in Accessible Captions'
            ],
            pipeline: [
                { step: '01', name: 'Rough Assembly', desc: 'Pacing pass, narrative structure assembly, and sound sync.' },
                { step: '02', name: 'VFX & Motion Finish', desc: 'Lower thirds, graphical callouts, and screen recording polish.' },
                { step: '03', name: 'Color & Sound Grade', desc: 'Cinema-standard color correction and Dolby dialogue mastering.' },
                { step: '04', name: 'Multi-Format Render', desc: 'High-bitrate exports configured for web, keynotes, and mobile feeds.' }
            ],
            sla: '3-4 business day turnaround with 2 rounds of stakeholder revisions included.',
            tech: ['DaVinci Resolve Studio', 'Premiere Pro', 'After Effects', 'Dolby Suite']
        },
        'channel distribution packages': {
            category: 'Content Scaling',
            badge: 'MULTI-PLATFORM PACKAGING',
            title: 'Channel Distribution Packages',
            tagline: 'Platform-aligned output packages for internal updates and external communication workflows.',
            detailedNote: 'Turnkey asset bundling engineered for enterprise communication channels. We prepare bite-sized executive highlights, animated summary slides, intranet updates, and LinkedIn video packages optimized for maximum retention and viewer engagement.',
            deliverables: [
                'Executive Micro-Cuts (15s, 30s, 60s trailers and highlights)',
                'High-Resolution Custom Thumbnail & Poster Packages',
                'Tailored Aspect Ratios for Mobile Slack, Teams, and Keynotes',
                'Copy Transcripts & Distribution Meta-Tags Package'
            ],
            pipeline: [
                { step: '01', name: 'Hook Optimization', desc: 'Extracting the highest-impact moments and executive soundbites.' },
                { step: '02', name: 'Dynamic Formatting', desc: 'Reframing 16:9 cameras into 9:16 vertical viewports with smart tracking.' },
                { step: '03', name: 'Motion Typography', desc: 'Adding kinetic subtitle styling and brand colors.' },
                { step: '04', name: 'Final Handover', desc: 'Organized Google Drive / Cloud distribution folders.' }
            ],
            sla: 'Expedited delivery is available for urgent corporate announcements after scope review.',
            tech: ['After Effects', 'FFmpeg', 'Cloud Storage', 'Platform Presets']
        },
        'executive briefing & motion assets': {
            category: 'Executive Communications',
            badge: 'STRATEGIC VISUALIZATION',
            title: 'Executive Briefing & Motion Assets',
            tagline: 'Structured visual assets for release notes, executive briefings, and program communication.',
            detailedNote: 'High-impact visual narratives designed for boardroom updates, investor briefings, and organizational milestones. We distill complex program metrics and architectural flows into clear, compelling kinetic motion sequences.',
            deliverables: [
                'Kinetic Infographic Modules for Slide Decks (MP4 / GIF)',
                'High-Impact Keynote Opening & Transition Stingers',
                'Interactive Data Visualization Video Loops',
                'Executive Program Summary Showcase Video'
            ],
            pipeline: [
                { step: '01', name: 'Narrative Distillation', desc: 'Condensing technical architecture and financial metrics into story arcs.' },
                { step: '02', name: 'Visual Metaphor Design', desc: 'Developing bespoke 2D/3D visual motifs that explain complex workflows.' },
                { step: '03', name: 'Kinetic Animation', desc: 'Crafting fluid motion and typography that sustains executive attention.' },
                { step: '04', name: 'Master Integration', desc: 'Embedding into PowerPoint, Keynote, or standalone video players.' }
            ],
            sla: 'Dedicated senior motion designer alignment with rapid iteration turnarounds.',
            tech: ['Cinema 4D', 'After Effects', 'Figma', 'Keynote / PPT']
        },
        'operational application engineering': {
            category: 'Software Infrastructure',
            badge: 'PRODUCTION CODE STANDARDS',
            title: 'Operational Application Engineering',
            tagline: 'Web applications and internal tools designed for reliability, observability, and maintainable operations.',
            detailedNote: 'Full-stack software engineering for custom operational tooling, data collection consoles, validation portals, and internal workflows. Built with modern, reliable technologies designed for zero downtime and intuitive usability.',
            deliverables: [
                'Full-Stack Web Application Codebase (React / Next.js / Node.js)',
                'Role-Based Authentication (RBAC) & Audit Logging',
                'Containerized Deployment (Docker / Kubernetes manifests)',
                'API Documentation (OpenAPI / Swagger) & Integration Tests'
            ],
            pipeline: [
                { step: '01', name: 'Architecture Blueprint', desc: 'Mapping database schemas, API routes, and user role privileges.' },
                { step: '02', name: 'Sprint Development', desc: 'Building responsive frontend views and backend database connectors.' },
                { step: '03', name: 'Automated Testing', desc: 'Unit, integration, and security penetration test suites.' },
                { step: '04', name: 'Edge Deployment', desc: 'Zero-downtime CI/CD deployment with monitoring and health checks.' }
            ],
            sla: 'High-availability architecture with comprehensive code handover and documentation.',
            tech: ['Next.js', 'Node.js', 'PostgreSQL', 'Docker', 'Tailwind CSS']
        },
        'database architecture': {
            category: 'Data Engineering',
            badge: 'AUDITABLE & SCALABLE',
            title: 'Database Architecture',
            tagline: 'Secure, auditable, and maintainable data models across SQL and cloud-native infrastructure.',
            detailedNote: 'Robust database schema design, migration planning, and query optimization for high-throughput enterprise datasets. We design scalable SQL and cloud-native document stores that provide audit logging, tamper evidence, and lightning-fast retrieval.',
            deliverables: [
                'Normalized Relational Schemas & Indexing Strategies',
                'Automated Migration Scripts & Rollback Procedures',
                'Query Profiling & Read/Write Optimization Benchmarks',
                'Point-in-time Recovery & Disaster Recovery Playbooks'
            ],
            pipeline: [
                { step: '01', name: 'Data Model Profiling', desc: 'Entity-relationship modeling and access pattern optimization.' },
                { step: '02', name: 'Indexing & Sharding', desc: 'Configuring B-tree/GIN indexes, partitioning, and caching layers.' },
                { step: '03', name: 'Security Hardening', desc: 'Encryption at rest, TLS in flight, and least-privilege roles.' },
                { step: '04', name: 'Load Stress Testing', desc: 'Benchmarking IOPS and latency under peak simulated traffic.' }
            ],
            sla: 'Sub-15ms P99 query latency benchmarks on production workloads.',
            tech: ['PostgreSQL', 'Redis', 'Prisma / Drizzle', 'AWS RDS', 'ClickHouse']
        },
        'software qa & testing': {
            category: 'Software Reliability',
            badge: 'DEFECT IMMUNITY',
            title: 'Software QA & Testing',
            tagline: 'Validation workflows to keep releases stable, traceable, and production ready.',
            detailedNote: 'Systematic quality engineering spanning automated unit tests, integration suites, API fuzzing, and end-to-end regression validation. We establish CI/CD gates that catch defects early and guarantee production stability.',
            deliverables: [
                'End-to-End Automated Test Suites (Playwright / Cypress)',
                'API Contract & Integration Test Collections (Postman / Jest)',
                'Continuous Integration (CI) Pipeline Test Gates',
                'Detailed Vulnerability & Code Coverage Reports'
            ],
            pipeline: [
                { step: '01', name: 'Test Plan Creation', desc: 'User flow mapping, edge case cataloging, and test matrices.' },
                { step: '02', name: 'Automation Authoring', desc: 'Writing modular, self-healing test automation scripts.' },
                { step: '03', name: 'CI/CD Gate Integration', desc: 'Blocking regressions before merging to production branches.' },
                { step: '04', name: 'Performance Validation', desc: 'Stress testing API endpoints and frontend rendering budgets.' }
            ],
            sla: 'Target 90%+ critical path code coverage with zero critical defects in release builds.',
            tech: ['Playwright', 'Jest', 'GitHub Actions', 'Postman', 'SonarQube']
        },
        'workflow optimization': {
            category: 'Operational Diagnostics',
            badge: 'EFFICIENCY MULTIPLIER',
            title: 'Workflow Optimization',
            tagline: 'Operational diagnostics and process controls to reduce delays, rework, and execution risk.',
            detailedNote: 'Operational process mapping and bottleneck diagnostics for engineering and data teams. We identify latency points, repetitive toil, and communication silos, replacing them with streamlined SOPs and automated handoffs.',
            deliverables: [
                'Process Flow Bottleneck Diagnostic Matrix',
                'Automated Task Handoff & Notification Integrations',
                'Standard Operating Procedure (SOP) Digital Manuals',
                'Team Throughput & Velocity KPI Dashboards'
            ],
            pipeline: [
                { step: '01', name: 'Time-in-Stage Audit', desc: 'Measuring latency across existing handoffs and review cycles.' },
                { step: '02', name: 'Elimination of Toil', desc: 'Replacing manual copy-paste with automated webhooks and scripts.' },
                { step: '03', name: 'SOP Standardization', desc: 'Publishing unambiguous execution criteria and escalation trees.' },
                { step: '04', name: 'Post-Rollout Measurement', desc: 'Tracking cycle time reduction and team satisfaction.' }
            ],
            sla: 'Demonstrable 30-50% cycle time reduction across streamlined operational loops.',
            tech: ['Zapier / Make', 'Linear / Jira', 'Slack Webhooks', 'Notion SOPs']
        },
        'program governance': {
            category: 'Enterprise Delivery',
            badge: 'EXECUTIVE ASSURANCE',
            title: 'Program Governance',
            tagline: 'Execution roadmaps that align technical initiatives with delivery milestones and governance controls.',
            detailedNote: 'End-to-end program governance turning ambiguous objectives into predictable delivery roadmaps. We establish sprint cadence, capacity mapping, risk escalation protocols, and transparent executive status dashboards.',
            deliverables: [
                'Comprehensive Program Charter & Scope Baseline',
                'Sprint Delivery Cadence & Resource Allocation Models',
                'Executive Reporting & Milestone Burnup Dashboards',
                'Proactive Risk Register & Mitigation Strategy Matrix'
            ],
            pipeline: [
                { step: '01', name: 'Scope Definition', desc: 'Aligning business priorities, success criteria, and hard milestones.' },
                { step: '02', name: 'Cadence Architecture', desc: 'Establishing daily standups, weekly demos, and milestone gates.' },
                { step: '03', name: 'Risk Management', desc: 'Early detection of dependency slips with proactive escalation.' },
                { step: '04', name: 'Executive Delivery', desc: 'Structured handover, audit reviews, and post-project retrospectives.' }
            ],
            sla: 'Milestone predictability with transparent weekly executive reporting.',
            tech: ['Agile / Scrum', 'Linear / Jira', 'Executive Dashboards', 'Risk Protocols']
        }
    };

    function createModalDom() {
        if (document.getElementById('service-dossier-overlay')) return;

        const overlay = document.createElement('div');
        overlay.id = 'service-dossier-overlay';
        overlay.className = 'service-dossier-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');

        overlay.innerHTML = `
            <div class="service-dossier-window" id="service-dossier-window">
                <div class="service-dossier-header">
                    <div>
                        <div class="service-dossier-badge" id="modal-badge">SPECIFICATION NOTE</div>
                        <h2 class="service-dossier-title" id="modal-title">Service Title</h2>
                        <p class="service-dossier-tagline" id="modal-tagline">Service tagline</p>
                    </div>
                    <button type="button" class="service-dossier-close" id="modal-close-btn" aria-label="Close dossier"><span aria-hidden="true">&times;</span></button>
                </div>

                <div class="service-dossier-body">
                    <div class="service-dossier-note-box">
                        <div class="service-dossier-section-label">
                            <span class="icon" aria-hidden="true"></span> Detailed Operational &amp; Engineering Note
                        </div>
                        <p class="service-dossier-note-text" id="modal-detailed-note"></p>
                    </div>

                    <div class="service-dossier-section">
                        <div class="service-dossier-section-label">
                            <span class="icon" aria-hidden="true"></span> Included Deliverables Matrix
                        </div>
                        <div class="service-dossier-deliverables-grid" id="modal-deliverables"></div>
                    </div>

                    <div class="service-dossier-section">
                        <div class="service-dossier-section-label">
                            <span class="icon" aria-hidden="true"></span> Execution Pipeline Phases
                        </div>
                        <div class="service-dossier-pipeline-grid" id="modal-pipeline"></div>
                    </div>

                    <div class="service-dossier-section">
                        <div class="service-dossier-section-label">
                            <span class="icon" aria-hidden="true"></span> Production Tooling &amp; Infrastructure
                        </div>
                        <div class="service-dossier-tech-row" id="modal-tech"></div>
                    </div>

                    <div class="service-dossier-sla-box">
                        <span class="icon" aria-hidden="true"></span>
                        <div>
                            <strong>Quality SLA &amp; Commitment:</strong> <span id="modal-sla"></span>
                        </div>
                    </div>
                </div>

                <div class="service-dossier-footer">
                    <button type="button" class="btn btn-ghost" id="modal-close-action">Close Specification</button>
                    <a href="/contact#contact-form" class="btn btn-primary btn-glow" id="modal-inquire-btn">
                        Request Consultation on this Service &rarr;
                    </a>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        const closeBtn = document.getElementById('modal-close-btn');
        const closeAction = document.getElementById('modal-close-action');

        function closeModal() {
            overlay.classList.remove('active');
            overlay.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        }

        closeBtn.addEventListener('click', closeModal);
        closeAction.addEventListener('click', closeModal);

        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) {
                closeModal();
            }
        });

        window.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && overlay.classList.contains('active')) {
                closeModal();
            }
        });
    }

    function openServiceModal(serviceKey) {
        const normalizedKey = (serviceKey || '').toLowerCase().trim();
        const data = SERVICE_DATABASE[normalizedKey] || {
            category: 'Service Specification',
            badge: 'TECHNICAL BRIEF',
            title: serviceKey,
            tagline: 'Precision execution tailored to enterprise data and creative requirements.',
            detailedNote: 'Teanbris Studio engineers dependable solutions aligned with documented SOPs, reviewer calibration, and structured handoff criteria.',
            deliverables: [
                'Full Production Deliverables Package',
                'QA Audit Trails & Acceptance Verification',
                'Enterprise SLA Support & Revision Coverage'
            ],
            pipeline: [
                { step: '01', name: 'Scoping', desc: 'Requirement validation and timeline lock.' },
                { step: '02', name: 'Production', desc: 'Sprint execution with tiered quality checks.' },
                { step: '03', name: 'Validation', desc: 'Defect audits and acceptance testing.' },
                { step: '04', name: 'Handover', desc: 'Production release and post-delivery sign-off.' }
            ],
            sla: 'Enterprise delivery with strict adherence to client timeline and quality standards.',
            tech: ['SOP Protocols', 'Quality Assurance', 'Dedicated Delivery Management']
        };

        createModalDom();

        const overlay = document.getElementById('service-dossier-overlay');
        const badge = document.getElementById('modal-badge');
        const title = document.getElementById('modal-title');
        const tagline = document.getElementById('modal-tagline');
        const note = document.getElementById('modal-detailed-note');
        const deliverablesContainer = document.getElementById('modal-deliverables');
        const pipelineContainer = document.getElementById('modal-pipeline');
        const techContainer = document.getElementById('modal-tech');
        const sla = document.getElementById('modal-sla');
        const inquireBtn = document.getElementById('modal-inquire-btn');

        badge.textContent = data.badge || 'SPECIFICATION NOTE';
        title.textContent = data.title;
        tagline.textContent = data.tagline;
        note.textContent = data.detailedNote;
        sla.textContent = data.sla;

        deliverablesContainer.innerHTML = '';
        (data.deliverables || []).forEach(item => {
            const div = document.createElement('div');
            div.className = 'service-dossier-deliv-item';
            div.innerHTML = `<span class="check-mark"></span> <span>${item}</span>`;
            deliverablesContainer.appendChild(div);
        });

        pipelineContainer.innerHTML = '';
        (data.pipeline || []).forEach(p => {
            const div = document.createElement('div');
            div.className = 'service-dossier-pipeline-item';
            div.innerHTML = `
                <div class="phase-num">Phase ${p.step}</div>
                <div class="phase-title">${p.name}</div>
                <div class="phase-desc">${p.desc}</div>
            `;
            pipelineContainer.appendChild(div);
        });

        techContainer.innerHTML = '';
        (data.tech || []).forEach(t => {
            const span = document.createElement('span');
            span.className = 'service-dossier-tech-tag';
            span.textContent = t;
            techContainer.appendChild(span);
        });

        inquireBtn.href = `/contact?service=${encodeURIComponent(data.title)}#contact-form`;

        overlay.classList.add('active');
        overlay.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function initServiceCards() {
        createModalDom();

        const cards = document.querySelectorAll('.service-feature');
        cards.forEach((card) => {
            const h3 = card.querySelector('h3');
            if (!h3) return;

            const serviceTitle = h3.textContent.trim();

            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.setAttribute('aria-label', `View detailed note for ${serviceTitle}`);
            card.classList.add('interactive-service-card');

            if (!card.querySelector('.service-card-cta')) {
                const cta = document.createElement('div');
                cta.className = 'service-card-cta';
                cta.innerHTML = `<span>View Detailed Note &amp; Scope</span> <span class="arrow">&rarr;</span>`;
                card.appendChild(cta);
            }

            card.addEventListener('click', function () {
                openServiceModal(serviceTitle);
            });

            card.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openServiceModal(serviceTitle);
                }
            });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initServiceCards);
    } else {
        initServiceCards();
    }

    window.openServiceDossier = openServiceModal;
})();
