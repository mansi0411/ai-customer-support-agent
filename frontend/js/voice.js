window.VoiceModule = {
    elements: {},
    recognition: null,
    synth: window.speechSynthesis,
    isRecording: false,

    init() {
        this.elements = {
            micBtn: document.getElementById('mic-btn'),
            toggleVoiceBtn: document.getElementById('toggle-voice'),
            input: document.getElementById('chat-input'),
            statusText: document.getElementById('mic-status')
        };

        this.setupSpeechRecognition();
        this.bindEvents();
    },

    setupSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            console.warn("Speech Recognition not supported in this browser.");
            this.elements.micBtn.style.display = 'none';
            return;
        }

        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';

        this.recognition.onstart = () => {
            this.isRecording = true;
            this.elements.micBtn.classList.add('recording');
            this.elements.statusText.textContent = 'Listening...';
        };

        this.recognition.onresult = (event) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                transcript += event.results[i][0].transcript;
            }
            this.elements.input.value = transcript;
        };

        this.recognition.onerror = (event) => {
            console.error("Speech Recognition Error:", event.error);
            this.stopRecording();
            this.elements.statusText.textContent = `Error: ${event.error}`;
            setTimeout(() => this.elements.statusText.textContent = '', 3000);
        };

        this.recognition.onend = () => {
            this.stopRecording();
            if (this.elements.input.value.trim() && window.ChatModule) {
                window.ChatModule.handleSend();
            }
        };
    },

    bindEvents() {
        // Toggle TTS on/off
        this.elements.toggleVoiceBtn.addEventListener('click', () => {
            state.isVoiceEnabled = !state.isVoiceEnabled;
            const icon = this.elements.toggleVoiceBtn.querySelector('i');
            if (state.isVoiceEnabled) {
                icon.className = 'fas fa-volume-up';
                this.elements.toggleVoiceBtn.classList.remove('muted');
            } else {
                icon.className = 'fas fa-volume-mute';
                this.elements.toggleVoiceBtn.classList.add('muted');
                this.synth.cancel(); // Stop current speech
            }
        });

        // Microphone Button
        if (this.elements.micBtn) {
            this.elements.micBtn.addEventListener('mousedown', () => this.startRecording());
            this.elements.micBtn.addEventListener('mouseup', () => this.stopRecording());
            this.elements.micBtn.addEventListener('mouseleave', () => this.stopRecording());
            
            // Touch support for mobile
            this.elements.micBtn.addEventListener('touchstart', (e) => { e.preventDefault(); this.startRecording(); });
            this.elements.micBtn.addEventListener('touchend', (e) => { e.preventDefault(); this.stopRecording(); });
        }
    },

    startRecording() {
        if (!this.recognition || this.isRecording) return;
        try {
            this.elements.input.value = '';
            this.recognition.start();
        } catch (e) {
            console.error(e);
        }
    },

    stopRecording() {
        if (!this.recognition || !this.isRecording) return;
        this.isRecording = false;
        this.elements.micBtn.classList.remove('recording');
        this.elements.statusText.textContent = '';
        try {
            this.recognition.stop();
        } catch (e) {
            console.error(e);
        }
    },

    speak(text) {
        if (!state.isVoiceEnabled || !this.synth) return;
        
        // Stop any ongoing speech
        this.synth.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        
        // Try to find a good English voice
        const voices = this.synth.getVoices();
        const preferredVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Samantha') || (v.lang === 'en-US' && v.localService));
        if (preferredVoice) {
            utterance.voice = preferredVoice;
        }

        utterance.rate = 1.05; // Slightly faster for natural feel
        utterance.pitch = 1.0;

        this.synth.speak(utterance);
    }
};

// Ensure voices are loaded
if (speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = () => {
        // Voices loaded
    };
}
