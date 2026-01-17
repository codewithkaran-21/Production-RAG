class MultiDocChat {
    constructor() {
        this.files = [];
        this.sessionId = null;
        this.apiBase = window.location.origin;
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        // File upload
        document.getElementById('fileInput').addEventListener('change', (e) => this.handleFileSelect(e));
        document.getElementById('uploadBtn').addEventListener('click', () => this.uploadFiles());
        
        // Chat
        document.getElementById('startChatBtn')?.addEventListener('click', () => this.startChat());
        document.getElementById('sendMessageBtn').addEventListener('click', () => this.sendMessage());
        document.getElementById('messageInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // Clear files
        document.getElementById('clearFilesBtn')?.addEventListener('click', () => this.clearFiles());
    }

    handleFileSelect(event) {
        const selectedFiles = Array.from(event.target.files);
        const fileList = document.getElementById('fileList');
        
        selectedFiles.forEach(file => {
            if (!this.files.some(f => f.name === file.name)) {
                this.files.push(file);
                this.renderFileList();
            }
        });
        
        // Reset input to allow selecting same file again
        event.target.value = '';
    }

    renderFileList() {
        const fileList = document.getElementById('fileList');
        const fileCount = document.getElementById('fileCount');
        
        if (this.files.length === 0) {
            fileList.innerHTML = '<p class="empty-message">No files selected</p>';
            fileCount.textContent = '0';
            return;
        }

        fileCount.textContent = this.files.length;
        
        fileList.innerHTML = this.files.map((file, index) => `
            <li class="fade-in">
                <div class="file-info">
                    <span class="file-icon">📄</span>
                    <span class="file-name">${file.name}</span>
                    <span class="file-size">(${this.formatFileSize(file.size)})</span>
                </div>
                <button class="remove-btn" onclick="app.removeFile(${index})">×</button>
            </li>
        `).join('');
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    removeFile(index) {
        this.files.splice(index, 1);
        this.renderFileList();
    }

    clearFiles() {
        this.files = [];
        this.renderFileList();
    }

    async uploadFiles() {
        if (this.files.length === 0) {
            this.showAlert('Please select at least one file', 'error');
            return;
        }

        this.showLoading(true);
        
        const formData = new FormData();
        this.files.forEach(file => {
            formData.append('files', file);
        });

        try {
            const response = await fetch('/upload', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();
            
            if (response.ok) {
                this.sessionId = data.session_id;
                this.showSessionInfo();
                this.showAlert('Files uploaded and indexed successfully!', 'success');
                setTimeout(() => {
                    this.showChatInterface();
                }, 1500);
            } else {
                throw new Error(data.detail || 'Upload failed');
            }
        } catch (error) {
            this.showAlert(`Upload failed: ${error.message}`, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    showLoading(show) {
        const loading = document.getElementById('loading');
        loading.style.display = show ? 'block' : 'none';
    }

    showAlert(message, type) {
        const alertDiv = document.getElementById('alert');
        alertDiv.className = `alert alert-${type}`;
        alertDiv.textContent = message;
        alertDiv.style.display = 'block';
        
        setTimeout(() => {
            alertDiv.style.display = 'none';
        }, 5000);
    }

    showSessionInfo() {
        const sessionInfo = document.getElementById('sessionInfo');
        const sessionIdSpan = document.getElementById('sessionId');
        
        sessionIdSpan.textContent = this.sessionId;
        sessionInfo.style.display = 'block';
    }

    showChatInterface() {
        document.getElementById('uploadSection').style.display = 'none';
        document.getElementById('chatContainer').style.display = 'flex';
        document.getElementById('messageInput').focus();
    }

    async sendMessage() {
        const input = document.getElementById('messageInput');
        const message = input.value.trim();
        
        if (!message) return;
        
        if (!this.sessionId) {
            this.showAlert('Please upload files first', 'error');
            return;
        }

        // Add user message to chat
        this.addMessage(message, 'user');
        input.value = '';
        
        // Show loading in chat
        this.addLoadingMessage();
        
        try {
            const response = await fetch('/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    session_id: this.sessionId,
                    message: message
                })
            });

            const data = await response.json();
            
            if (response.ok) {
                // Remove loading and add AI response
                this.removeLoadingMessage();
                this.addMessage(data.answer, 'assistant');
            } else {
                throw new Error(data.detail || 'Chat failed');
            }
        } catch (error) {
            this.removeLoadingMessage();
            this.addMessage(`Error: ${error.message}`, 'assistant', true);
        }
    }

    addMessage(content, sender, isError = false) {
        const messagesDiv = document.getElementById('chatMessages');
        const messageClass = isError ? 'assistant error' : sender;
        const avatarText = sender === 'user' ? 'U' : 'AI';
        const avatarBg = sender === 'user' ? 'var(--primary-color)' : 'var(--secondary-color)';
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${messageClass} fade-in`;
        messageDiv.innerHTML = `
            <div class="avatar" style="background: ${avatarBg}">${avatarText}</div>
            <div class="message-content">
                <div class="message-text">${this.formatMessage(content)}</div>
                <div class="message-time">${this.getCurrentTime()}</div>
            </div>
        `;
        
        messagesDiv.appendChild(messageDiv);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }

    addLoadingMessage() {
        const messagesDiv = document.getElementById('chatMessages');
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'message assistant';
        loadingDiv.id = 'loadingMessage';
        loadingDiv.innerHTML = `
            <div class="avatar" style="background: var(--secondary-color)">AI</div>
            <div class="message-content">
                <div class="spinner" style="width: 20px; height: 20px;"></div>
            </div>
        `;
        
        messagesDiv.appendChild(loadingDiv);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }

    removeLoadingMessage() {
        const loadingMessage = document.getElementById('loadingMessage');
        if (loadingMessage) {
            loadingMessage.remove();
        }
    }

    formatMessage(text) {
        // Simple markdown-like formatting
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>')
            .replace(/`(.*?)`/g, '<code>$1</code>');
    }

    getCurrentTime() {
        const now = new Date();
        return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    async startChat() {
        // If coming from upload page, redirect to chat page
        if (this.sessionId) {
            window.location.href = `/chat-ui?session=${this.sessionId}`;
        }
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new MultiDocChat();
    
    // Parse URL parameters for session ID
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session');
    
    if (sessionId) {
        window.app.sessionId = sessionId;
        document.getElementById('sessionId').textContent = sessionId;
        document.getElementById('sessionInfo').style.display = 'block';
        document.getElementById('uploadSection').style.display = 'none';
        document.getElementById('chatContainer').style.display = 'flex';
    }
});