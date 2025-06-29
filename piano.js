import * as Tone from 'tonejs';

export class Piano {
    constructor() {
        this.currentOctave = 4;
        this.synth = new Tone.PolySynth(Tone.Synth).toDestination();
        this.activeKeys = new Set();
        
        // Piano key layout
        this.whiteKeys = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
        this.blackKeys = ['C#', 'D#', 'F#', 'G#', 'A#'];
        
        // Keyboard mapping
        this.whiteKeyMap = {
            'Tab': 'C', 'KeyQ': 'D', 'KeyW': 'E', 'KeyE': 'F', 'KeyR': 'G', 
            'KeyT': 'A', 'KeyY': 'B', 'KeyU': 'C', 'KeyI': 'D', 'KeyO': 'E',
            'KeyP': 'F', 'BracketLeft': 'G', 'BracketRight': 'A', 'Backslash': 'B'
        };
        
        this.blackKeyMap = {
            'Backquote': 'C#', 'Digit1': 'D#', 'Digit2': 'F#', 'Digit3': 'G#', 'Digit4': 'A#',
            'Digit5': 'C#', 'Digit6': 'D#', 'Digit7': 'F#', 'Digit8': 'G#', 'Digit9': 'A#',
            'Digit0': 'C#', 'Minus': 'D#', 'Equal': 'F#'
        };
        
        this.initializePiano();
        this.setupKeyboardListeners();
    }
    
    initializePiano() {
        const pianoElement = document.getElementById('piano');
        pianoElement.innerHTML = '';
        
        // Create 2 octaves of keys
        for (let octave = 0; octave < 2; octave++) {
            for (let i = 0; i < this.whiteKeys.length; i++) {
                const whiteKey = document.createElement('div');
                const note = this.whiteKeys[i];
                const noteWithOctave = `${note}${this.currentOctave + octave}`;
                
                whiteKey.className = 'piano-key white-key';
                whiteKey.dataset.note = noteWithOctave;
                whiteKey.textContent = this.getKeyboardKeyForNote(note, true);
                
                whiteKey.addEventListener('mousedown', () => this.playNote(noteWithOctave));
                whiteKey.addEventListener('mouseup', () => this.stopNote(noteWithOctave));
                whiteKey.addEventListener('mouseleave', () => this.stopNote(noteWithOctave));
                
                pianoElement.appendChild(whiteKey);
                
                // Add black keys after C, D, F, G, A
                if (['C', 'D', 'F', 'G', 'A'].includes(note)) {
                    const blackKey = document.createElement('div');
                    const blackNote = `${note}#`;
                    const blackNoteWithOctave = `${blackNote}${this.currentOctave + octave}`;
                    
                    blackKey.className = 'piano-key black-key';
                    blackKey.dataset.note = blackNoteWithOctave;
                    blackKey.textContent = this.getKeyboardKeyForNote(blackNote, false);
                    
                    blackKey.addEventListener('mousedown', () => this.playNote(blackNoteWithOctave));
                    blackKey.addEventListener('mouseup', () => this.stopNote(blackNoteWithOctave));
                    blackKey.addEventListener('mouseleave', () => this.stopNote(blackNoteWithOctave));
                    
                    // Position black key between white keys
                    const leftPosition = (i * 62) + 42 + (octave * 434); // 62px per white key + 42px offset
                    blackKey.style.left = `${leftPosition}px`;
                    
                    pianoElement.appendChild(blackKey);
                }
            }
        }
    }
    
    getKeyboardKeyForNote(note, isWhite) {
        const keys = Object.keys(isWhite ? this.whiteKeyMap : this.blackKeyMap);
        const values = Object.values(isWhite ? this.whiteKeyMap : this.blackKeyMap);
        
        const index = values.indexOf(note.replace('#', ''));
        if (index !== -1) {
            let keyCode = keys[index];
            // Convert key codes to readable format
            keyCode = keyCode.replace('Key', '').replace('Digit', '').replace('Bracket', '');
            keyCode = keyCode.replace('Left', '[').replace('Right', ']');
            keyCode = keyCode.replace('Backquote', '~').replace('Minus', '-').replace('Equal', '=');
            keyCode = keyCode.replace('Backslash', '\\');
            return keyCode;
        }
        return '';
    }
    
    setupKeyboardListeners() {
        document.addEventListener('keydown', (e) => {
            if (e.repeat) return;
            
            // Handle octave changes
            if (e.code === 'Tab') {
                e.preventDefault();
                this.changeOctave(-1);
                return;
            }
            if (e.code === 'Backspace') {
                e.preventDefault();
                this.changeOctave(1);
                return;
            }
            
            // Handle note playing
            let note = null;
            let octaveOffset = 0;
            
            if (this.whiteKeyMap[e.code]) {
                note = this.whiteKeyMap[e.code];
            } else if (this.blackKeyMap[e.code]) {
                note = this.blackKeyMap[e.code];
            }
            
            if (note) {
                // Determine octave based on key position
                const whiteKeyIndex = Object.keys(this.whiteKeyMap).indexOf(e.code);
                const blackKeyIndex = Object.keys(this.blackKeyMap).indexOf(e.code);
                
                if (whiteKeyIndex > 6 || blackKeyIndex > 4) {
                    octaveOffset = 1;
                }
                
                const noteWithOctave = `${note}${this.currentOctave + octaveOffset}`;
                this.playNote(noteWithOctave);
            }
        });
        
        document.addEventListener('keyup', (e) => {
            let note = null;
            let octaveOffset = 0;
            
            if (this.whiteKeyMap[e.code]) {
                note = this.whiteKeyMap[e.code];
            } else if (this.blackKeyMap[e.code]) {
                note = this.blackKeyMap[e.code];
            }
            
            if (note) {
                const whiteKeyIndex = Object.keys(this.whiteKeyMap).indexOf(e.code);
                const blackKeyIndex = Object.keys(this.blackKeyMap).indexOf(e.code);
                
                if (whiteKeyIndex > 6 || blackKeyIndex > 4) {
                    octaveOffset = 1;
                }
                
                const noteWithOctave = `${note}${this.currentOctave + octaveOffset}`;
                this.stopNote(noteWithOctave);
            }
        });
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
    
    stopAllNotes() {
        // Create array from Set to avoid modification during iteration
        const activeNotes = Array.from(this.activeKeys);
        activeNotes.forEach(note => {
            this.synth.triggerRelease(note);
            this.highlightKey(note, false);
        });
        this.activeKeys.clear();
        
        // Also clear any visual active states that might be stuck
        document.querySelectorAll('.piano-key.active').forEach(key => {
            key.classList.remove('active');
        });
    }
    
    highlightKey(note, active) {
        const keyElement = document.querySelector(`[data-note="${note}"]`);
        if (keyElement) {
            if (active) {
                keyElement.classList.add('active');
            } else {
                keyElement.classList.remove('active');
            }
        }
    }
    
    playNoteForTime(note, duration) {
        this.playNote(note);
        setTimeout(() => this.stopNote(note), duration * 1000);
    }
}