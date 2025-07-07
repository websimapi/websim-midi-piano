import * as Tone from 'tonejs';
import { PIANO_CONFIG } from './piano-config.js';
import { PianoRenderer } from './piano-renderer.js';
import { PianoKeyboardHandler } from './piano-keyboard-handler.js';

export class Piano {
    constructor() {
        this.currentOctave = 4;
        this.activeKeys = new Set();
        this.isRightShiftDown = false;
        this.onPianoRendered = null; // Callback for when piano is rendered
        this.onSynthLoading = null; // Callback for synth loading state change
        this._isSynthReady = false;
        this._synthReadyPromise = null;

        // Sound modifiers
        this.synth = null;
        this.reverb = new Tone.Reverb({
            decay: 1.5,
            preDelay: 0.01,
            wet: 0, // Inactive by default
        }).toDestination();
        this.delay = new Tone.FeedbackDelay('8n', 0.5);
        this.delay.wet.value = 0; // Inactive by default
        this.chorus = new Tone.Chorus(4, 2.5, 0.5);
        this.chorus.wet.value = 0;
        this.phaser = new Tone.Phaser({
            frequency: 0.5,
            octaves: 3,
            baseFrequency: 350
        });
        this.phaser.wet.value = 0;

        this.updateSynth('Piano'); // Initialize default synth

        // Initialize components
        this.renderer = new PianoRenderer(this);
        this.keyboardHandler = new PianoKeyboardHandler(this);
        
        this.initializePiano();
        this.setupSoundModifierListeners();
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
    
    async playNote(note) {
        // Ensure the synth is ready before playing, especially on first user interaction.
        await this.ensureSynthReady();

        // If the note is already active, we need to re-trigger it for fast repetitions.
        // This is common in MIDI files (e.g., fast trills or drum rolls on a single key).
        // First, stop the note without affecting its visual 'active' state.
        if (this.activeKeys.has(note)) {
            this.synth.triggerRelease(note);
            this.activeKeys.delete(note);
        }

        // Now, play the note again.
        if (Tone.context.state !== 'running') {
            Tone.context.resume();
        }
        this.activeKeys.add(note);
        this.synth.triggerAttack(note);
        this.highlightKey(note, true);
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

    setupSoundModifierListeners() {
        const synthTypeSelect = document.getElementById('synth-type');
        const reverbToggle = document.getElementById('reverb-toggle');
        const delayToggle = document.getElementById('delay-toggle');
        const chorusToggle = document.getElementById('chorus-toggle');
        const phaserToggle = document.getElementById('phaser-toggle');

        synthTypeSelect.addEventListener('change', (e) => {
            this.updateSynth(e.target.value);
        });

        reverbToggle.addEventListener('change', (e) => {
            this.reverb.wet.value = e.target.checked ? 0.7 : 0;
        });

        delayToggle.addEventListener('change', (e) => {
            this.delay.wet.value = e.target.checked ? 0.5 : 0;
        });

        chorusToggle.addEventListener('change', (e) => {
            this.chorus.wet.value = e.target.checked ? 0.8 : 0;
        });

        phaserToggle.addEventListener('change', (e) => {
            this.phaser.wet.value = e.target.checked ? 0.6 : 0;
        });
    }

    updateSynth(synthType) {
        this._isSynthReady = false;
        if (this.onSynthLoading) this.onSynthLoading(true);

        if (this.synth) {
            this.synth.disconnect();
            this.synth.dispose();
        }
        
        const connectAndFinalize = () => {
            this.synth.chain(this.chorus, this.phaser, this.delay, this.reverb);
            this._isSynthReady = true;
            if (this.onSynthLoading) this.onSynthLoading(false);
            if (this._resolveSynthReady) {
                this._resolveSynthReady();
                this._synthReadyPromise = null;
            }
        };

        this._synthReadyPromise = new Promise(resolve => {
            this._resolveSynthReady = resolve;
        });

        let synthOptions = {
            oscillator: { type: 'triangle' },
            envelope: {
                attack: 0.005,
                decay: 0.1,
                sustain: 0.3,
                release: 1,
            },
        };

        switch (synthType) {
            case 'Piano':
                this.synth = new Tone.Sampler({
                    urls: {
                        A0: "A0.mp3", C1: "C1.mp3", "D#1": "Ds1.mp3", "F#1": "Fs1.mp3", A1: "A1.mp3", C2: "C2.mp3", "D#2": "Ds2.mp3", "F#2": "Fs2.mp3", A2: "A2.mp3", C3: "C3.mp3", "D#3": "Ds3.mp3", "F#3": "Fs3.mp3", A3: "A3.mp3", C4: "C4.mp3", "D#4": "Ds4.mp3", "F#4": "Fs4.mp3", A4: "A4.mp3", C5: "C5.mp3", "D#5": "Ds5.mp3", "F#5": "Fs5.mp3", A5: "A5.mp3", C6: "C6.mp3", "D#6": "Ds6.mp3", "F#6": "Fs6.mp3", A6: "A6.mp3", C7: "C7.mp3", "D#7": "Ds7.mp3", "F#7": "Fs7.mp3", A7: "A7.mp3", C8: "C8.mp3"
                    },
                    release: 1,
                    baseUrl: "https://tonejs.github.io/audio/salamander/",
                    onload: connectAndFinalize
                });
                break;
            case 'AMSynth':
                this.synth = new Tone.PolySynth(Tone.AMSynth, synthOptions);
                connectAndFinalize();
                break;
            case 'FMSynth':
                this.synth = new Tone.PolySynth(Tone.FMSynth, synthOptions);
                connectAndFinalize();
                break;
            case 'DuoSynth':
                this.synth = new Tone.PolySynth(Tone.DuoSynth);
                connectAndFinalize();
                break;
            case 'MetalSynth':
                this.synth = new Tone.PolySynth(Tone.MetalSynth, {
                    frequency: 50,
                    envelope: { attack: 0.001, decay: 1.4, release: 0.2 },
                    harmonicity: 5.1,
                    modulationIndex: 32,
                    resonance: 4000,
                    octaves: 1.5,
                });
                connectAndFinalize();
                break;
            case 'Synth':
            default:
                this.synth = new Tone.PolySynth(Tone.Synth, synthOptions);
                connectAndFinalize();
                break;
        }
    }

    async ensureSynthReady() {
        if (this._isSynthReady) {
            return Promise.resolve();
        }
        if (this._synthReadyPromise) {
            return this._synthReadyPromise;
        }
        // This case should ideally not be hit if updateSynth is managed correctly
        return Promise.resolve();
    }
}