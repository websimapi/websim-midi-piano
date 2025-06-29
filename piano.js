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

        this.subKeyboards = {
            left: {
                white: { 'KeyZ': 'E', 'KeyX': 'F', 'KeyC': 'G', 'KeyV': 'A', 'KeyB': 'B' },
                black: { 'KeyS': 'F#', 'KeyD': 'G#', 'KeyG': 'A#' }
            },
            right: {
                white: { 'KeyN': 'C', 'KeyM': 'D', 'Comma': 'E', 'Period': 'F', 'Slash': 'G' },
                black: { 'KeyL': 'C#', 'Semicolon': 'D#', 'Quote': 'F#' }
            }
        };
        
        this.initializePiano();
        this.setupKeyboardListeners();
    }
    
    initializePiano() {
        this.initializeMainPiano();
        this.initializeSubKeyboards();

        // After rendering, notify the app if a listener is set up
        if (this.onPianoRendered) {
            this.onPianoRendered();
        }
    }

    initializeMainPiano() {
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
    }

    initializeSubKeyboards() {
        // Left Sub-keyboard (octave below main)
        const leftPianoEl = document.getElementById('left-sub-keyboard');
        leftPianoEl.innerHTML = '';
        const leftOctave = this.currentOctave - 1; 
        const leftWhiteKeys = ['E', 'F', 'G', 'A', 'B'];
        const leftWhiteKeyLabels = ['Z', 'X', 'C', 'V', 'B'];

        for (let i = 0; i < leftWhiteKeys.length; i++) {
            const whiteKey = this.createKeyElement('white', `${leftWhiteKeys[i]}${leftOctave}`, leftWhiteKeyLabels[i]);
            leftPianoEl.appendChild(whiteKey);

            if (['F', 'G', 'A'].includes(leftWhiteKeys[i])) {
                 const blackKeyLabels = {'F': 'S', 'G': 'D', 'A': 'G'};
                 const blackNote = `${leftWhiteKeys[i]}#`;
                 const blackKey = this.createKeyElement('black', `${blackNote}${leftOctave}`, blackKeyLabels[leftWhiteKeys[i]]);
                 const blackKeyIndex = ['F', 'G', 'A'].indexOf(leftWhiteKeys[i]);
                 const whiteKeyIndexForPosition = ['E', 'F', 'G', 'A', 'B'].indexOf(leftWhiteKeys[i]);
                 const leftPosition = (whiteKeyIndexForPosition * 47) + 30;
                 blackKey.style.left = `${leftPosition}px`;
                 leftPianoEl.appendChild(blackKey);
            }
        }

        // Right Sub-keyboard (octave above main)
        const rightPianoEl = document.getElementById('right-sub-keyboard');
        rightPianoEl.innerHTML = '';
        const rightOctave = this.currentOctave + 2; // Notes after the second octave of main keyboard
        const rightWhiteKeys = ['C', 'D', 'E', 'F', 'G'];
        const rightWhiteKeyLabels = ['N', 'M', ',', '.', '/'];
        
        for (let i = 0; i < rightWhiteKeys.length; i++) {
            const whiteKey = this.createKeyElement('white', `${rightWhiteKeys[i]}${rightOctave}`, rightWhiteKeyLabels[i]);
            rightPianoEl.appendChild(whiteKey);

            if (['C', 'D', 'F'].includes(rightWhiteKeys[i])) {
                const blackKeyLabels = {'C': 'L', 'D': ';', 'F': '\''};
                const blackNote = `${rightWhiteKeys[i]}#`;
                const blackKey = this.createKeyElement('black', `${blackNote}${rightOctave}`, blackKeyLabels[rightWhiteKeys[i]]);
                 const leftPosition = (i * 47) + 30;
                 blackKey.style.left = `${leftPosition}px`;
                rightPianoEl.appendChild(blackKey);
            }
        }
    }

    createKeyElement(type, note, label) {
        const key = document.createElement('div');
        key.className = `piano-key ${type}-key`;
        key.dataset.note = note;
        key.textContent = label;

        key.addEventListener('mousedown', () => this.playNote(note));
        key.addEventListener('mouseup', () => this.stopNote(note));
        key.addEventListener('mouseleave', () => this.stopNote(note));
        return key;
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
            
            // Handle note playing
            let note = null;
            let octaveOffset = 0;
            
            if (this.whiteKeyMap[e.code]) {
                note = this.whiteKeyMap[e.code];
            } else if (this.blackKeyMap[e.code]) {
                note = this.blackKeyMap[e.code];
            } else if (this.subKeyboards.left.white[e.code]) {
                note = this.subKeyboards.left.white[e.code];
                octaveOffset = -1; // Relative to currentOctave
            } else if (this.subKeyboards.left.black[e.code]) {
                note = this.subKeyboards.left.black[e.code];
                octaveOffset = -1;
            } else if (this.subKeyboards.right.white[e.code]) {
                note = this.subKeyboards.right.white[e.code];
                octaveOffset = 2; // Relative to currentOctave
            } else if (this.subKeyboards.right.black[e.code]) {
                note = this.subKeyboards.right.black[e.code];
                octaveOffset = 2;
            }
            
            if (note) {
                // Determine octave based on key position for main keyboard
                if(this.whiteKeyMap[e.code] || this.blackKeyMap[e.code]) {
                    const whiteKeyIndex = Object.keys(this.whiteKeyMap).indexOf(e.code);
                    const blackKeyIndex = Object.keys(this.blackKeyMap).indexOf(e.code);

                    // Numpad7 and Home are part of the whiteKeyMap but should be handled as a single logical key position
                    const isLastWhiteKey = e.code === 'Numpad7' || e.code === 'Home';
                    
                    if (whiteKeyIndex > 6 || blackKeyIndex > 4 || isLastWhiteKey) {
                        octaveOffset = 1;
                    } else {
                        octaveOffset = 0;
                    }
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
            } else if (this.subKeyboards.left.white[e.code]) {
                note = this.subKeyboards.left.white[e.code];
                octaveOffset = -1;
            } else if (this.subKeyboards.left.black[e.code]) {
                note = this.subKeyboards.left.black[e.code];
                octaveOffset = -1;
            } else if (this.subKeyboards.right.white[e.code]) {
                note = this.subKeyboards.right.white[e.code];
                octaveOffset = 2;
            } else if (this.subKeyboards.right.black[e.code]) {
                note = this.subKeyboards.right.black[e.code];
                octaveOffset = 2;
            }
            
            if (note) {
                if(this.whiteKeyMap[e.code] || this.blackKeyMap[e.code]) {
                    const whiteKeyIndex = Object.keys(this.whiteKeyMap).indexOf(e.code);
                    const blackKeyIndex = Object.keys(this.blackKeyMap).indexOf(e.code);
    
                    // Numpad7 and Home are part of the whiteKeyMap but should be handled as a single logical key position
                    const isLastWhiteKey = e.code === 'Numpad7' || e.code === 'Home';
                    
                    if (whiteKeyIndex > 6 || blackKeyIndex > 4 || isLastWhiteKey) {
                        octaveOffset = 1;
                    } else {
                        octaveOffset = 0;
                    }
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