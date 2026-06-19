// Global Configuration
const CONFIG = {
    API_URL: 'http://localhost:8000',
    WS_URL: 'ws://localhost:8000/ws/logs',
    SESSION_ID: 'session_' + Math.random().toString(36).substring(7)
};

// Global State
const state = {
    isVoiceEnabled: true,
    isRecording: false,
    stats: {
        requests: 0,
        approved: 0,
        denied: 0,
        escalated: 0
    }
};

// Main Initialization
document.addEventListener('DOMContentLoaded', () => {
    console.log("App initialized. Session:", CONFIG.SESSION_ID);
    
    // Initialize modules
    if (window.ChatModule) window.ChatModule.init();
    if (window.AdminModule) window.AdminModule.init();
    if (window.VoiceModule) window.VoiceModule.init();
});
