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
        
        const octaveShift = this.isLeftShiftDown ? 1 : 0;
        const leftOctave = this.currentOctave - 1 - octaveShift;
        const leftWhiteKeys = ['E', 'F', 'G', 'A', 'B'];
        const leftWhiteKeyLabels = ['Z', 'X', 'C', 'V', 'B'];

        for (let i = 0; i < leftWhiteKeys.length; i++) {
            const note = `${leftWhiteKeys[i]}${leftOctave}`;
            const whiteKey = this.createKeyElement('white', note, leftWhiteKeyLabels[i]);
            leftPianoEl.appendChild(whiteKey);

            if (['F', 'G', 'A'].includes(leftWhiteKeys[i])) {
                 const blackKeyLabels = {'F': 'S', 'G': 'D', 'A': 'G'};
                 const blackNote = `${leftWhiteKeys[i]}#${leftOctave}`;
                 const blackKey = this.createKeyElement('black', blackNote, blackKeyLabels[leftWhiteKeys[i]]);
                 const whiteKeyIndexForPosition = leftWhiteKeys.indexOf(leftWhiteKeys[i]);
                 const leftPosition = (whiteKeyIndexForPosition * 47) + 30 + 47; // +47 to offset for shift key
                 blackKey.style.left = `${leftPosition}px`;
                 leftPianoEl.appendChild(blackKey);
            }
        }
    }

    initializeRightSubKeyboard() {
        const rightPianoEl = document.getElementById('right-sub-keyboard');
        rightPianoEl.innerHTML = '';
        
        const octaveShift = this.isRightShiftDown ? 1 : 0;
        const rightOctave = this.currentOctave + 2 + octaveShift;
        const rightWhiteKeys = ['C', 'D', 'E', 'F', 'G'];
        const rightWhiteKeyLabels = ['N', 'M', ',', '.', '/'];
        
        for (let i = 0; i < rightWhiteKeys.length; i++) {
            const note = `${rightWhiteKeys[i]}${rightOctave}`;
            const whiteKey = this.createKeyElement('white', note, rightWhiteKeyLabels[i]);
            rightPianoEl.appendChild(whiteKey);

            if (['C', 'D', 'F'].includes(rightWhiteKeys[i])) {
                const blackKeyLabels = {'C': 'L', 'D': ';', 'F': '\''};
                const blackNote = `${rightWhiteKeys[i]}#${rightOctave}`;
                const blackKey = this.createKeyElement('black', blackNote, blackKeyLabels[rightWhiteKeys[i]]);
                 const leftPosition = (i * 47) + 30;
                 blackKey.style.left = `${leftPosition}px`;
                rightPianoEl.appendChild(blackKey);
            }
        }

        // Add visual shift key
        const shiftKey = document.createElement('div');
        shiftKey.id = 'right-shift-key';
        shiftKey.className = 'piano-key white-key function-key';
        if (this.isRightShiftDown) {
            shiftKey.classList.add('active');
        }
        shiftKey.textContent = 'R-SHIFT';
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
            
            // Handle Shift keys
            if (e.code === 'ShiftLeft') {
                e.preventDefault();
                if (!this.isLeftShiftDown) {
                    this.isLeftShiftDown = true;
                    this.initializeLeftSubKeyboard();
                }
                return;
            }
            if (e.code === 'ShiftRight') {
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
                octaveOffset = this.isLeftShiftDown ? -2 : -1; // -1 for normal, -2 for shifted
            } else if (this.subKeyboards.left.black[e.code]) {
                note = this.subKeyboards.left.black[e.code];
                octaveOffset = this.isLeftShiftDown ? -2 : -1;
            } else if (this.subKeyboards.right.white[e.code]) {
                note = this.subKeyboards.right.white[e.code];
                octaveOffset = this.isRightShiftDown ? 3 : 2; // +2 for normal, +3 for shifted
            } else if (this.subKeyboards.right.black[e.code]) {
                note = this.subKeyboards.right.black[e.code];
                octaveOffset = this.isRightShiftDown ? 3 : 2;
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
            // Handle Shift keys
            if (e.code === 'ShiftLeft') {
                e.preventDefault();
                this.isLeftShiftDown = false;
                this.initializeLeftSubKeyboard();
                return;
            }
            if (e.code === 'ShiftRight') {
                e.preventDefault();
                this.isRightShiftDown = false;
                this.initializeRightSubKeyboard();
                return;
            }

            let note = null;
            let octaveOffset = 0;
            
            if (this.whiteKeyMap[e.code]) {
                note = this.whiteKeyMap[e.code];
            } else if (this.blackKeyMap[e.code]) {
                note = this.blackKeyMap[e.code];
            } else if (this.subKeyboards.left.white[e.code]) {
                note = this.subKeyboards.left.white[e.code];
                octaveOffset = -1; // Stop the non-shifted note
                this.stopNote(`${note}${this.currentOctave - 2}`); // Also stop the shifted note
            } else if (this.subKeyboards.left.black[e.code]) {
                note = this.subKeyboards.left.black[e.code];
                octaveOffset = -1;
                this.stopNote(`${note}${this.currentOctave - 2}`);
            } else if (this.subKeyboards.right.white[e.code]) {
                note = this.subKeyboards.right.white[e.code];
                octaveOffset = 2;
                this.stopNote(`${note}${this.currentOctave + 3}`);
            } else if (this.subKeyboards.right.black[e.code]) {
                note = this.subKeyboards.right.black[e.code];
                octaveOffset = 2;
                this.stopNote(`${note}${this.currentOctave + 3}`);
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
            
            // Always try to highlight the key if it exists, but don't require it for audio
            this.highlightKey(note, true);
            
            // For MIDI playback, determine if we need to show shift keys as active
            this.updateShiftKeysForNote(note, true);
        }
    }
    
    stopNote(note) {
        if (this.activeKeys.has(note)) {
            this.activeKeys.delete(note);
            this.synth.triggerRelease(note);
            this.highlightKey(note, false);
            
            // Update shift key states when note stops
            this.updateShiftKeysForNote(note, false);
        }
    }
    
    updateShiftKeysForNote(note, isPlaying) {
        // Extract octave from note name
        const noteMatch = note.match(/^([A-G]#?)(\d+)$/);
        if (!noteMatch) return;
        
        const octave = parseInt(noteMatch[2]);
        const mainOctave = this.currentOctave;
        
        // Determine if this note would require shift keys
        const isLeftShiftNote = octave < mainOctave - 1;
        const isRightShiftNote = octave > mainOctave + 2;
        
        const leftShiftKey = document.getElementById('left-shift-key');
        const rightShiftKey = document.getElementById('right-shift-key');
        
        if (isPlaying) {
            if (isLeftShiftNote && leftShiftKey) {
                leftShiftKey.classList.add('active');
            }
            if (isRightShiftNote && rightShiftKey) {
                rightShiftKey.classList.add('active');
            }
        } else {
            // Only remove active state if no other notes need the shift
            if (isLeftShiftNote && leftShiftKey) {
                const needsLeftShift = Array.from(this.activeKeys).some(activeNote => {
                    const match = activeNote.match(/^([A-G]#?)(\d+)$/);
                    return match && parseInt(match[2]) < mainOctave - 1;
                });
                if (!needsLeftShift) {
                    leftShiftKey.classList.remove('active');
                }
            }
            if (isRightShiftNote && rightShiftKey) {
                const needsRightShift = Array.from(this.activeKeys).some(activeNote => {
                    const match = activeNote.match(/^([A-G]#?)(\d+)$/);
                    return match && parseInt(match[2]) > mainOctave + 2;
                });
                if (!needsRightShift) {
                    rightShiftKey.classList.remove('active');
                }
            }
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