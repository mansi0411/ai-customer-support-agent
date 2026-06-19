window.AdminModule = {
    elements: {},
    ws: null,

    init() {
        this.elements = {
            logsContainer: document.getElementById('logs-container'),
            clearBtn: document.getElementById('clear-logs'),
            profileList: document.getElementById('test-profiles-list'),
            statRequests: document.getElementById('stat-requests'),
            statApproved: document.getElementById('stat-approved'),
            statDenied: document.getElementById('stat-denied'),
            statEscalated: document.getElementById('stat-escalated')
        };

        this.bindEvents();
        this.connectWebSocket();
        this.fetchCRMData();
    },

    bindEvents() {
        this.elements.clearBtn.addEventListener('click', () => {
            this.elements.logsContainer.innerHTML = '';
        });
    },

    connectWebSocket() {
        this.ws = new WebSocket(CONFIG.WS_URL);
        
        this.ws.onopen = () => {
            this.addLog('system-log', 'WebSocket Connected to Agent Stream');
        };

        this.ws.onmessage = (event) => {
            try {
                const logData = JSON.parse(event.data);
                this.renderLogEntry(logData);
            } catch (e) {
                console.error("Failed to parse log:", e);
            }
        };

        this.ws.onclose = () => {
            this.addLog('system-log', 'WebSocket Disconnected. Reconnecting in 3s...');
            setTimeout(() => this.connectWebSocket(), 3000);
        };
    },

    renderLogEntry(logData) {
        // Remove initial waiting message if present
        const waitingMsg = this.elements.logsContainer.querySelector('.system-log');
        if (waitingMsg && waitingMsg.textContent.includes('Waiting')) {
            waitingMsg.remove();
        }

        let icon = 'fa-info-circle';
        let className = logData.type;
        let headerText = logData.type.toUpperCase();
        let detailText = '';

        if (logData.type === 'tool_call') {
            icon = 'fa-cogs';
            headerText = `Executing Tool: ${logData.details.tool}`;
            detailText = JSON.stringify(logData.details.args, null, 2);
        } else if (logData.type === 'tool_result') {
            icon = 'fa-check';
            headerText = 'Tool Output';
            detailText = logData.details.content;
            
            // Format JSON output nicely if possible
            try {
                if(detailText.startsWith('{') || detailText.startsWith('[')) {
                    detailText = JSON.stringify(JSON.parse(detailText), null, 2);
                }
            } catch(e){}
        } else if (logData.type === 'agent_message') {
            icon = 'fa-robot';
            headerText = 'Agent Decision / Response';
            detailText = logData.details.content;
        }

        const div = document.createElement('div');
        div.className = `log-entry ${className}`;
        
        div.innerHTML = `
            <div class="log-header-line">
                <i class="fas ${icon}"></i>
                <span>${headerText}</span>
            </div>
            ${detailText ? `<div class="log-details">${this.escapeHTML(detailText)}</div>` : ''}
        `;

        this.elements.logsContainer.appendChild(div);
        
        // Auto scroll
        this.elements.logsContainer.scrollTop = this.elements.logsContainer.scrollHeight;
    },

    addLog(className, text) {
        const div = document.createElement('div');
        div.className = `log-entry ${className}`;
        div.innerHTML = `<i class="fas fa-info-circle"></i> ${text}`;
        this.elements.logsContainer.appendChild(div);
    },

    async fetchCRMData() {
        try {
            const res = await fetch(`${CONFIG.API_URL}/customers`);
            const data = await res.json();
            this.renderProfiles(data.customers || []);
        } catch (error) {
            console.error("Failed to fetch CRM:", error);
            this.elements.profileList.innerHTML = '<li class="profile-item">Failed to load CRM data</li>';
        }
    },

    renderProfiles(customers) {
        this.elements.profileList.innerHTML = customers.map(c => `
            <li class="profile-item" onclick="AdminModule.copyEmail('${c.email}')" title="Click to copy email">
                <span>${c.name} <br><small style="color:var(--text-secondary)">${c.customer_id}</small></span>
                <span class="profile-email">${c.email}</span>
            </li>
        `).join('');
    },

    copyEmail(email) {
        navigator.clipboard.writeText(email);
        alert(`Copied ${email} to clipboard! Paste it in the chat to test.`);
    },

    updateStatsUI() {
        this.elements.statRequests.textContent = state.stats.requests;
        this.elements.statApproved.textContent = state.stats.approved;
        this.elements.statDenied.textContent = state.stats.denied;
        this.elements.statEscalated.textContent = state.stats.escalated;
    },

    escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }
};
