// ==================== CHATBOT WIDGET JAVASCRIPT ====================

class ChatbotWidget {
    constructor() {
        this.isOpen = false;
        this.messages = [];
        this.isTyping = false;
        this.apiUrl = '/api/chat';
        this.model = 'llama-3.3-70b-versatile';
        this.temperature = 0.7;
        this.stream = true;
        this.storageKey = 'elivionai_chat_history';

        this.init();
    }

    init() {
        this.createWidget();
        this.attachEventListeners();
        this.loadWelcomeMessage();
        this.loadChatHistory();
    }

    createWidget() {
        // Create widget button
        const button = document.createElement('button');
        button.className = 'chatbot-widget-button';
        button.id = 'chatbotWidgetButton';
        button.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
        `;

        // Create popup tooltip
        const popup = document.createElement('div');
        popup.className = 'chatbot-popup-tooltip';
        popup.id = 'chatbotPopupTooltip';
        popup.innerHTML = `
            <div class="chatbot-popup-content">
                <p>Hey! I'm here to help if you have any questions.</p>
                <button class="chatbot-popup-close" id="chatbotPopupClose">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
        `;

        // Create widget container
        const container = document.createElement('div');
        container.className = 'chatbot-widget-container';
        container.id = 'chatbotWidgetContainer';
        container.innerHTML = `
            <div class="chatbot-widget-header">
                <div class="chatbot-widget-title">
                    <div class="chatbot-widget-avatar">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect width="16" height="16" x="4" y="4" rx="2"></rect>
                            <rect width="6" height="6" x="9" y="9" rx="1"></rect>
                            <path d="M15 2v2"></path>
                            <path d="M15 20v2"></path>
                            <path d="M2 15h2"></path>
                            <path d="M2 9h2"></path>
                            <path d="M20 15h2"></path>
                            <path d="M20 9h2"></path>
                            <path d="M9 2v2"></path>
                            <path d="M9 20v2"></path>
                        </svg>
                    </div>
                    <div class="chatbot-widget-info">
                        <h3>ElivionAI AI</h3>
                        <p>Online • Ready to help</p>
                    </div>
                </div>
                <div class="chatbot-widget-header-actions">
                    <button class="chatbot-header-action" id="chatbotClearChat" title="Clear Chat">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 6h18"></path>
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                        </svg>
                    </button>
                    <button class="chatbot-widget-close" id="chatbotWidgetClose">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
            </div>
            <div class="chatbot-widget-messages" id="chatbotWidgetMessages">
                <!-- Messages will be inserted here -->
            </div>
            <div class="chatbot-widget-input">
                <div class="chatbot-input-wrapper">
                    <textarea 
                        id="chatbotWidgetInput" 
                        placeholder="Ask me anything about our services..."
                        rows="1"
                    ></textarea>
                    <button class="chatbot-send-button" id="chatbotWidgetSend">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="22" y1="2" x2="11" y2="13"></line>
                            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                        </svg>
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(button);
        document.body.appendChild(popup);
        document.body.appendChild(container);

        // Show popup after 10 seconds
        this.showPopupAfterDelay();
    }

    attachEventListeners() {
        const button = document.getElementById('chatbotWidgetButton');
        const closeBtn = document.getElementById('chatbotWidgetClose');
        const sendBtn = document.getElementById('chatbotWidgetSend');
        const input = document.getElementById('chatbotWidgetInput');
        const popupCloseBtn = document.getElementById('chatbotPopupClose');
        const clearBtn = document.getElementById('chatbotClearChat');

        button.addEventListener('click', () => {
            this.toggleWidget();
            this.hidePopup(); // Hide popup when chatbot is opened
        });
        closeBtn.addEventListener('click', () => this.closeWidget());
        sendBtn.addEventListener('click', () => this.sendMessage());
        clearBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to clear your chat history?')) {
                this.clearChatHistory();
            }
        });

        // Close popup when X is clicked
        popupCloseBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.hidePopup();
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // Auto-resize textarea
        input.addEventListener('input', () => {
            input.style.height = 'auto';
            input.style.height = Math.min(input.scrollHeight, 120) + 'px';
        });
    }

    toggleWidget() {
        this.isOpen = !this.isOpen;
        const container = document.getElementById('chatbotWidgetContainer');
        const button = document.getElementById('chatbotWidgetButton');

        if (this.isOpen) {
            container.classList.add('active');
            button.classList.add('active');
            document.getElementById('chatbotWidgetInput').focus();
        } else {
            container.classList.remove('active');
            button.classList.remove('active');
        }
    }

    closeWidget() {
        this.isOpen = false;
        document.getElementById('chatbotWidgetContainer').classList.remove('active');
        document.getElementById('chatbotWidgetButton').classList.remove('active');
    }

    loadWelcomeMessage() {
        const messagesContainer = document.getElementById('chatbotWidgetMessages');
        messagesContainer.innerHTML = `
            <div class="chatbot-welcome-screen">
                <div class="chatbot-welcome-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect width="16" height="16" x="4" y="4" rx="2"></rect>
                        <rect width="6" height="6" x="9" y="9" rx="1"></rect>
                        <path d="M15 2v2"></path>
                        <path d="M15 20v2"></path>
                        <path d="M2 15h2"></path>
                        <path d="M2 9h2"></path>
                        <path d="M20 15h2"></path>
                        <path d="M20 9h2"></path>
                        <path d="M9 2v2"></path>
                        <path d="M9 20v2"></path>
                    </svg>
                </div>
                <h4>Welcome to ElivionAI AI</h4>
                <p>I'm here to help you learn about our AI automation solutions. How can I assist you today?</p>
                <div class="chatbot-quick-actions">
                    <button class="chatbot-quick-action" onclick="chatbotWidget.quickAction('Tell me about your services')">
                        💼 Tell me about your services
                    </button>
                    <button class="chatbot-quick-action" onclick="chatbotWidget.quickAction('How can AI help my business?')">
                        🤖 How can AI help my business?
                    </button>
                    <button class="chatbot-quick-action" onclick="chatbotWidget.quickAction('What industries do you serve?')">
                        🏢 What industries do you serve?
                    </button>
                    <button class="chatbot-quick-action" onclick="chatbotWidget.quickAction('How do I get started?')">
                        🚀 How do I get started?
                    </button>
                </div>
            </div>
        `;
    }

    quickAction(message) {
        const input = document.getElementById('chatbotWidgetInput');
        input.value = message;
        this.sendMessage();
    }

    async sendMessage() {
        const input = document.getElementById('chatbotWidgetInput');
        const message = input.value.trim();

        if (!message || this.isTyping) return;

        // Add user message
        this.addMessage('user', message);
        input.value = '';
        input.style.height = 'auto';

        // Add message to history
        this.messages.push({ role: 'user', content: message });
        this.saveChatHistory();

        // Show typing indicator
        this.showTypingIndicator();

        try {
            if (this.stream) {
                await this.sendStreamingRequest();
            } else {
                await this.sendNonStreamingRequest();
            }
        } catch (error) {
            console.error('Error sending message:', error);
            this.hideTypingIndicator();
            this.addMessage('assistant', 'Sorry, I encountered an error. Please try again.');
        }
    }

    async sendStreamingRequest() {
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    messages: this.messages,
                    model: this.model,
                    temperature: this.temperature,
                    stream: true,
                }),
            });

            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            this.hideTypingIndicator();

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let assistantMessage = '';
            let messageElement = null;

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);

                        if (data === '[DONE]') {
                            this.messages.push({ role: 'assistant', content: assistantMessage });
                            this.saveChatHistory();
                            break;
                        }

                        try {
                            const parsed = JSON.parse(data);
                            const content = parsed.choices[0]?.delta?.content || '';

                            if (content) {
                                assistantMessage += content;

                                if (!messageElement) {
                                    messageElement = this.addMessage('assistant', assistantMessage);
                                } else {
                                    this.updateMessage(messageElement, assistantMessage);
                                }
                            }
                        } catch (e) {
                            // Skip invalid JSON
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Streaming error:', error);
            throw error;
        }
    }

    async sendNonStreamingRequest() {
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    messages: this.messages,
                    model: this.model,
                    temperature: this.temperature,
                    stream: false,
                }),
            });

            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            const data = await response.json();
            const assistantMessage = data.message;

            this.hideTypingIndicator();
            this.addMessage('assistant', assistantMessage);
            this.messages.push({ role: 'assistant', content: assistantMessage });
            this.saveChatHistory();
        } catch (error) {
            console.error('Non-streaming error:', error);
            throw error;
        }
    }

    addMessage(role, content) {
        const messagesContainer = document.getElementById('chatbotWidgetMessages');

        const messageDiv = document.createElement('div');
        messageDiv.className = `chatbot-message ${role}`;

        const avatar = document.createElement('div');
        avatar.className = 'chatbot-message-avatar';
        avatar.textContent = role === 'user' ? '👤' : '🤖';

        const contentDiv = document.createElement('div');
        contentDiv.className = 'chatbot-message-content';

        // Process content to replace [BOOK_BUTTON] with actual button
        this.renderMessageContent(contentDiv, content);

        messageDiv.appendChild(avatar);
        messageDiv.appendChild(contentDiv);
        messagesContainer.appendChild(messageDiv);

        this.scrollToBottom();

        return contentDiv;
    }

    updateMessage(element, content) {
        // Clear existing content
        element.innerHTML = '';

        // Process content to replace [BOOK_BUTTON] with actual button
        this.renderMessageContent(element, content);

        this.scrollToBottom();
    }

    renderMessageContent(element, content) {
        // Check if content contains [BOOK_BUTTON] marker
        if (content.includes('[BOOK_BUTTON]')) {
            // Split content by the marker
            const parts = content.split('[BOOK_BUTTON]');

            // Add text before button
            if (parts[0].trim()) {
                const textNode = document.createTextNode(parts[0].trim());
                element.appendChild(textNode);
            }

            // Create and add the booking button
            const buttonContainer = document.createElement('div');
            buttonContainer.className = 'chatbot-booking-button-container';

            const bookButton = document.createElement('a');
            bookButton.href = 'https://calendar.app.google/w78NSowLmPqAy3rV6';
            bookButton.target = '_blank';
            bookButton.rel = 'noopener noreferrer';
            bookButton.className = 'chatbot-booking-button';
            bookButton.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                <span>Book Now!</span>
            `;

            buttonContainer.appendChild(bookButton);
            element.appendChild(buttonContainer);

            // Add text after button (if any)
            if (parts[1] && parts[1].trim()) {
                const textNode = document.createTextNode(parts[1].trim());
                element.appendChild(textNode);
            }
        } else {
            // No button marker, just add text
            element.textContent = content;
        }
    }

    showTypingIndicator() {
        this.isTyping = true;
        const messagesContainer = document.getElementById('chatbotWidgetMessages');

        const typingDiv = document.createElement('div');
        typingDiv.className = 'chatbot-message assistant';
        typingDiv.id = 'chatbotTypingIndicator';

        const avatar = document.createElement('div');
        avatar.className = 'chatbot-message-avatar';
        avatar.textContent = '🤖';

        const indicator = document.createElement('div');
        indicator.className = 'chatbot-typing-indicator';
        indicator.innerHTML = `
            <div class="chatbot-typing-dot"></div>
            <div class="chatbot-typing-dot"></div>
            <div class="chatbot-typing-dot"></div>
        `;

        typingDiv.appendChild(avatar);
        typingDiv.appendChild(indicator);
        messagesContainer.appendChild(typingDiv);

        this.scrollToBottom();
    }

    hideTypingIndicator() {
        this.isTyping = false;
        const indicator = document.getElementById('chatbotTypingIndicator');
        if (indicator) {
            indicator.remove();
        }
    }

    scrollToBottom() {
        const messagesContainer = document.getElementById('chatbotWidgetMessages');
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    showPopupAfterDelay() {
        // Show popup after 10 seconds
        setTimeout(() => {
            const popup = document.getElementById('chatbotPopupTooltip');
            if (popup && !this.isOpen) {
                popup.classList.add('active');
            }
        }, 10000); // 10 seconds delay
    }

    hidePopup() {
        const popup = document.getElementById('chatbotPopupTooltip');
        if (popup) {
            popup.classList.remove('active');
        }
    }

    saveChatHistory() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.messages));
    }

    loadChatHistory() {
        const history = localStorage.getItem(this.storageKey);
        if (history) {
            try {
                this.messages = JSON.parse(history);
                this.messages.forEach(msg => {
                    this.addMessage(msg.role, msg.content);
                });
            } catch (e) {
                console.error('Error loading chat history:', e);
                this.messages = [];
            }
        }
    }

    clearChatHistory() {
        this.messages = [];
        localStorage.removeItem(this.storageKey);
        const messagesContainer = document.getElementById('chatbotWidgetMessages');
        // Re-load welcome message but clear others
        this.loadWelcomeMessage();
    }
}

// Initialize chatbot widget when DOM is ready
let chatbotWidget;
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        chatbotWidget = new ChatbotWidget();
    });
} else {
    chatbotWidget = new ChatbotWidget();
}
