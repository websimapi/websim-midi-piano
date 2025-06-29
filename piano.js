import * as Tone from 'tonejs';
import { PianoUI } from 'app/piano-ui';
import { mainPianoLayout, leftSubKeyboardLayout, rightSubKeyboardLayout } from 'app/config';

export class Piano {
    constructor() {
        this.currentOctave = 4;
        this.synth = new Tone.PolySynth(Tone.Synth).toDestination();
        this.activeKeys = new Set();
        this.isRightShiftDown = false;

        this.pianoUI = new PianoUI(
            this.playNote.bind(this),
            this.stopNote.bind(this)
        );

        this.initializePiano();
        this.setupKeyboardListeners();
    }

    initializePiano() {
        this.pianoUI.render('piano', mainPianoLayout, this.currentOctave);
        this.pianoUI.render('left-sub-keyboard', leftSubKeyboardLayout, this.currentOctave - 2);
        this.pianoUI.render('right-sub-keyboard', rightSubKeyboardLayout, this.currentOctave + 2, this.isRightShiftDown);
        
        // After rendering, notify the app if a listener is set up
        if (this.onPianoRendered) {
            this.onPianoRendered();
        }
    }

    setupKeyboardListeners() {
        document.addEventListener('keydown', (e) => {
            if (e.repeat) return;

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
                    this.pianoUI.render('right-sub-keyboard', rightSubKeyboardLayout, this.currentOctave + 2, this.isRightShiftDown);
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
            // Handle Shift keys
            if (e.code === 'NumpadEnter') {
                e.preventDefault();
                document.getElementById('numpad-enter-key')?.classList.remove('active');
                if (this.isRightShiftDown) {
                    this.isRightShiftDown = false;
                    this.pianoUI.render('right-sub-keyboard', rightSubKeyboardLayout, this.currentOctave + 2, this.isRightShiftDown);
                }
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
            
            // Re-render all keyboards with new octave
            this.initializePiano();
            
            document.getElementById('current-octave').textContent = this.currentOctave;
        }
    }

    playNote(note) {
        if (!note || this.activeKeys.has(note)) return;

        if (Tone.context.state !== 'running') {
            Tone.context.resume();
        }
        this.activeKeys.add(note);
        this.synth.triggerAttack(note);
        this.highlightKey(note, true);
    }

    stopNote(note) {
        if (!note || !this.activeKeys.has(note)) return;

        this.activeKeys.delete(note);
        this.synth.triggerRelease(note);
        this.highlightKey(note, false);
    }

    highlightKey(note, active) {
        const keyElement = document.querySelector(`[data-note="${note}"]`);
        if (keyElement) {
             // Clear any existing fill animation styles from MIDI player
            keyElement.style.backgroundImage = ''; 
            keyElement.style.backgroundSize = '';
            keyElement.style.transition = '';

            if (active) {
                keyElement.classList.add('active');
            } else {
                keyElement.classList.remove('active');
            }
        }
    }
}