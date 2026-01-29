// ==================== CONFIGURATION ====================
const CONFIG = {
  DEFAULT_MODEL: 'llama-3.3-70b-versatile',
  MAX_CHAT_HISTORY: 50,
  AUTO_SAVE: true,
};

// ==================== COMPANY DATA ====================
const COMPANY_DATA = {
  name: "AI Global Networks (AGN)",
  hq: "Johannesburg, Gauteng, South Africa",
  founded: "2024",
  status: "Privately held",
  industries: [
    "Corporate and enterprise businesses",
    "Education and training institutions",
    "Public and private sector organisations",
    "Technology startups",
    "SMEs and growing businesses"
  ],
  mission: "To bridge the artificial intelligence accessibility gap by combining innovative AI solutions with human-centred education and ethical AI practices.",
  vision: "An Africa where artificial intelligence enhances human potential, creates economic opportunity, and is adopted responsibly across industries.",
  ethicalAI: "Deploying AI systems that are transparent, responsible, fair, secure, and designed to augment human capability rather than replace it.",
  educationFocus: "Sustainable AI adoption requires understanding and working with AI. Education ensures skills development, workforce readiness, and long-term impact.",
  founder: "Blaine D. Cook",
  ceo: "Blaine D. Cook",
  team: "Multidisciplinary team including AI practitioners, educators, strategists, technologists, and community builders.",
  services: [
    "AI strategy and advisory services",
    "Custom AI solution design and implementation",
    "AI automation and process optimisation",
    "AI governance and ethical AI frameworks",
    "AI education and skills training"
  ],
  training: {
    offerings: [
      "Corporate AI training and workshops",
      "Executive AI literacy programs",
      "Accredited AI courses",
      "Practical, hands-on AI skills development"
    ],
    audience: [
      "Students and graduates",
      "Working professionals",
      "Corporate teams",
      "Individuals seeking career transitions into AI"
    ]
  },
  faq: {
    jobReplacement: "No. AGN focuses on AI that augments and supports human work rather than replacing people.",
    geography: "AGN is Africa-focused but maintains a global outlook on AI innovation and best practices.",
    type: "AGN is both a software company and an education company. It delivers AI solutions while prioritising education and skills development."
  },
  contact: "You can contact AGN via the website contact form, LinkedIn, or official communication channels. We are also active on LinkedIn and Instagram."
};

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
      const lowercaseQuery = content.toLowerCase();

      setTimeout(() => {
        this.hideTypingIndicator();
        let response = "";

        // Intent detection using COMPANY_DATA
        if (["hi", "hello", "hey", "greetings"].some(key => lowercaseQuery === key || lowercaseQuery.startsWith(key + " "))) {
          response = `Hello! Welcome to the **AI Global Networks** Intelligence Hub. How can I assist you with information about our company, solutions, or training programs today?`;
        } else if (lowercaseQuery.includes("who are you") || lowercaseQuery.includes("what is agn") || lowercaseQuery.includes("what is ai global networks")) {
          response = `**AI Global Networks (AGN)** is a South African-based AI company focused on ethical AI adoption, innovative solutions, and human-centred education. We help businesses and individuals navigate the AI era responsibly.`;
        } else if (lowercaseQuery.includes("mission")) {
          response = `Our mission is to bridge the artificial intelligence accessibility gap by combining innovative AI solutions with human-centred education and ethical AI practices.`;
        } else if (lowercaseQuery.includes("vision")) {
          response = `We envision an Africa where artificial intelligence enhances human potential, creates economic opportunity, and is adopted responsibly across industries.`;
        } else if (lowercaseQuery.includes("ceo") || lowercaseQuery.includes("founder") || lowercaseQuery.includes("blaine")) {
          response = `**Blaine D. Cook** is the Founder and CEO of AI Global Networks. He leads our multidisciplinary team in driving AI innovation and education across the continent.`;
        } else if (lowercaseQuery.includes("ethical") || lowercaseQuery.includes("responsible")) {
          response = `Ethical AI at AGN means deploying systems that are transparent, responsible, fair, and secure. We focus on augmenting human capability rather than replacing it.`;
        } else if (lowercaseQuery.includes("service") || lowercaseQuery.includes("solution") || lowercaseQuery.includes("offer") || lowercaseQuery.includes("what do you do")) {
          response = `AGN offers a comprehensive range of services:\n\n` +
            COMPANY_DATA.services.map(s => `- ${s}`).join("\n") +
            `\n\nWe design and implement tailored AI solutions aligned with your organization's unique goals.`;
        } else if (lowercaseQuery.includes("train") || lowercaseQuery.includes("education") || lowercaseQuery.includes("course") || lowercaseQuery.includes("workshop")) {
          response = `We provide various AI education programs including:\n\n` +
            COMPANY_DATA.training.offerings.map(o => `- ${o}`).join("\n") +
            `\n\nOur programs are open to students, professionals, and corporate teams looking to upskill in AI.`;
        } else if (lowercaseQuery.includes("location") || lowercaseQuery.includes("where are you") || lowercaseQuery.includes("based")) {
          response = `AI Global Networks is headquartered in **Johannesburg, Gauteng, South Africa**.`;
        } else if (lowercaseQuery.includes("industry") || lowercaseQuery.includes("sector")) {
          response = `We serve a wide range of sectors, including corporate enterprises, educational institutions, the public sector, technology startups, and SMEs.`;
        } else if (lowercaseQuery.includes("job") || lowercaseQuery.includes("replace") || lowercaseQuery.includes("workforce")) {
          response = `At AGN, we believe AI should **augment and support human work** rather than replace people. Our focus on education ensures that teams are prepared to work alongside AI effectively.`;
        } else if (lowercaseQuery.includes("contact") || lowercaseQuery.includes("reach out") || lowercaseQuery.includes("touch")) {
          response = COMPANY_DATA.contact;
        } else if (lowercaseQuery.includes("software") || lowercaseQuery.includes("both")) {
          response = `AGN is both a software company and an education company. It delivers cutting-edge AI solutions while prioritising the skills development necessary for long-term impact.`;
        } else {
          // Strictly focus on AGN
          response = `I'm here to provide information specifically about **AI Global Networks**. I'm sorry I can't assist with that particular query, but I'd be happy to tell you more about our AI solutions, training programs, or our mission for ethical AI in Africa!`;
        }

        this.addMessage('assistant', response);
        this.currentMessages.push({ role: 'assistant', content: response });
        this.saveChat();
      }, 1500);

    } catch (error) {
      console.error(error);
      this.hideTypingIndicator();
      UI.showToast('Failed to generate response', 'error');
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
        <h1>Welcome to AI Global Networks</h1>
        <p class="welcome-subtitle">Ask me anything about our mission, AI solutions, or training programs.</p>
        
        <div class="user-guide">
          <h3>Conversation Guide</h3>
          <ul>
            <li><strong>"What do you do?"</strong> - Learn about our AI services.</li>
            <li><strong>"Tell me about your mission"</strong> - Discover our core purpose.</li>
            <li><strong>"Who is the CEO?"</strong> - Meet our leadership.</li>
            <li><strong>"Do you provide training?"</strong> - Check our education programs.</li>
            <li><strong>"What is ethical AI?"</strong> - Understand our responsibility focus.</li>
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