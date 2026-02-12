// ==================== CONFIGURATION ====================
const CONFIG = {
  DEFAULT_MODEL: 'llama-3.3-70b-versatile',
  MAX_CHAT_HISTORY: 50,
  AUTO_SAVE: true,
};

// ==================== COMPANY DATA ====================
// Note: Company context is now handled by the backend API
// The COMPANY_CONTEXT in server.js contains all company information


// ==================== UTILITIES ====================
const Utils = {
  generateId: () => Math.random().toString(36).substr(2, 9),

  escapeHtml: (str) => {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  formatTimestamp: (ms) => {
    const date = new Date(ms);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
};

// ==================== STORAGE ====================
const Storage = {
  get: (key) => JSON.parse(localStorage.getItem(key)),
  set: (key, value) => localStorage.setItem(key, JSON.stringify(value)),
};

// ==================== UI CONTROLLER ====================
const UI = {
  toggleSidebar: () => {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('mobileOverlay');
    sidebar.classList.toggle('active');
    overlay?.classList.toggle('active');
  },

  showModal: (modalId) => {
    document.getElementById(modalId).classList.add('active');
  },

  hideModal: (modalId) => {
    document.getElementById(modalId).classList.remove('active');
  },

  showToast: (message, type = 'success') => {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <div class="toast-content">
        <span>${message}</span>
      </div>
    `;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }
};

// ==================== MESSAGE FORMATTER ====================
const MessageFormatter = {
  format: (text) => {
    let formatted = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" class="chat-link">$1</a>');
    formatted = formatted.replace(/\*\*([^\*]+)\*\*/g, '<strong>$1</strong>');
    formatted = formatted.replace(/\*([^\*]+)\*/g, '<em>$1</em>');
    return marked.parse(formatted);
  },

  highlightCode: (container) => {
    container.querySelectorAll('pre code').forEach((block) => {
      hljs.highlightElement(block);
    });
  },

  addCopyButtons: (container) => {
    container.querySelectorAll('pre').forEach((pre) => {
      const btn = document.createElement('button');
      btn.className = 'copy-code-btn';
      btn.textContent = 'Copy';
      btn.onclick = () => {
        const code = pre.querySelector('code').innerText;
        navigator.clipboard.writeText(code);
        btn.textContent = 'Copied!';
        setTimeout(() => btn.textContent = 'Copy', 2000);
      };
      pre.appendChild(btn);
    });
  }
};

// ==================== APP CORE ====================
class ChatApp {
  constructor() {
    this.chats = Storage.get('chats') || [];
    this.currentChatId = null;
    this.currentMessages = [];
    this.settings = Storage.get('settings') || {
      model: CONFIG.DEFAULT_MODEL,
      temperature: 0.7,
      stream: true,
      theme: 'dark'
    };

    this.init();
  }

  init() {
    this.initTheme();
    this.bindEvents();
    this.loadChatHistory();
    this.newChat(false);
    this.updateModelDisplay();
  }

  initTheme() {
    if (this.settings.theme === 'light') {
      document.body.classList.add('light-theme');
      this.updateThemeUI();
    }
  }

  toggleTheme() {
    this.settings.theme = this.settings.theme === 'dark' ? 'light' : 'dark';
    document.body.classList.toggle('light-theme');
    this.updateThemeUI();
    this.saveSettings();
  }

  updateThemeUI() {
    const label = document.getElementById('themeLabel');
    if (label) {
      label.innerText = this.settings.theme === 'dark' ? 'Light mode' : 'Dark mode';
    }
  }

  bindEvents() {
    document.getElementById('sidebarCollapseBtn').addEventListener('click', () => UI.toggleSidebar());
    document.getElementById('newChatBtn').addEventListener('click', () => this.newChat());
    document.getElementById('themeToggleBtn')?.addEventListener('click', () => this.toggleTheme());

    const input = document.getElementById('messageInput');
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.handleSend();
      }
    });

    document.getElementById('sendBtn').addEventListener('click', () => this.handleSend());

    document.querySelector('.model-pill').addEventListener('click', () => UI.showModal('modelModal'));
    document.getElementById('closeModelModal').addEventListener('click', () => UI.hideModal('modelModal'));

    document.querySelectorAll('.pill').forEach(pill => {
      pill.addEventListener('click', () => {
        input.value = pill.innerText;
        input.focus();
      });
    });

    document.querySelectorAll('.model-option').forEach(opt => {
      opt.addEventListener('click', () => {
        this.settings.model = opt.dataset.model;
        this.saveSettings();
        this.updateModelDisplay();
        UI.hideModal('modelModal');
      });
    });

    document.getElementById('mobileOverlay')?.addEventListener('click', () => UI.toggleSidebar());
  }

  updateModelDisplay() {
    const pill = document.querySelector('.model-pill span');
    const model = this.settings.model;
    const name = model.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    pill.innerText = name.includes('Llama') ? 'Llama 3.3' : name;
  }

  async handleSend() {
    const input = document.getElementById('messageInput');
    const content = input.value.trim();
    if (!content) return;

    input.value = '';
    this.addMessage('user', content);

    // Remove welcome screen if it exists
    document.getElementById('welcomeScreen')?.remove();

    this.currentMessages.push({ role: 'user', content });

    this.showTypingIndicator();

    try {
      console.log('Sending message to API:', {
        messagesCount: this.currentMessages.length,
        model: this.settings.model,
        stream: this.settings.stream
      });

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: this.currentMessages,
          model: this.settings.model,
          temperature: this.settings.temperature,
          stream: this.settings.stream,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get response');
      }

      this.hideTypingIndicator();

      if (this.settings.stream) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let assistantMessage = '';
        let messageDiv = null;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);

              if (data === '[DONE]') {
                this.currentMessages.push({ role: 'assistant', content: assistantMessage });
                this.saveChat();
                break;
              }

              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices[0]?.delta?.content || '';

                if (content) {
                  assistantMessage += content;

                  if (!messageDiv) {
                    messageDiv = this.createMessageElement('assistant');
                  }

                  const contentDiv = messageDiv.querySelector('.message-content');
                  contentDiv.innerHTML = MessageFormatter.format(assistantMessage);
                  this.scrollToBottom();
                }
              } catch (e) {
                // Skip invalid JSON
              }
            }
          }
        }

        // Finalize message with highlights and copy buttons
        if (messageDiv) {
          const contentDiv = messageDiv.querySelector('.message-content');
          MessageFormatter.highlightCode(contentDiv);
          MessageFormatter.addCopyButtons(contentDiv);
        }
      } else {
        const data = await response.json();
        const assistantMessage = data.message;

        this.addMessage('assistant', assistantMessage);
        this.currentMessages.push({ role: 'assistant', content: assistantMessage });
        this.saveChat();
      }

    } catch (error) {
      console.error('Chat error:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack
      });
      this.hideTypingIndicator();
      UI.showToast(error.message || 'Failed to generate response', 'error');
      this.addMessage('assistant', 'I encountered an error while processing your request. Please check the browser console for details and ensure the server is running with a valid API key.');
    }
  }

  createMessageElement(role) {
    const container = document.getElementById('messagesContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;

    const avatarSvg = role === 'user'
      ? `<img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Mark" alt="User">`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="url(#starGradient)"/>
         </svg>`;

    messageDiv.innerHTML = `
      <div class="message-avatar">${avatarSvg}</div>
      <div class="message-content"></div>
    `;

    container.appendChild(messageDiv);
    this.scrollToBottom();
    return messageDiv;
  }

  addMessage(role, content) {
    const messageDiv = this.createMessageElement(role);
    const contentDiv = messageDiv.querySelector('.message-content');
    contentDiv.innerHTML = MessageFormatter.format(content);
    MessageFormatter.highlightCode(contentDiv);
    MessageFormatter.addCopyButtons(contentDiv);
  }

  scrollToBottom() {
    const wrapper = document.querySelector('.messages-wrapper');
    wrapper.scrollTop = wrapper.scrollHeight;
  }

  newChat(showToast = true) {
    if (this.currentChatId && CONFIG.AUTO_SAVE) {
      this.saveChat();
    }
    this.currentChatId = Utils.generateId();
    this.currentMessages = [];
    const container = document.getElementById('messagesContainer');
    container.innerHTML = `
      <div class="welcome-screen" id="welcomeScreen">
        <h1>Welcome to ElivaraAI</h1>
        <p class="welcome-subtitle">Intelligence, Engineered. Ask me about our AI automation solutions.</p>
        
        <div class="user-guide">
          <h3>Conversation Guide</h3>
          <ul>
            <li><strong>"What services do you offer?"</strong> - Learn about our AI automation solutions.</li>
            <li><strong>"Tell me about your AI agents"</strong> - Discover our autonomous AI systems.</li>
            <li><strong>"How can AI help my business?"</strong> - Understand the benefits.</li>
            <li><strong>"What industries do you serve?"</strong> - See who we work with.</li>
            <li><strong>"How do I get started?"</strong> - Book a consultation.</li>
          </ul>
        </div>
      </div>
    `;
    if (showToast) UI.showToast('New chat created', 'success');
  }

  saveChat() {
    if (!this.currentChatId || this.currentMessages.length === 0) return;
    const title = this.currentMessages[0]?.content.substring(0, 50) || 'New Chat';
    const existingIndex = this.chats.findIndex(c => c.id === this.currentChatId);
    const chatData = { id: this.currentChatId, title, messages: this.currentMessages, timestamp: Date.now(), model: this.settings.model };
    if (existingIndex >= 0) this.chats[existingIndex] = chatData;
    else this.chats.unshift(chatData);
    if (this.chats.length > CONFIG.MAX_CHAT_HISTORY) this.chats = this.chats.slice(0, CONFIG.MAX_CHAT_HISTORY);
    Storage.set('chats', this.chats);
    this.loadChatHistory();
  }

  loadChatHistory() {
    const list = document.getElementById('historyList');
    if (!list) return;
    list.innerHTML = '';
    if (this.chats.length === 0) {
      list.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:2rem;">No chats yet</p>';
      return;
    }
    this.chats.forEach(chat => {
      const item = document.createElement('div');
      item.className = 'history-item';
      if (chat.id === this.currentChatId) item.classList.add('active');
      item.innerHTML = `
        <span class="history-item-title">${Utils.escapeHtml(chat.title)}</span>
        <div class="history-item-actions">
          <button class="icon-btn" onclick="app.deleteChat('${chat.id}')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" stroke-width="2"/>
            </svg>
          </button>
        </div>
      `;
      item.addEventListener('click', () => this.loadChat(chat.id));
      list.appendChild(item);
    });
  }

  loadChat(chatId) {
    const chat = this.chats.find(c => c.id === chatId);
    if (!chat) return;
    if (this.currentChatId && CONFIG.AUTO_SAVE) this.saveChat();
    this.currentChatId = chatId;
    this.currentMessages = [...chat.messages];
    const container = document.getElementById('messagesContainer');
    container.innerHTML = '';
    chat.messages.forEach(msg => this.addMessage(msg.role, msg.content));
    this.loadChatHistory();
    if (window.innerWidth <= 768) UI.toggleSidebar();
  }

  deleteChat(chatId) {
    if (!confirm('Delete this chat?')) return;
    this.chats = this.chats.filter(c => c.id !== chatId);
    Storage.set('chats', this.chats);
    if (this.currentChatId === chatId) this.newChat(false);
    this.loadChatHistory();
    UI.showToast('Chat deleted', 'success');
  }

  clearAll() {
    if (!confirm('Delete all chats? This cannot be undone.')) return;
    this.chats = [];
    Storage.set('chats', []);
    this.newChat(false);
    this.loadChatHistory();
    UI.hideModal('userModal');
    UI.showToast('All chats cleared', 'success');
  }

  showTypingIndicator() {
    const container = document.getElementById('messagesContainer');
    const indicator = document.createElement('div');
    indicator.className = 'message assistant typing';
    indicator.id = 'typingIndicator';
    indicator.innerHTML = `<div class="message-avatar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="url(#starGradient)"/></svg></div><div class="message-content">...</div>`;
    container.appendChild(indicator);
    this.scrollToBottom();
  }

  hideTypingIndicator() {
    document.getElementById('typingIndicator')?.remove();
  }

  saveSettings() {
    Storage.set('settings', this.settings);
  }
}

// ==================== INITIALIZE ====================
let app;
document.addEventListener('DOMContentLoaded', () => {
  app = new ChatApp();
  console.log('✅ ChatBot initialized with theme:', app.settings.theme);
});