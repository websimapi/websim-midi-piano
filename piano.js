import * as Tone from 'tonejs';
import { PIANO_CONFIG } from './piano-config.js';
import { PianoRenderer } from './piano-renderer.js';
import { PianoKeyboardHandler } from './piano-keyboard-handler.js';

export class Piano {
    constructor() {
        this.currentOctave = 4;
        this.synth = new Tone.PolySynth(Tone.Synth).toDestination();
        this.activeKeys = new Set();
        this.isRightShiftDown = false;
        this.onPianoRendered = null; // Callback for when piano is rendered

        // Initialize components
        this.renderer = new PianoRenderer(this);
        this.keyboardHandler = new PianoKeyboardHandler(this);
        
        this.initializePiano();
    }

    initializePiano() {
        this.renderer.initializeMainPiano();
        this.renderer.initializeLeftSubKeyboard();
        this.renderer.initializeRightSubKeyboard();

        // After rendering, notify the app if a listener is set up
        if (this.onPianoRendered) {
            this.onPianoRendered();
        }
    }
    
    changeOctave(direction) {
        const newOctave = this.currentOctave + direction;
        if (newOctave >= 1 && newOctave <= 7) {
            this.currentOctave = newOctave;
            this.initializePiano();
            document.getElementById('current-octave').textContent = this.currentOctave;
        }
    }
    
    playNote(note) {
        if (!this.activeKeys.has(note)) {
            // Start audio context on first user interaction
            if (Tone.context.state !== 'running') {
                Tone.context.resume();
            }
            this.activeKeys.add(note);
            this.synth.triggerAttack(note);
            this.highlightKey(note, true);
        }
    }
    
    stopNote(note) {
        if (this.activeKeys.has(note)) {
            this.activeKeys.delete(note);
            this.synth.triggerRelease(note);
            this.highlightKey(note, false);
        }
    }
    
    highlightKey(note, active) {
        const keyElement = document.querySelector(`[data-note="${note}"]`);
        if (keyElement) {
            if (active) {
                keyElement.classList.add('active');
            } else {
                // Clear any existing fill animation styles before removing 'active'
                keyElement.style.backgroundImage = ''; 
                keyElement.style.backgroundSize = ''; 
                keyElement.style.transition = '';
                keyElement.classList.remove('active');
            }
        }
    }
    
    playNoteForTime(note, duration) {
        this.playNote(note);
        setTimeout(() => this.stopNote(note), duration * 1000);
    }
}