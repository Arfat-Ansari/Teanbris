/* ============================================
   FORM BUILDER ENGINE - Google Forms Style
   ============================================ */

class FormBuilder {
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.container = null;
        this.fields = [];
        this.activeFieldIndex = -1;
        this.onChange = options.onChange || (() => { });

        // SVG icons (no emojis)
        this.icons = {
            text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/></svg>',
            textarea: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 7h10"/><path d="M7 11h10"/><path d="M7 15h4"/></svg>',
            select: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/><rect x="3" y="3" width="18" height="18" rx="2"/></svg>',
            multichoice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="7" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><path d="M14 7h6"/><path d="M14 17h6"/></svg>',
            number: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 17l6-12"/><path d="M14 17l6-12"/><path d="M2 10h8"/><path d="M14 10h8"/></svg>',
            date: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>',
            file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>',
            section: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h8"/></svg>',
            image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
            video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
            moveUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 15l-6-6-6 6"/></svg>',
            moveDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>',
            settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
            trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
            plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
            copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
            drag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="5" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="19" r="1"/></svg>'
        };

        this.dragIndex = -1;

        this.fieldTypes = [
            { type: 'text', label: 'Short Text', group: 'input' },
            { type: 'textarea', label: 'Long Text', group: 'input' },
            { type: 'number', label: 'Number', group: 'input' },
            { type: 'date', label: 'Date', group: 'input' },
            { type: 'select', label: 'Dropdown', group: 'choice' },
            { type: 'multichoice', label: 'Multiple Choice', group: 'choice' },
            { type: 'file', label: 'File Upload', group: 'input' },
            { type: 'section', label: 'Section Header', group: 'layout' },
            { type: 'image', label: 'Image', group: 'media' },
            { type: 'video', label: 'Video', group: 'media' },
        ];
    }

    init() {
        this.container = document.getElementById(this.containerId);
        if (!this.container) return;
        this.render();
    }

    render() {
        this.container.innerHTML = `
            <h4 class="fb-heading">Custom Form Fields</h4>
            <p class="fb-subtitle">Build a custom form like Google Forms. Click an element on the right to add it.</p>
            <div class="fb-canvas" id="${this.containerId}-canvas">
                ${this.fields.length === 0 ? this._emptyState() : ''}
            </div>
            <div class="fb-palette">
                <div class="fb-palette-title">Add Elements</div>
                <div class="fb-palette-grid">
                    ${this._renderPalette()}
                </div>
            </div>
        `;

        this._renderCanvas();
        this._attachPaletteEvents();
    }

    _emptyState() {
        return `
            <div class="fb-canvas-empty">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 8v8"/><path d="M8 12h8"/>
                </svg>
                <span>Click an element from the right panel to start building</span>
            </div>
        `;
    }

    _renderPalette() {
        let html = '';
        let lastGroup = '';

        this.fieldTypes.forEach(ft => {
            if (ft.group !== lastGroup && lastGroup !== '') {
                html += '<div class="fb-palette-divider"></div>';
            }
            lastGroup = ft.group;

            html += `
                <div class="fb-palette-item" data-type="${ft.type}">
                    ${this.icons[ft.type] || ''}
                    <span>${ft.label}</span>
                </div>
            `;
        });

        return html;
    }

    _attachPaletteEvents() {
        const items = this.container.querySelectorAll('.fb-palette-item');
        items.forEach(item => {
            item.addEventListener('click', () => {
                const type = item.dataset.type;
                this.addField(type);
            });
        });
    }

    addField(type, afterIndex = -1) {
        const field = this._createFieldData(type);
        const insertAt = afterIndex >= 0 ? afterIndex + 1 :
            this.activeFieldIndex >= 0 ? this.activeFieldIndex + 1 :
                this.fields.length;

        this.fields.splice(insertAt, 0, field);
        this.activeFieldIndex = insertAt;
        this._renderCanvas();
        this.onChange(this.fields);

        // Scroll to new field
        setTimeout(() => {
            const el = this.container.querySelector(`[data-field-index="${insertAt}"]`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 50);
    }

    _createFieldData(type) {
        const defaults = {
            text: { type: 'text', label: '', placeholder: 'Enter text...', required: false, description: '' },
            textarea: { type: 'textarea', label: '', placeholder: 'Enter details...', required: false, description: '' },
            number: { type: 'number', label: '', placeholder: '0', required: false, description: '' },
            date: { type: 'date', label: '', placeholder: '', required: false, description: '' },
            select: { type: 'select', label: '', options: ['Option 1', 'Option 2', 'Option 3'], required: false, description: '' },
            multichoice: { type: 'multichoice', label: '', options: ['Option 1', 'Option 2', 'Option 3'], required: false, description: '' },
            file: { type: 'file', label: '', required: false, description: '', accept: '.pdf,.jpg,.png,.doc,.docx' },
            section: { type: 'section', label: '', description: '' },
            image: { type: 'image', label: '', url: '' },
            video: { type: 'video', label: '', url: '' },
        };
        return JSON.parse(JSON.stringify(defaults[type] || defaults.text));
    }

    removeField(index) {
        this.fields.splice(index, 1);
        if (this.activeFieldIndex >= this.fields.length) {
            this.activeFieldIndex = this.fields.length - 1;
        }
        this._renderCanvas();
        this.onChange(this.fields);
    }

    duplicateField(index) {
        const copy = JSON.parse(JSON.stringify(this.fields[index]));
        this.fields.splice(index + 1, 0, copy);
        this.activeFieldIndex = index + 1;
        this._renderCanvas();
        this.onChange(this.fields);
    }

    moveField(index, direction) {
        const newIndex = index + direction;
        if (newIndex < 0 || newIndex >= this.fields.length) return;
        const temp = this.fields[index];
        this.fields[index] = this.fields[newIndex];
        this.fields[newIndex] = temp;
        this.activeFieldIndex = newIndex;
        this._renderCanvas();
        this.onChange(this.fields);
    }

    setActive(index) {
        this.activeFieldIndex = index;
        this._renderCanvas();
    }

    getFields() {
        return JSON.parse(JSON.stringify(this.fields));
    }

    setFields(fields) {
        this.fields = JSON.parse(JSON.stringify(fields || []));
        this.activeFieldIndex = -1;
        if (this.container) this._renderCanvas();
    }

    _renderCanvas() {
        const canvas = this.container.querySelector(`#${this.containerId}-canvas`);
        if (!canvas) return;

        if (this.fields.length === 0) {
            canvas.innerHTML = this._emptyState();
            return;
        }

        let html = '';

        // Insert line at top
        html += this._insertLine(-1);

        this.fields.forEach((field, i) => {
            html += this._renderField(field, i);
            html += this._insertLine(i);
        });

        canvas.innerHTML = html;

        // Attach events
        this._attachFieldEvents();
        this._attachInsertLineEvents();
        this._attachDragEvents();
    }

    _insertLine(afterIndex) {
        return `
            <div class="fb-insert-line" data-insert-after="${afterIndex}">
                <div class="fb-insert-line-inner">
                    ${this.icons.plus} Insert here
                </div>
            </div>
        `;
    }

    _renderField(field, index) {
        const isActive = index === this.activeFieldIndex;
        const typeInfo = this.fieldTypes.find(t => t.type === field.type) || { label: field.type };
        const isSection = field.type === 'section';
        const isMedia = field.type === 'image' || field.type === 'video';

        let classes = 'fb-field';
        if (isActive) classes += ' fb-field-active';
        if (isSection) classes += ' fb-field-section';
        if (isMedia) classes += ' fb-field-media';

        let bodyHtml = this._renderFieldBody(field);
        let configHtml = this._renderFieldConfig(field, index);

        return `
            <div class="${classes}" data-field-index="${index}" draggable="true">
                <div class="fb-field-top">
                    <span class="fb-drag-handle" title="Drag to reorder">${this.icons.drag}</span>
                    <span class="fb-field-type-badge">${typeInfo.label}</span>
                    <div class="fb-field-label-wrap">
                        <input type="text" class="fb-field-label" value="${this._esc(field.label)}"
                            placeholder="Enter label..." data-index="${index}" data-prop="label">
                    </div>
                    <div class="fb-field-actions">
                        <button title="Move up" class="fb-btn-move" data-index="${index}" data-dir="-1">${this.icons.moveUp}</button>
                        <button title="Move down" class="fb-btn-move" data-index="${index}" data-dir="1">${this.icons.moveDown}</button>
                        <button title="Settings" class="fb-btn-config" data-index="${index}">${this.icons.settings}</button>
                        <button title="Duplicate" class="fb-btn-copy" data-index="${index}">${this.icons.copy}</button>
                        <button title="Remove" class="fb-btn-delete" data-index="${index}">${this.icons.trash}</button>
                    </div>
                </div>
                <div class="fb-field-body">${bodyHtml}</div>
                <div class="fb-field-config ${isActive ? 'open' : ''}" id="fb-config-${this.containerId}-${index}">
                    ${configHtml}
                </div>
            </div>
        `;
    }

    _renderFieldBody(field) {
        switch (field.type) {
            case 'text':
            case 'number':
            case 'date':
                return `<div class="fb-field-preview">${this._esc(field.placeholder || (field.type === 'date' ? 'Select date' : 'Response'))}</div>`;
            case 'textarea':
                return `<div class="fb-field-preview fb-field-preview-textarea">${this._esc(field.placeholder || 'Long answer text')}</div>`;
            case 'select':
                return `<div class="fb-field-preview">${this._esc((field.options || [])[0] || 'Select an option')}</div>`;
            case 'multichoice':
                return `<div class="fb-mc-preview">${(field.options || []).slice(0, 4).map(o =>
                    `<div class="fb-mc-option"><div class="fb-mc-circle"></div>${this._esc(o)}</div>`
                ).join('')}${(field.options || []).length > 4 ? '<div class="fb-mc-option" style="color:rgba(255,255,255,0.2);">...</div>' : ''}</div>`;
            case 'file':
                return `<div class="fb-field-preview" style="text-align:center;padding:1rem;">Upload file (${this._esc(field.accept || 'any')})</div>`;
            case 'section':
                return field.description ? `<p style="font-size:0.78rem;color:rgba(255,255,255,0.35);margin:0;">${this._esc(field.description)}</p>` : '';
            case 'image':
                return field.url ? `<img src="${this._esc(field.url)}" alt="" style="max-width:100%;max-height:120px;border-radius:6px;border:1px solid rgba(255,255,255,0.06);margin-top:0.25rem;">` :
                    `<div class="fb-field-preview" style="text-align:center;padding:1rem;">Image URL will display here</div>`;
            case 'video':
                return field.url ? `<a href="${this._esc(field.url)}" target="_blank" style="color:#60a5fa;font-size:0.82rem;">View video</a>` :
                    `<div class="fb-field-preview" style="text-align:center;padding:1rem;">Video URL will display here</div>`;
            default:
                return '';
        }
    }

    _renderFieldConfig(field, index) {
        let html = '';

        // Common: description (except section - handled inline)
        if (field.type !== 'section') {
            html += `
                <div class="fb-config-row">
                    <div class="fb-config-group">
                        <label>Placeholder</label>
                        <input type="text" value="${this._esc(field.placeholder || '')}"
                            data-index="${index}" data-prop="placeholder" class="fb-config-input"
                            placeholder="Placeholder text...">
                    </div>
                </div>
            `;
        }

        if (field.type === 'section') {
            html += `
                <div class="fb-config-row">
                    <div class="fb-config-group">
                        <label>Section Description</label>
                        <textarea rows="2" data-index="${index}" data-prop="description"
                            class="fb-config-input" placeholder="Description...">${this._esc(field.description || '')}</textarea>
                    </div>
                </div>
            `;
        }

        if (field.type === 'image' || field.type === 'video') {
            html += `
                <div class="fb-config-row">
                    <div class="fb-config-group">
                        <label>${field.type === 'image' ? 'Image' : 'Video'} URL</label>
                        <input type="url" value="${this._esc(field.url || '')}"
                            data-index="${index}" data-prop="url" class="fb-config-input"
                            placeholder="https://...">
                    </div>
                </div>
            `;
        }

        // Options for select / multichoice
        if (field.type === 'select' || field.type === 'multichoice') {
            html += `
                <div class="fb-config-row">
                    <div class="fb-config-group">
                        <label>Options</label>
                        <div class="fb-options-list" data-index="${index}">
                            ${(field.options || []).map((opt, oi) => `
                                <div class="fb-option-row">
                                    <input type="text" value="${this._esc(opt)}" data-index="${index}" data-opt-index="${oi}" class="fb-option-input">
                                    <button class="fb-option-remove" data-index="${index}" data-opt-index="${oi}" title="Remove option">x</button>
                                </div>
                            `).join('')}
                        </div>
                        <button class="fb-add-option-btn" data-index="${index}">+ Add option</button>
                    </div>
                </div>
            `;
        }

        if (field.type === 'file') {
            html += `
                <div class="fb-config-row">
                    <div class="fb-config-group">
                        <label>Accepted file types</label>
                        <input type="text" value="${this._esc(field.accept || '')}"
                            data-index="${index}" data-prop="accept" class="fb-config-input"
                            placeholder=".pdf,.jpg,.png">
                    </div>
                </div>
            `;
        }

        // Required toggle (not for section, image, video)
        if (!['section', 'image', 'video'].includes(field.type)) {
            html += `
                <div class="fb-config-row">
                    <label class="fb-config-toggle">
                        <input type="checkbox" ${field.required ? 'checked' : ''}
                            data-index="${index}" data-prop="required" class="fb-config-checkbox">
                        Required field
                    </label>
                </div>
            `;
        }

        return html;
    }

    _attachFieldEvents() {
        // Click field to activate
        this.container.querySelectorAll('.fb-field').forEach(el => {
            el.addEventListener('click', (e) => {
                if (e.target.closest('button') || e.target.closest('input') || e.target.closest('textarea')) return;
                const idx = parseInt(el.dataset.fieldIndex);
                this.setActive(idx === this.activeFieldIndex ? -1 : idx);
            });
        });

        // Label input
        this.container.querySelectorAll('.fb-field-label').forEach(input => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.dataset.index);
                this.fields[idx].label = e.target.value;
                this.onChange(this.fields);
            });
            input.addEventListener('focus', (e) => {
                const idx = parseInt(e.target.dataset.index);
                if (this.activeFieldIndex !== idx) {
                    this.activeFieldIndex = idx;
                    this._toggleConfigPanels();
                }
            });
        });

        // Config inputs
        this.container.querySelectorAll('.fb-config-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.dataset.index);
                const prop = e.target.dataset.prop;
                this.fields[idx][prop] = e.target.value;
                this.onChange(this.fields);
            });
            input.addEventListener('blur', (e) => {
                // Re-render body to update preview
                const idx = parseInt(e.target.dataset.index);
                const bodyEl = this.container.querySelector(`[data-field-index="${idx}"] .fb-field-body`);
                if (bodyEl) bodyEl.innerHTML = this._renderFieldBody(this.fields[idx]);
            });
        });

        // Checkboxes
        this.container.querySelectorAll('.fb-config-checkbox').forEach(cb => {
            cb.addEventListener('change', (e) => {
                const idx = parseInt(e.target.dataset.index);
                const prop = e.target.dataset.prop;
                this.fields[idx][prop] = e.target.checked;
                this.onChange(this.fields);
            });
        });

        // Option inputs
        this.container.querySelectorAll('.fb-option-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.dataset.index);
                const oi = parseInt(e.target.dataset.optIndex);
                this.fields[idx].options[oi] = e.target.value;
                this.onChange(this.fields);
            });
            input.addEventListener('blur', (e) => {
                const idx = parseInt(e.target.dataset.index);
                const bodyEl = this.container.querySelector(`[data-field-index="${idx}"] .fb-field-body`);
                if (bodyEl) bodyEl.innerHTML = this._renderFieldBody(this.fields[idx]);
            });
        });

        // Remove option
        this.container.querySelectorAll('.fb-option-remove').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(btn.dataset.index);
                const oi = parseInt(btn.dataset.optIndex);
                this.fields[idx].options.splice(oi, 1);
                this._renderCanvas();
                this.onChange(this.fields);
            });
        });

        // Add option
        this.container.querySelectorAll('.fb-add-option-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.index);
                if (!this.fields[idx].options) this.fields[idx].options = [];
                this.fields[idx].options.push('Option ' + (this.fields[idx].options.length + 1));
                this._renderCanvas();
                this.onChange(this.fields);
            });
        });

        // Move buttons
        this.container.querySelectorAll('.fb-btn-move').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.index);
                const dir = parseInt(btn.dataset.dir);
                this.moveField(idx, dir);
            });
        });

        // Config toggle
        this.container.querySelectorAll('.fb-btn-config').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.index);
                this.setActive(idx === this.activeFieldIndex ? -1 : idx);
            });
        });

        // Duplicate
        this.container.querySelectorAll('.fb-btn-copy').forEach(btn => {
            btn.addEventListener('click', () => {
                this.duplicateField(parseInt(btn.dataset.index));
            });
        });

        // Delete
        this.container.querySelectorAll('.fb-btn-delete').forEach(btn => {
            btn.addEventListener('click', () => {
                this.removeField(parseInt(btn.dataset.index));
            });
        });
    }

    _attachDragEvents() {
        const fieldEls = this.container.querySelectorAll('.fb-field[draggable]');
        fieldEls.forEach(el => {
            el.addEventListener('dragstart', (e) => {
                this.dragIndex = parseInt(el.dataset.fieldIndex);
                el.classList.add('fb-field-dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', this.dragIndex);
            });
            el.addEventListener('dragend', () => {
                el.classList.remove('fb-field-dragging');
                this.container.querySelectorAll('.fb-drop-indicator').forEach(d => d.classList.remove('active'));
                this.dragIndex = -1;
            });
            el.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                const targetIdx = parseInt(el.dataset.fieldIndex);
                if (targetIdx === this.dragIndex) return;
                // Show drop indicator
                this.container.querySelectorAll('.fb-insert-line').forEach(line => {
                    const afterIdx = parseInt(line.dataset.insertAfter);
                    const rect = el.getBoundingClientRect();
                    const midY = rect.top + rect.height / 2;
                    if (e.clientY < midY && afterIdx === targetIdx - 1) {
                        line.classList.add('active');
                    } else if (e.clientY >= midY && afterIdx === targetIdx) {
                        line.classList.add('active');
                    } else {
                        line.classList.remove('active');
                    }
                });
            });
            el.addEventListener('drop', (e) => {
                e.preventDefault();
                const fromIdx = this.dragIndex;
                const toIdx = parseInt(el.dataset.fieldIndex);
                if (fromIdx === toIdx || fromIdx < 0) return;
                const rect = el.getBoundingClientRect();
                const midY = rect.top + rect.height / 2;
                let newIdx = e.clientY < midY ? toIdx : toIdx + 1;
                if (fromIdx < newIdx) newIdx--;
                const moved = this.fields.splice(fromIdx, 1)[0];
                this.fields.splice(newIdx, 0, moved);
                this.activeFieldIndex = newIdx;
                this._renderCanvas();
                this.onChange(this.fields);
            });
        });
    }

    _attachInsertLineEvents() {
        this.container.querySelectorAll('.fb-insert-line').forEach(line => {
            line.addEventListener('click', () => {
                const afterIndex = parseInt(line.dataset.insertAfter);
                this.activeFieldIndex = afterIndex;
                // Show indicator that this position is selected
                this.container.querySelectorAll('.fb-insert-line').forEach(l => l.classList.remove('active'));
                line.classList.add('active');
            });
        });
    }

    _toggleConfigPanels() {
        this.container.querySelectorAll('.fb-field').forEach((el, i) => {
            const idx = parseInt(el.dataset.fieldIndex);
            el.classList.toggle('fb-field-active', idx === this.activeFieldIndex);
            const config = el.querySelector('.fb-field-config');
            if (config) config.classList.toggle('open', idx === this.activeFieldIndex);
        });
    }

    _esc(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
}

// Make available globally
window.FormBuilder = FormBuilder;
