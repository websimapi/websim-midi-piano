import * as Tone from 'tonejs';
import { KeyboardConfig } from './keyboard-config.js';
import { PianoRenderer } from './piano-renderer.js';
import { AudioEngine } from './audio-engine.js';

export class Piano {
    constructor() {
        this.currentOctave = 4;
        this.isRightShiftDown = false;
        
        // Initialize components
        this.audioEngine = new AudioEngine();
        this.renderer = new PianoRenderer(
            this.currentOctave, 
            this.isRightShiftDown,
            {
                onNotePlay: (note) => this.playNote(note),
                onNoteStop: (note) => this.stopNote(note)
            }
        );
        
        this.initializePiano();
        this.setupKeyboardListeners();
    }

    setKeyboardMapping(keyboardMapping) {
        this.keyboardMapping = keyboardMapping;
        this.renderer.updateKeyboardMapping(keyboardMapping);
    }

    get activeKeys() {
        return this.audioEngine.getActiveKeys();
    }
    
    initializePiano() {
        this.renderer.renderAllKeyboards();

        // After rendering, notify the app if a listener is set up
        if (this.onPianoRendered) {
            this.onPianoRendered();
        }
    }
    
    setupKeyboardListeners() {
        document.addEventListener('keydown', (e) => {
            if (e.repeat) return;
            
            // Check if we're in remapping mode and let keyboard mapping handle it
            if (this.keyboardMapping && this.keyboardMapping.isRemapping) {
                return; // Let keyboard mapping handle the event
            }
            
            // Prevent default for keys we handle to avoid browser actions (like find on '/')
            const handledKeys = ['ControlLeft', 'ShiftLeft', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash', 'Tab', 'NumpadEnter', 'Numpad8'];
            if (handledKeys.includes(e.code)) {
                e.preventDefault();
            }

            // Handle Shift keys first
            if (e.code === 'NumpadEnter') {
                document.getElementById('numpad-enter-key')?.classList.add('active');
                if (!this.isRightShiftDown) {
                    this.isRightShiftDown = true;
                    this.renderer.updateRightShiftState(this.isRightShiftDown);
                    this.renderer.renderRightSubKeyboard();
                }
                return;
            }

            // Handle octave changes
            if (e.code === 'Tab') {
                this.changeOctave(-1);
                return;
            }
            if (e.code === 'Numpad8') { 
                this.changeOctave(1);
                return;
            }
            
            // Find the key element by its code and play its note
            const keyEl = document.querySelector(`.piano [data-code="${e.code}"]`);
            if (keyEl && keyEl.dataset.note) {
                 this.playNote(keyEl.dataset.note);
            }
        });
        
        document.addEventListener('keyup', (e) => {
            // Check if we're in remapping mode and let keyboard mapping handle it
            if (this.keyboardMapping && this.keyboardMapping.isRemapping) {
                return; // Let keyboard mapping handle the event
            }
            
            // Handle Shift keys
            if (e.code === 'NumpadEnter') {
                e.preventDefault();
                document.getElementById('numpad-enter-key')?.classList.remove('active');
                this.isRightShiftDown = false;
                this.renderer.updateRightShiftState(this.isRightShiftDown);
                this.renderer.renderRightSubKeyboard();
                return;
            }

            // Find the key element by its code and stop its note
            const keyEl = document.querySelector(`.piano [data-code="${e.code}"]`);
            if (keyEl && keyEl.dataset.note) {
                this.stopNote(keyEl.dataset.note);
            }
        });
    }
    
    changeOctave(direction) {
        const newOctave = this.currentOctave + direction;
        if (newOctave >= 1 && newOctave <= 7) {
            this.currentOctave = newOctave;
            this.renderer.updateOctave(this.currentOctave);
            this.initializePiano();
            document.getElementById('current-octave').textContent = this.currentOctave;
        }
    }
    
    async playNote(note) {
        if (!note) return;
        
        // Start audio context on first user interaction
        await this.audioEngine.initializeAudio();
        
        const wasPlayed = this.audioEngine.playNote(note);
        if (wasPlayed) {
            this.renderer.highlightKey(note, true);
        }
    }
    
    stopNote(note) {
        if (!note) return;
        
        const wasStopped = this.audioEngine.stopNote(note);
        if (wasStopped) {
            this.renderer.highlightKey(note, false);
        }
    }
    
    playNoteForTime(note, duration) {
        this.playNote(note);
        setTimeout(() => this.stopNote(note), duration * 1000);
    }
}