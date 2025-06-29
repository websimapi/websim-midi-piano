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
        
        this.reversedWhiteKeyMap = this.invertMap(this.whiteKeyMap);
        this.reversedBlackKeyMap = this.invertMap(this.blackKeyMap);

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
    
    invertMap(map) {
        const inverted = {};
        for (const key in map) {
            const value = map[key];
            if (!inverted[value]) {
                inverted[value] = [];
            }
            inverted[value].push(key);
        }
        return inverted;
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

        let whiteKeyMapIndex = 0;
        let blackKeyMapIndex = 0;
        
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
                
                // Assign data-code for keyboard events
                const codesForNote = this.reversedWhiteKeyMap[note] || [];
                const code = codesForNote[octave] || codesForNote[0];
                if (code) {
                    whiteKey.dataset.code = code;
                }
                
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

                    // Assign data-code for keyboard events
                    const codesForBlackNote = this.reversedBlackKeyMap[blackNote] || [];
                    const blackCode = codesForBlackNote[octave] || codesForBlackNote[0];
                    if (blackCode) {
                        blackKey.dataset.code = blackCode;
                    }
                    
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

        // The keys Z, X, C, V, B, N, M, ',', '.', '/' should map to notes below the main keyboard.
        // If main 'Q' is C4, '/' should be B3, '.' should be A3, ',' should be G3, and so on.
        const whiteKeyCodes = ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'];
        const whiteKeyLabels = ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/'];
        
        // This is the correct sequence of notes ascending from Z to /.
        // B3 is the note before C4. Counting down 10 white notes from B3 gives us G2.
        const notes = ['G', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'A', 'B'];
        let startOctave = this.currentOctave - 2 + octaveShift;
        let currentOctave = startOctave;

        for (let i = 0; i < whiteKeyLabels.length; i++) {
            const noteName = notes[i];
            
            // Octave increases after B and not before C.
            if (i > 0 && notes[i-1] === 'B') {
                currentOctave++;
            }
            const note = `${noteName}${currentOctave}`;
            const whiteKey = this.createKeyElement('white', note, whiteKeyLabels[i], whiteKeyCodes[i]);
            leftPianoEl.appendChild(whiteKey);

            // Add black keys
            if (!['B', 'E'].includes(noteName)) {
                 const blackNoteName = `${noteName}#`;
                 const blackNote = `${blackNoteName}${currentOctave}`;
                 
                 const blackKey = this.createKeyElement('black', blackNote, '', null); // No direct key mapping
                 // Position needs to account for the L-SHIFT key and the key's position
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
            { key: 'R-SHIFT', label: 'R-SHIFT', code: 'ShiftRight' }, 
            { key: 'ArrowUp', label: '↑', code: 'ArrowUp' }, 
            { key: 'Numpad1', label: 'N1', code: 'Numpad1' }, 
            { key: 'Numpad2', label: 'N2', code: 'Numpad2' }, 
            { key: 'Numpad3', label: 'N3', code: 'Numpad3' },
            { key: 'ArrowLeft', label: '←', code: 'ArrowLeft' }, 
            { key: 'ArrowDown', label: '↓', code: 'ArrowDown' }, 
            { key: 'ArrowRight', label: '→', code: 'ArrowRight' },
            { key: 'Numpad0', label: 'N0', code: 'Numpad0' }, 
            { key: 'NumpadDecimal', label: '.', code: 'NumpadDecimal' }
        ];
        
        const notes = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

        // Correctly handle the functional R-SHIFT key at the start
        const rShiftKey = this.createKeyElement('white', '', 'R-SHIFT', 'ShiftRight');
        rShiftKey.classList.add('function-key');
        rShiftKey.id = 'right-shift-key'; // For highlighting
         if (this.isRightShiftDown) {
            rShiftKey.classList.add('active');
        }
        rightPianoEl.appendChild(rShiftKey);
        
        // Start from the second item for playable keys
        for (let i = 1; i < whiteKeyConfig.length; i++) {
            const noteName = notes[(i-1) % 7];
            if (i > 1 && noteName === 'C') {
                startOctave++;
            }
            const note = `${noteName}${startOctave}`;
            const whiteKey = this.createKeyElement('white', note, whiteKeyConfig[i].label, whiteKeyConfig[i].code);
            rightPianoEl.appendChild(whiteKey);

            if (['C', 'D', 'F', 'G', 'A'].includes(noteName)) {
                const blackNote = `${noteName}#${startOctave}`;
                const blackKey = this.createKeyElement('black', blackNote, '', null); // No keyboard mapping for these
                // Adjust left position to account for R-SHIFT key
                const leftPosition = (i * 47) + 30;
                blackKey.style.left = `${leftPosition}px`;
                rightPianoEl.appendChild(blackKey);
            }
        }
        
        // Add visual shift key at the end
        const enterKey = this.createKeyElement('white', '', 'N-ENTER', 'NumpadEnter');
        enterKey.classList.add('function-key');
        enterKey.id = 'numpad-enter-key'; // For highlighting
        rightPianoEl.appendChild(enterKey);
    }

    createKeyElement(type, note, label, code = null) {
        const key = document.createElement('div');
        key.className = `piano-key ${type}-key`;
        key.dataset.note = note;
        if(code) {
            key.dataset.code = code;
        }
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
            
            // Handle Shift keys first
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
                document.getElementById('numpad-enter-key')?.classList.add('active');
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
            
            // Find the key element by its code and play its note
            const keyEl = document.querySelector(`[data-code="${e.code}"]`);
            if (keyEl && keyEl.dataset.note) {
                 this.playNote(keyEl.dataset.note);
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
                document.getElementById('numpad-enter-key')?.classList.remove('active');
                this.isRightShiftDown = false;
                this.initializeRightSubKeyboard();
                return;
            }

            // Find the key element by its code and stop its note
            const keyEl = document.querySelector(`[data-code="${e.code}"]`);
            if (keyEl && keyEl.dataset.note) {
                this.stopNote(keyEl.dataset.note);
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