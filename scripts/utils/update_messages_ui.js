const fs = require('fs');
const path = require('path');

// 1. Append CSS to vendor-portal.css
const cssPath = path.join(__dirname, 'public', 'vendor-portal.css');
const cssAppends = `
/* ============================================
   CHAT UI (WHATSAPP STYLE)
   ============================================ */
.chat-container {
    background: #0b141a;
    border: 1px solid rgba(255,255,255,0.06);
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    height: 75vh;
    max-height: 850px;
    overflow: hidden;
    position: relative;
    box-shadow: 0 10px 40px rgba(0,0,0,0.5);
}

.chat-header {
    background: #202c33;
    padding: 1rem 1.5rem;
    display: flex;
    align-items: center;
    border-bottom: 1px solid rgba(255,255,255,0.05);
    z-index: 2;
}

.chat-header-info h3 {
    margin: 0;
    font-size: 1.15rem;
    color: #e9edef;
    font-family: 'Outfit', sans-serif;
    font-weight: 500;
}
.chat-header-info p {
    margin: 0;
    font-size: 0.85rem;
    color: #8696a0;
    margin-top: 0.15rem;
}

.chat-messages {
    flex: 1;
    overflow-y: auto;
    padding: 1.5rem;
    background-color: #0b141a;
    background-image: radial-gradient(circle at center, rgba(255,255,255,0.01) 0, transparent 1px);
    background-size: 10px 10px;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.chat-bubble {
    max-width: 75%;
    padding: 0.6rem 0.85rem;
    border-radius: 10px;
    font-size: 0.95rem;
    line-height: 1.45;
    position: relative;
    word-wrap: break-word;
}

.chat-bubble.sent {
    align-self: flex-end;
    background: #005c4b;
    color: #e9edef;
    border-top-right-radius: 0;
}

.chat-bubble.received {
    align-self: flex-start;
    background: #202c33;
    color: #e9edef;
    border-top-left-radius: 0;
}

.chat-bubble-meta {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 0.4rem;
    margin-top: 0.35rem;
    font-size: 0.7rem;
    color: rgba(255,255,255,0.55);
}

.chat-bubble-subject {
    font-weight: 600;
    margin-bottom: 0.25rem;
    color: #8bd3c2;
    font-size: 0.85rem;
}

.chat-bubble.received .chat-bubble-subject {
    color: #53bdeb;
}

.chat-attachment {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    background: rgba(0,0,0,0.15);
    padding: 0.5rem;
    border-radius: 8px;
    margin-top: 0.5rem;
}

.chat-attachment a {
    color: #53bdeb;
    text-decoration: none;
    font-size: 0.85rem;
}

.chat-input-area {
    background: #202c33;
    padding: 1rem 1.5rem;
    display: flex;
    gap: 0.75rem;
    align-items: flex-end;
}

.chat-input-wrapper {
    flex: 1;
    background: #2a3942;
    border-radius: 14px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.chat-input-wrapper input[type="text"] {
    background: transparent;
    border: none;
    color: #e9edef;
    padding: 0.75rem 1rem 0.25rem;
    font-size: 0.95rem;
    outline: none;
    font-family: 'Inter', sans-serif;
}
.chat-input-wrapper input[type="text"]::placeholder {
    color: #8696a0;
}

.chat-input-wrapper textarea {
    background: transparent;
    border: none;
    color: #e9edef;
    padding: 0.5rem 1rem 0.75rem;
    font-size: 0.95rem;
    outline: none;
    resize: none;
    font-family: 'Inter', sans-serif;
    line-height: 1.4;
}
.chat-input-wrapper textarea::placeholder {
    color: #8696a0;
}

.chat-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.25rem 1rem 0.5rem;
    background: rgba(0,0,0,0.1);
}

.chat-attach-label {
    color: #8696a0;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.85rem;
    transition: color 0.2s;
}
.chat-attach-label:hover {
    color: #d1d7db;
}

.chat-send-btn {
    background: #00a884;
    color: #fff;
    border: none;
    border-radius: 50%;
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.2s;
    flex-shrink: 0;
    margin-bottom: 2px;
}
.chat-send-btn:hover {
    background: #029071;
}

.file-name-preview {
    font-size: 0.8rem;
    color: #53bdeb;
    max-width: 150px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
`;

let currentCss = fs.readFileSync(cssPath, 'utf8');
if (!currentCss.includes('CHAT UI (WHATSAPP STYLE)')) {
    fs.writeFileSync(cssPath, currentCss + '\n' + cssAppends, 'utf8');
    console.log('Appended WhatsApp CSS');
}

// 2. Update messages.html in vendor, individual, company folders
const newMessagesHtml = `<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Messages | Portal - Teanbris Studio</title>
    <meta name="robots" content="noindex, nofollow">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="icon" type="image/png" href="../../logo.png">
    <link rel="stylesheet" href="../../vendor-portal.css">
</head>

<body class="vendor-body">
    <nav class="vendor-nav">
        <div class="vendor-nav-inner">
            <div class="vendor-nav-left">
                <img src="../../logo.png" alt="Teanbris Studio">
                <h1>Teanbris Studio</h1>
                <span class="portal-badge" id="portal-badge">Portal</span>
            </div>
            <div class="vendor-nav-right">
                <a href="index.html" class="vendor-nav-link">Dashboard</a>
                <a href="projects.html" class="vendor-nav-link">Projects</a>
                <a href="my-projects.html" class="vendor-nav-link">My Projects</a>
                <a href="submit-work.html" class="vendor-nav-link">Submit Work</a>
                <a href="messages.html" class="vendor-nav-link active">Messages</a>
                <a href="profile.html" class="vendor-nav-link">Profile</a>
                <div class="vendor-nav-user">
                    <div class="vendor-nav-avatar" id="nav-avatar">?</div>
                </div>
                <button class="vendor-logout-btn" id="logout-btn">Logout</button>
            </div>
        </div>
    </nav>

    <div class="vendor-content">
        <div class="chat-container">
            <div class="chat-header">
                <div style="width: 42px; height: 42px; border-radius: 50%; background: #60a5fa; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; font-weight: 600; margin-right: 1rem;">
                    TS
                </div>
                <div class="chat-header-info">
                    <h3>Teanbris Admin Support</h3>
                    <p>Usually replies within a few hours</p>
                </div>
            </div>

            <div class="chat-messages" id="messages-list">
                <div class="vendor-loading" style="margin: auto;">
                    <div class="vendor-spinner"></div>
                </div>
            </div>

            <form id="message-form" class="chat-input-area">
                <div class="chat-input-wrapper">
                    <input type="text" id="msg-subject" required placeholder="Subject (e.g. Question about project)">
                    <textarea id="msg-body" rows="2" required placeholder="Type a message..."></textarea>
                    
                    <div class="chat-actions">
                        <label for="msg-file" class="chat-attach-label">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                            </svg>
                            <span>Attach</span>
                        </label>
                        <input type="file" id="msg-file" accept=".pdf,.jpg,.jpeg,.png,.gif,.webp" style="display: none;">
                        <span id="file-name" class="file-name-preview"></span>
                    </div>
                </div>
                
                <button type="submit" class="chat-send-btn" id="send-btn">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:2px; margin-top:2px;">
                        <line x1="22" y1="2" x2="11" y2="13" />
                        <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                </button>
            </form>
            <div id="upload-progress" style="display:none; position:absolute; bottom:0; left:0; width:100%; height:4px; background:rgba(0,0,0,0.5);">
                <div id="upload-bar" style="height:100%; background:#00a884; width:0%; transition:width 0.3s;"></div>
            </div>
        </div>
    </div>

    <script src="../../vendor-portal.js"></script>
    <script>
        (async function () {
            await initVendorFirebase();
            const user = await requireAuth('../../auth.html');

            document.getElementById('nav-avatar').textContent = getInitials(user.displayName);
            document.getElementById('logout-btn').addEventListener('click', async () => {
                await vendorSignOut();
                window.location.href = '../../auth.html';
            });

            // Set badge based on folder
            const pathParts = window.location.pathname.split('/');
            const folder = pathParts[pathParts.length - 2] || 'vendor';
            const properName = folder.charAt(0).toUpperCase() + folder.slice(1) + ' Portal';
            document.getElementById('portal-badge').textContent = properName;

            // Handle file input display
            document.getElementById('msg-file').addEventListener('change', function(e) {
                const nameEl = document.getElementById('file-name');
                if (e.target.files.length > 0) {
                    nameEl.textContent = e.target.files[0].name;
                } else {
                    nameEl.textContent = '';
                }
            });

            // Auto-resize textarea
            const textarea = document.getElementById('msg-body');
            textarea.addEventListener('input', function() {
                this.style.height = 'auto';
                this.style.height = (this.scrollHeight) + 'px';
                if(this.scrollHeight > 150) {
                    this.style.overflowY = 'auto';
                } else {
                    this.style.overflowY = 'hidden';
                }
            });

            // Load messages
            async function loadMessages() {
                try {
                    const messages = await getMyMessages(user.uid);
                    renderMessages(messages.reverse() || []); // reverse to show oldest top, newest bottom
                } catch (err) {
                    console.error('Messages load error:', err);
                    document.getElementById('messages-list').innerHTML = '<div style="color:#f87171;text-align:center;padding:2rem;">Error loading messages</div>';
                }
            }

            function renderMessages(messages) {
                const container = document.getElementById('messages-list');

                if (messages.length === 0) {
                    container.innerHTML = \`
                        <div style="text-align:center; color:rgba(255,255,255,0.4); margin:auto; padding:2rem; background:rgba(255,255,255,0.02); border-radius:12px;">
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom:1rem;opacity:0.5;">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                            </svg>
                            <p style="font-size:1rem;color:#e9edef;">This chat is secure</p>
                            <p style="font-size:0.85rem;margin-top:0.5rem;">Send a message to Teanbris Admin to get started.</p>
                        </div>
                    \`;
                    return;
                }

                container.innerHTML = messages.map(m => {
                    const attachmentHtml = m.attachmentUrl ? \`
                        <div class="chat-attachment">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#53bdeb" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
                            <a href="\${escapeHtml(m.attachmentUrl)}" target="_blank">\${escapeHtml(m.attachmentName || 'Attached File')}</a>
                        </div>\` : '';

                    const replyAttachmentHtml = m.replyAttachmentUrl ? \`
                        <div class="chat-attachment">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#53bdeb" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
                            <a href="\${escapeHtml(m.replyAttachmentUrl)}" target="_blank">\${escapeHtml(m.replyAttachmentName || 'Attached File')}</a>
                        </div>\` : '';

                    // The sent message bubble
                    let html = \`
                    <div class="chat-bubble sent">
                        <div class="chat-bubble-subject">\${escapeHtml(m.subject)}</div>
                        <div>\${escapeHtml(m.body).replace(/\\n/g, '<br>')}</div>
                        \${attachmentHtml}
                        <div class="chat-bubble-meta">
                            <span>\${formatTimestamp(m.sentAt)}</span>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="\${m.status === 'read' ? '#53bdeb' : 'rgba(255,255,255,0.6)'}" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        </div>
                    </div>
                    \`;

                    // The auto-response or admin reply bubble
                    if (m.adminReply) {
                        html += \`
                        <div class="chat-bubble received">
                            <div class="chat-bubble-subject">Teanbris Admin</div>
                            <div>\${escapeHtml(m.adminReply).replace(/\\n/g, '<br>')}</div>
                            \${replyAttachmentHtml}
                            <div class="chat-bubble-meta">
                                <span>\${formatTimestamp(m.repliedAt || m.sentAt)}</span>
                            </div>
                        </div>
                        \`;
                    } else if (m.autoResponse) {
                        html += \`
                        <div class="chat-bubble received">
                            <div style="font-size: 0.8rem; color: #8696a0; font-style: italic; margin-bottom:0.25rem;">Automated System</div>
                            <div>\${escapeHtml(m.autoResponse)}</div>
                            <div class="chat-bubble-meta">
                                <span>Just now</span>
                            </div>
                        </div>
                        \`;
                    }

                    return html;
                }).join('');

                // Scroll to bottom
                setTimeout(() => {
                    container.scrollTop = container.scrollHeight;
                }, 50);
            }

            await loadMessages();

            // Send message
            document.getElementById('message-form').addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = document.getElementById('send-btn');
                const subject = document.getElementById('msg-subject').value.trim();
                const body = document.getElementById('msg-body').value.trim();

                if (!subject || !body) {
                    showToast('Please fill in both Subject and Message', 'error');
                    return;
                }

                btn.style.opacity = '0.5';
                btn.disabled = true;

                try {
                    let attachmentUrl = '';
                    let attachmentName = '';

                    // Handle file upload
                    const fileInput = document.getElementById('msg-file');
                    if (fileInput.files.length > 0) {
                        const file = fileInput.files[0];
                        if (file.size > 10 * 1024 * 1024) {
                            showToast('File is too large. Max 10MB.', 'error');
                            btn.style.opacity = '1';
                            btn.disabled = false;
                            return;
                        }

                        attachmentName = file.name;
                        document.getElementById('upload-progress').style.display = 'block';

                        try {
                            const { getApp } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js');
                            const { getStorage, ref, uploadBytes, getDownloadURL } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js');
                            
                            // Get the app initialized in vendor-portal.js
                            const storage = getStorage(getApp());
                            const storageRef = ref(storage, \`message-attachments/\${user.uid}/\${Date.now()}_\${file.name}\`);
                            
                            await uploadBytes(storageRef, file);
                            attachmentUrl = await getDownloadURL(storageRef);
                            
                            document.getElementById('upload-bar').style.width = '100%';
                        } catch (storageErr) {
                            console.error('File upload error:', storageErr);
                            showToast('File upload failed. Check Firebase Storage rules.', 'error');
                            // We return early here so empty files don't get appended if the upload broke
                            document.getElementById('upload-progress').style.display = 'none';
                            btn.style.opacity = '1';
                            btn.disabled = false;
                            return; 
                        }
                        document.getElementById('upload-progress').style.display = 'none';
                        document.getElementById('upload-bar').style.width = '0%';
                        document.getElementById('file-name').textContent = '';
                        fileInput.value = '';
                    }

                    await sendMessage({
                        userId: user.uid,
                        userName: user.displayName || '',
                        userEmail: user.email,
                        subject,
                        body,
                        projectId: null,
                        attachmentUrl,
                        attachmentName
                    });

                    // Clear form
                    document.getElementById('msg-subject').value = '';
                    document.getElementById('msg-body').value = '';
                    document.getElementById('msg-body').style.height = 'auto';
                    
                    await loadMessages();
                } catch (err) {
                    console.error('Send message error:', err);
                    showToast('Error sending message. Please try again.', 'error');
                } finally {
                    btn.style.opacity = '1';
                    btn.disabled = false;
                }
            });
            
            // Allow sending with Enter key inside textarea (Shift+Enter for new line)
            document.getElementById('msg-body').addEventListener('keydown', function(e) {
                if(e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    document.getElementById('message-form').dispatchEvent(new Event('submit'));
                }
            });
            
        })();
    </script>
</body>
</html>`;

const accFolders = ['vendor', 'individual', 'company'];
accFolders.forEach(folder => {
    const filePath = path.join(__dirname, 'public', 'account', folder, 'messages.html');
    if (fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, newMessagesHtml, 'utf8');
        console.log('Updated ' + filePath);
    }
});

console.log('Done redesigning messaging UI.');
