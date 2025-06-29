import * as Tone from 'tonejs';

export class Piano {
    constructor() {
        this.currentOctave = 4;
        this.synth = new Tone.PolySynth(Tone.Synth).toDestination();
        this.activeKeys = new Set();
        
        this.isLeftShiftDown = false;
        this.isRightShiftDown = false;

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
                white: { 
                    'KeyZ': 'E', 'KeyX': 'F', 'KeyC': 'G', 'KeyV': 'A', 'KeyB': 'B',
                    'KeyN': 'C', 'KeyM': 'D', 'Comma': 'E', 'Period': 'F', 'Slash': 'G'
                },
                black: { 
                    'KeyS': 'F#', 'KeyD': 'G#', 'KeyG': 'A#', 
                    'KeyL': 'C#', 'Semicolon': 'D#', 'Quote': 'F#' 
                }
            },
            right: {
                white: { 
                    'ShiftRight': 'C', 'ArrowUp': 'D', 'Numpad1': 'E', 'Numpad2': 'F', 
                    'Numpad3': 'G', 'ArrowLeft': 'A', 'ArrowDown': 'B', 'ArrowRight': 'C',
                    'Numpad0': 'D', 'NumpadDecimal': 'E'
                },
                black: { 
                     // No default black keys for this layout, they get assigned dynamically
                }
            }
        };
        
        this.initializePiano();
        this.setupKeyboardListeners();
    }
    
    initializePiano() {
        this.initializeMainPiano();
        this.initializeLeftSubKeyboard();
        this.initializeRightSubKeyboard();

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
        const blackKeyLabels = ['2', '3', '5', '6', '7', '9', '0', '-', '=', '⌫']; // Using symbol for backspace
        let whiteKeyLabelIndex = 0;
        let blackKeyLabelIndex = 0;
        
        // Create a visual TAB key on the left (non-playable, just for reference)
        const tabKey = document.createElement('div');
        tabKey.className = 'piano-key white-key function-key';
        tabKey.textContent = 'TAB';
        tabKey.id = 'tab-key';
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
                whiteKey.textContent = whiteKeyLabels[whiteKeyLabelIndex] || '';
                whiteKeyLabelIndex++;
                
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
                    
                    blackKey.textContent = blackKeyLabels[blackKeyLabelIndex] || '';
                    blackKeyLabelIndex++;
                    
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
        octaveUpKey.id = 'octave-up-key';
        pianoElement.appendChild(octaveUpKey);
    }

    initializeSubKeyboards() {
        // This method is now split into two for clarity
        this.initializeLeftSubKeyboard();
        this.initializeRightSubKeyboard();
    }

    initializeLeftSubKeyboard() {
        const leftPianoEl = document.getElementById('left-sub-keyboard');
        leftPianoEl.innerHTML = '';

        // Add visual shift key
        const shiftKey = document.createElement('div');
        shiftKey.id = 'left-shift-key';
        shiftKey.className = 'piano-key white-key function-key';
        if (this.isLeftShiftDown) {
            shiftKey.classList.add('active');
        }
        shiftKey.textContent = 'L-SHIFT';
        leftPianoEl.appendChild(shiftKey);
        
        const octaveShift = this.isLeftShiftDown ? -1 : 0;

        // Correctly descending notes for Z, X, C...
        // The keys are Z, X, C, V, B, N, M, ',', '.', '/'
        // Their notes should be the ones below the main keyboard's C4 (when currentOctave is 4).
        // That is: B3, A3, G3, F3, E3, D3, C3...
        // The physical layout is Z, X, C ... so we map them to notes going up from a lower octave start.
        
        const whiteKeyLabels = ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/'];
        const notes = ['E', 'F', 'G', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
        
        let currentOctave = this.currentOctave - 2 + octaveShift;

        for (let i = 0; i < whiteKeyLabels.length; i++) {
            const noteName = notes[i];
            
            if (i > 0 && noteName === 'C') {
                currentOctave++;
            }
            const note = `${noteName}${currentOctave}`;
            const whiteKey = this.createKeyElement('white', note, whiteKeyLabels[i]);
            leftPianoEl.appendChild(whiteKey);

            if (['E', 'F', 'G', 'A', 'C', 'D'].includes(noteName)) {
                 const blackNoteName = (noteName === 'E' || noteName === 'B') ? null : `${noteName}#`;
                 if (!blackNoteName) continue;

                 const blackNote = `${blackNoteName}${currentOctave}`;
                 
                 const blackKey = this.createKeyElement('black', blackNote, '');
                 // Position needs to account for the L-SHIFT key.
                 const leftPosition = (i * 47) + 30 + 47; 
                 blackKey.style.left = `${leftPosition}px`;
                 leftPianoEl.appendChild(blackKey);
            }
        }
    }

    initializeRightSubKeyboard() {
        const rightPianoEl = document.getElementById('right-sub-keyboard');
        rightPianoEl.innerHTML = '';
        
        const octaveShift = this.isRightShiftDown ? 1 : 0;
        // Main keyboard ends on B{currentOctave+1}. Next note is C{currentOctave+2}.
        let startOctave = this.currentOctave + 2 + octaveShift;

        // Key labels match the physical keyboard for the right sub-keyboard
        const whiteKeyConfig = [
            { key: 'R-SHIFT', label: 'R-SHIFT' }, { key: 'ArrowUp', label: '↑' }, 
            { key: 'Numpad1', label: 'N1' }, { key: 'Numpad2', label: 'N2' }, { key: 'Numpad3', label: 'N3' },
            { key: 'ArrowLeft', label: '←' }, { key: 'ArrowDown', label: '↓' }, { key: 'ArrowRight', label: '→' },
            { key: 'Numpad0', label: 'N0' }, { key: 'NumpadDecimal', label: '.' }
        ];
        
        const notes = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

        for (let i = 0; i < whiteKeyConfig.length; i++) {
            const noteName = notes[i % 7];
            if (i > 0 && noteName === 'C') {
                startOctave++;
            }
            const note = `${noteName}${startOctave}`;
            const whiteKey = this.createKeyElement('white', note, whiteKeyConfig[i].label);
            rightPianoEl.appendChild(whiteKey);

            if (['C', 'D', 'F', 'G', 'A'].includes(noteName)) {
                const blackNote = `${noteName}#${startOctave}`;
                const blackKey = this.createKeyElement('black', blackNote, ''); // No keyboard mapping for these
                const leftPosition = (i * 47) + 30;
                blackKey.style.left = `${leftPosition}px`;
                rightPianoEl.appendChild(blackKey);
            }
        }
        
        // Add visual shift key at the end
        const shiftKey = document.createElement('div');
        shiftKey.id = 'right-shift-key';
        shiftKey.className = 'piano-key white-key function-key';
        if (this.isRightShiftDown) {
            shiftKey.classList.add('active');
        }
        shiftKey.textContent = 'N-ENTER';
        rightPianoEl.appendChild(shiftKey);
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
            
            // Give a unique attribute to each physical key label for easier lookup
            const keyMap = {
                ...this.whiteKeyMap, ...this.blackKeyMap,
                ...this.subKeyboards.left.white, ...this.subKeyboards.left.black,
                ...this.subKeyboards.right.white, ...this.subKeyboards.right.black,
            };
            const noteName = keyMap[e.code];

            // Handle Shift keys
            if (e.code === 'ShiftLeft') {
                e.preventDefault();
                if (!this.isLeftShiftDown) {
                    this.isLeftShiftDown = true;
                    this.initializeLeftSubKeyboard();
                }
                return;
            }
            if (e.code === 'NumpadEnter') {
                e.preventDefault();
                if (!this.isRightShiftDown) {
                    this.isRightShiftDown = true;
                    this.initializeRightSubKeyboard();
                }
                return;
            }

            // Handle octave changes
            if (e.code === 'Tab') {
                e.preventDefault();
                this.changeOctave(-1);
                return;
            }
            // ArrowUp is now on the right sub-keyboard, so it shouldn't change octave.
            if (e.code === 'Numpad8') { 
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
            } else if (this.subKeyboards.left.white[e.code] || this.subKeyboards.left.black[e.code]) {
                // The note calculation for sub-keyboards was complex and error-prone.
                // Since we build the DOM with the correct note in `data-note`, let's find the element
                // and use its `data-note` attribute directly.
                const subKeyboardEl = document.getElementById('left-sub-keyboard');
                const keyLabel = e.code.replace('Key', '').replace('Digit','');
                
                // This is still not robust enough. We need a unique way to identify which key is pressed.
                // Let's add a `data-code` attribute to each key we create.
                // This will be added in the createKeyElement function and the initialization functions.
                // For now, let's revert to the original calculation and fix it.
                if (this.subKeyboards.left.white[e.code]) {
                    note = this.subKeyboards.left.white[e.code];
                } else {
                    note = this.subKeyboards.left.black[e.code];
                }
                
                // Correct octave calculation for left sub-keyboard
                const notes = ['E', 'F', 'G', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
                const keyIndex = Object.keys(this.subKeyboards.left.white).indexOf(e.code);
                
                let baseOctave = this.currentOctave - 2;
                if(notes.indexOf(note) >= 5) { // C and above
                     baseOctave = this.currentOctave - 1;
                }
                octaveOffset = baseOctave - this.currentOctave;

                if (this.isLeftShiftDown) octaveOffset -= 1;

            } else if (this.subKeyboards.right.white[e.code]) {
                note = this.subKeyboards.right.white[e.code];
                const rightWhiteKeys = Object.keys(this.subKeyboards.right.white);
                const keyIndex = rightWhiteKeys.indexOf(e.code);
                octaveOffset = 2; // Starts 2 octaves above main
                if (keyIndex >= 7) octaveOffset = 3; // After 7 keys, we are in the next octave
                if (this.isRightShiftDown) octaveOffset += 1;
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
                const keyEl = document.querySelector(`[data-note="${noteWithOctave}"]`);
                if(keyEl){
                    this.playNote(noteWithOctave);
                } else {
                    // Fallback for complex shift cases
                    const shiftedNote = `${note}${this.currentOctave + octaveOffset + (this.isLeftShiftDown ? -1 : (this.isRightShiftDown ? 1 : 0))}`;
                    if(document.querySelector(`[data-note="${shiftedNote}"]`)){
                        this.playNote(shiftedNote);
                    }
                }
            }
        });
        
        document.addEventListener('keyup', (e) => {
            // Handle Shift keys
            if (e.code === 'ShiftLeft') {
                e.preventDefault();
                this.isLeftShiftDown = false;
                this.initializeLeftSubKeyboard();
                return;
            }
            if (e.code === 'NumpadEnter') {
                e.preventDefault();
                this.isRightShiftDown = false;
                this.initializeRightSubKeyboard();
                return;
            }

            let note = null;
            let octaveOffset = 0;
            let shiftedOctaveOffset = 0;
            
            if (this.whiteKeyMap[e.code]) {
                note = this.whiteKeyMap[e.code];
            } else if (this.blackKeyMap[e.code]) {
                note = this.blackKeyMap[e.code];
            } else if (this.subKeyboards.left.white[e.code] || this.subKeyboards.left.black[e.code]) {
                // The note calculation for sub-keyboards was complex and error-prone.
                // Since we build the DOM with the correct note in `data-note`, let's find the element
                // and use its `data-note` attribute directly.
                const subKeyboardEl = document.getElementById('left-sub-keyboard');
                const keyLabel = e.code.replace('Key', '').replace('Digit','');
                
                // This is still not robust enough. We need a unique way to identify which key is pressed.
                // Let's add a `data-code` attribute to each key we create.
                // This will be added in the createKeyElement function and the initialization functions.
                // For now, let's revert to the original calculation and fix it.
                if (this.subKeyboards.left.white[e.code]) {
                    note = this.subKeyboards.left.white[e.code];
                } else {
                    note = this.subKeyboards.left.black[e.code];
                }
                
                // Correct octave calculation for left sub-keyboard
                const notes = ['E', 'F', 'G', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
                const keyIndex = Object.keys(this.subKeyboards.left.white).indexOf(e.code);
                
                let baseOctave = this.currentOctave - 2;
                if(notes.indexOf(note) >= 5) { // C and above
                     baseOctave = this.currentOctave - 1;
                }
                octaveOffset = baseOctave - this.currentOctave;

                if (this.isLeftShiftDown) octaveOffset -= 1;

            } else if (this.subKeyboards.right.white[e.code]) {
                note = this.subKeyboards.right.white[e.code];
                const rightWhiteKeys = Object.keys(this.subKeyboards.right.white);
                const keyIndex = rightWhiteKeys.indexOf(e.code);
                octaveOffset = 2;
                if (keyIndex >= 7) octaveOffset = 3;
                shiftedOctaveOffset = octaveOffset + 1;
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

                if (shiftedOctaveOffset !== 0) {
                    const shiftedNote = `${note}${this.currentOctave + shiftedOctaveOffset}`;
                    this.stopNote(shiftedNote);
                }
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