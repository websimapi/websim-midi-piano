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
            'KeyQ': 'C', 'KeyW': 'D', 'KeyE': 'E', 'KeyR': 'F', 'KeyT': 'G', 
            'KeyY': 'A', 'KeyU': 'B', 'KeyI': 'C', 'KeyO': 'D', 'KeyP': 'E',
            'BracketLeft': 'F', 'BracketRight': 'G', 'Backslash': 'A',
            'Numpad7': 'B', 'Home': 'B'
        };
        
        this.blackKeyMap = {
            'Digit2': 'C#', 'Digit3': 'D#', 'Digit5': 'F#', 'Digit6': 'G#', 'Digit7': 'A#',
            'Digit9': 'C#', 'Digit0': 'D#', 'Minus': 'F#', 'Equal': 'G#', 'Backspace': 'A#'
        };
        
        // Mini keyboards mapping for notes below and above main range
        this.miniLeftKeyMap = {
            'ShiftLeft': 'G', 'KeyZ': 'F', 'KeyX': 'E',
            'KeyC': 'D', 'KeyV': 'C', 'KeyB': 'B'
        };
        this.miniLeftKeyLabels = {
            'ShiftLeft': 'LShift', 'KeyZ': 'Z', 'KeyX': 'X',
            'KeyC': 'C', 'KeyV': 'V', 'KeyB': 'B'
        };
        
        this.miniRightKeyMap = {
            'KeyN': 'C', 'KeyM': 'D', 'Comma': 'E',
            'Period': 'F', 'Slash': 'G', 'ShiftRight': 'A'
        };
        this.miniRightKeyLabels = {
            'KeyN': 'N', 'KeyM': 'M', 'Comma': ',', 'Period': '.', 'Slash': '/', 'ShiftRight': 'RShift'
        };
        
        this.initializePiano();
        this.setupKeyboardListeners();
    }
    
    initializePiano() {
        const pianoElement = document.getElementById('piano');
        pianoElement.innerHTML = '';
        
        // Define keyboard key labels in order for playable keys
        const whiteKeyLabels = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\', '7/Home'];
        const blackKeyLabels = ['2', '3', '5', '6', '7', '9', '0', '-', '=', '⌫'];
        
        let whiteKeyIndex = 0;
        let blackKeyIndex = 0;
        
        // Create a visual TAB key on the left (non-playable, just for reference)
        const tabKey = document.createElement('div');
        tabKey.className = 'piano-key white-key function-key';
        tabKey.textContent = 'TAB';
        pianoElement.appendChild(tabKey);
        
        // Create 2 octaves of keys
        for (let octave = 0; octave < 2; octave++) {
            for (let i = 0; i < this.whiteKeys.length; i++) {
                const whiteKey = document.createElement('div');
                const note = this.whiteKeys[i];
                const noteWithOctave = `${note}${this.currentOctave + octave}`;
                
                whiteKey.className = 'piano-key white-key';
                whiteKey.dataset.note = noteWithOctave;
                
                // Label with keyboard keys (or leave blank if no more labels)
                whiteKey.textContent = whiteKeyLabels[whiteKeyIndex] || '';
                whiteKeyIndex++;
                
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
                    
                    blackKey.textContent = blackKeyLabels[blackKeyIndex] || '';
                    blackKeyIndex++;
                    
                    blackKey.addEventListener('mousedown', () => this.playNote(blackNoteWithOctave));
                    blackKey.addEventListener('mouseup', () => this.stopNote(blackNoteWithOctave));
                    blackKey.addEventListener('mouseleave', () => this.stopNote(blackNoteWithOctave));
                    
                    // Position black key between white keys (adjusted for the extra TAB key)
                    const leftPosition = (i * 62) + 42 + (octave * 434) + 62;
                    blackKey.style.left = `${leftPosition}px`;
                    
                    pianoElement.appendChild(blackKey);
                }
            }
        }
        
        // Add a visual key for Octave Up on the right
        const octaveUpKey = document.createElement('div');
        octaveUpKey.className = 'piano-key white-key function-key';
        octaveUpKey.textContent = '8/Up';
        pianoElement.appendChild(octaveUpKey);
        
        // After rendering, notify the app if a listener is set up
        if (this.onPianoRendered) {
            this.onPianoRendered();
        }
        
        // Initialize mini keyboards below main keyboard
        this.initializeSubPianos();
    }
    
    // Generate mini keyboards for notes below and above main range
    initializeSubPianos() {
        const leftContainer = document.getElementById('mini-piano-left');
        const rightContainer = document.getElementById('mini-piano-right');
        if (!leftContainer || !rightContainer) return;
        leftContainer.innerHTML = '';
        rightContainer.innerHTML = '';
        
        // Left mini keyboard (notes below main)
        Object.keys(this.miniLeftKeyMap).forEach(code => {
            const notePart = this.miniLeftKeyMap[code];
            const label = this.miniLeftKeyLabels[code];
            const noteWithOctave = `${notePart}${this.currentOctave - 1}`;
            const keyEl = document.createElement('div');
            keyEl.className = 'piano-key white-key mini' +
                               (code.includes('Shift') ? ' function-key' : '');
            keyEl.textContent = label;
            keyEl.dataset.note = noteWithOctave;
            keyEl.dataset.code = code;
            keyEl.addEventListener('mousedown', () => this.playNote(noteWithOctave));
            keyEl.addEventListener('mouseup',   () => this.stopNote(noteWithOctave));
            keyEl.addEventListener('mouseleave',() => this.stopNote(noteWithOctave));
            leftContainer.appendChild(keyEl);
        });
        
        // Right mini keyboard (notes above main)
        Object.keys(this.miniRightKeyMap).forEach(code => {
            const notePart = this.miniRightKeyMap[code];
            const label = this.miniRightKeyLabels[code];
            const noteWithOctave = `${notePart}${this.currentOctave + 2}`;
            const keyEl = document.createElement('div');
            keyEl.className = 'piano-key white-key mini' +
                               (code.includes('Shift') ? ' function-key' : '');
            keyEl.textContent = label;
            keyEl.dataset.note = noteWithOctave;
            keyEl.dataset.code = code;
            keyEl.addEventListener('mousedown', () => this.playNote(noteWithOctave));
            keyEl.addEventListener('mouseup',   () => this.stopNote(noteWithOctave));
            keyEl.addEventListener('mouseleave',() => this.stopNote(noteWithOctave));
            rightContainer.appendChild(keyEl);
        });
    }
    
    getKeyboardKeyForNote(note, isWhite) {
        // This function is no longer needed since we're setting labels directly in initializePiano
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
            if (e.code === 'Numpad8' || e.code === 'ArrowUp') {
                e.preventDefault();
                this.changeOctave(1);
                return;
            }
            
            // Handle note playing for main and mini keyboards
            let note = null;
            let octaveOffset = 0;
            
            // check mini keyboards first
            if (this.miniLeftKeyMap[e.code]) {
                note = this.miniLeftKeyMap[e.code];
                octaveOffset = -1;
            } else if (this.miniRightKeyMap[e.code]) {
                note = this.miniRightKeyMap[e.code];
                octaveOffset = 2;
            } else if (this.whiteKeyMap[e.code]) {
                note = this.whiteKeyMap[e.code];
                const whiteKeyIndex = Object.keys(this.whiteKeyMap).indexOf(e.code);
                if (whiteKeyIndex > 6) octaveOffset = 1;
            } else if (this.blackKeyMap[e.code]) {
                note = this.blackKeyMap[e.code];
                const blackKeyIndex = Object.keys(this.blackKeyMap).indexOf(e.code);
                if (blackKeyIndex > 4) octaveOffset = 1;
            }
            
            if (note) {
                const noteWithOctave = `${note}${this.currentOctave + octaveOffset}`;
                this.playNote(noteWithOctave);
            }
        });
        
        document.addEventListener('keyup', (e) => {
            // Handle note release for main and mini keyboards
            let note = null;
            let octaveOffset = 0;
            
            if (this.miniLeftKeyMap[e.code]) {
                note = this.miniLeftKeyMap[e.code];
                octaveOffset = -1;
            } else if (this.miniRightKeyMap[e.code]) {
                note = this.miniRightKeyMap[e.code];
                octaveOffset = 2;
            } else if (this.whiteKeyMap[e.code]) {
                note = this.whiteKeyMap[e.code];
                const whiteKeyIndex = Object.keys(this.whiteKeyMap).indexOf(e.code);
                if (whiteKeyIndex > 6) octaveOffset = 1;
            } else if (this.blackKeyMap[e.code]) {
                note = this.blackKeyMap[e.code];
                const blackKeyIndex = Object.keys(this.blackKeyMap).indexOf(e.code);
                if (blackKeyIndex > 4) octaveOffset = 1;
            }
            
            if (note) {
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
            // Clear any existing fill animation styles
            keyElement.style.background = ''; 
            keyElement.style.transition = '';
            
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