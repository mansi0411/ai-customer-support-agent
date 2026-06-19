window.ChatModule = {
    elements: {},

    init() {
        this.elements = {
            messagesContainer: document.getElementById('chat-messages'),
            input: document.getElementById('chat-input'),
            sendBtn: document.getElementById('send-btn'),
            typingIndicator: document.getElementById('typing-indicator')
        };

        this.bindEvents();
    },

    bindEvents() {
        this.elements.sendBtn.addEventListener('click', () => this.handleSend());
        this.elements.input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleSend();
        });
    },

    async handleSend() {
        const text = this.elements.input.value.trim();
        if (!text) return;

        // 1. Add user message to UI
        this.addMessage(text, 'user-message');
        this.elements.input.value = '';
        
        // 2. Show typing indicator
        this.showTyping();

        try {
            // 3. Send to API
            const response = await fetch(`${CONFIG.API_URL}/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: text,
                    session_id: CONFIG.SESSION_ID
                })
            });

            const data = await response.json();
            
            // 4. Hide typing, show response
            this.hideTyping();
            this.addMessage(data.response, 'ai-message');
            
            // 5. Update stats based on logs (simple heuristic)
            if (window.AdminModule) {
                state.stats.requests++;
                const logsStr = JSON.stringify(data.reasoning_logs || []);
                if (logsStr.includes('approved')) state.stats.approved++;
                if (logsStr.includes('denied')) state.stats.denied++;
                if (logsStr.includes('escalated')) state.stats.escalated++;
                window.AdminModule.updateStatsUI();
            }

            // 6. Speak response if voice is enabled
            if (state.isVoiceEnabled && window.VoiceModule) {
                window.VoiceModule.speak(data.response);
            }

        } catch (error) {
            console.error("Chat API Error:", error);
            this.hideTyping();
            this.addMessage("Sorry, I'm having trouble connecting to the server.", 'ai-message');
        }
    },

    addMessage(text, className) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${className}`;
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'msg-content';
        contentDiv.textContent = text;
        
        msgDiv.appendChild(contentDiv);
        
        // Insert before typing indicator
        this.elements.messagesContainer.insertBefore(msgDiv, this.elements.typingIndicator);
        this.scrollToBottom();
    },

    showTyping() {
        this.elements.typingIndicator.classList.remove('hidden');
        this.scrollToBottom();
    },

    hideTyping() {
        this.elements.typingIndicator.classList.add('hidden');
    },

    scrollToBottom() {
        this.elements.messagesContainer.scrollTop = this.elements.messagesContainer.scrollHeight;
    }
};
