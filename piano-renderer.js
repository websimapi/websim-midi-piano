import { KeyboardConfig } from './keyboard-config.js';

export class PianoRenderer {
    constructor(currentOctave, isRightShiftDown, eventCallbacks, keyboardMapping = null) {
        this.currentOctave = currentOctave;
        this.isRightShiftDown = isRightShiftDown;
        this.eventCallbacks = eventCallbacks;
        this.keyboardMapping = keyboardMapping;
        this.updateReversedMaps();
    }

    updateKeyboardMapping(keyboardMapping) {
        this.keyboardMapping = keyboardMapping;
        this.updateReversedMaps();
    }

    updateReversedMaps() {
        const mappings = KeyboardConfig.getCurrentMappings(this.keyboardMapping);
        this.reversedWhiteKeyMap = KeyboardConfig.invertMap(mappings.main.white);
        this.reversedBlackKeyMap = KeyboardConfig.invertMap(mappings.main.black);
        this.reversedLeftSubMaps = {
            white: KeyboardConfig.invertMap(mappings.leftSub.white),
            black: KeyboardConfig.invertMap(mappings.leftSub.black)
        };
        this.reversedRightSubMaps = {
            white: KeyboardConfig.invertMap(mappings.rightSub.white),
            black: KeyboardConfig.invertMap(mappings.rightSub.black)
        };
    }

    updateOctave(newOctave) {
        this.currentOctave = newOctave;
    }

    updateRightShiftState(isDown) {
        this.isRightShiftDown = isDown;
    }

    renderMainPiano() {
        const pianoElement = document.getElementById('piano');
        pianoElement.innerHTML = '';
        
        const config = KeyboardConfig.getMainKeyboardConfig();
        
        // Create a visual TAB key on the left (non-playable, just for reference)
        const tabKey = document.createElement('div');
        tabKey.className = 'piano-key white-key function-key';
        tabKey.textContent = 'TAB';
        tabKey.id = 'tab-key';
        pianoElement.appendChild(tabKey);
        
        // Create 2 octaves of keys
        for (let octave = 0; octave < 2; octave++) {
            for (let i = 0; i < KeyboardConfig.whiteKeys.length; i++) {
                const whiteKey = this._createMainWhiteKey(i, octave);
                pianoElement.appendChild(whiteKey);
                
                // Add black keys after C, D, F, G, A
                if (['C', 'D', 'F', 'G', 'A'].includes(KeyboardConfig.whiteKeys[i])) {
                    const blackKey = this._createMainBlackKey(i, octave);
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

    _createMainWhiteKey(keyIndex, octave) {
        const whiteKey = document.createElement('div');
        const note = KeyboardConfig.whiteKeys[keyIndex];
        const noteWithOctave = `${note}${this.currentOctave + octave}`;
        
        whiteKey.className = 'piano-key white-key';
        whiteKey.dataset.note = noteWithOctave;
        
        // Assign data-code and label from current mappings
        const codesForNote = this.reversedWhiteKeyMap[note] || [];
        const code = codesForNote[octave] || codesForNote[0];
        if (code) {
            whiteKey.dataset.code = code;
            whiteKey.textContent = this.keyboardMapping.getKeyDisplayName(code);
        }
        
        this._addKeyEventListeners(whiteKey, noteWithOctave);
        return whiteKey;
    }

    _createMainBlackKey(keyIndex, octave) {
        const blackKey = document.createElement('div');
        const note = KeyboardConfig.whiteKeys[keyIndex];
        const blackNote = `${note}#`;
        const blackNoteWithOctave = `${blackNote}${this.currentOctave + octave}`;
        
        blackKey.className = 'piano-key black-key';
        blackKey.dataset.note = blackNoteWithOctave;

        // Assign data-code and label from current mappings
        const codesForBlackNote = this.reversedBlackKeyMap[blackNote] || [];
        const blackCode = codesForBlackNote[octave] || codesForBlackNote[0];
        if (blackCode) {
            blackKey.dataset.code = blackCode;
            blackKey.textContent = this.keyboardMapping.getKeyDisplayName(blackCode);
        }
        
        // Position black key between white keys (adjusted for the extra TAB key)
        const leftPosition = (keyIndex * 62) + 42 + (octave * 434) + 62;
        blackKey.style.left = `${leftPosition}px`;
        
        this._addKeyEventListeners(blackKey, blackNoteWithOctave);
        return blackKey;
    }

    renderLeftSubKeyboard() {
        const leftPianoEl = document.getElementById('left-sub-keyboard');
        leftPianoEl.innerHTML = '';
        
        const config = KeyboardConfig.getLeftSubKeyboardConfig();
        let startOctave = this.currentOctave - 2;
        let currentOctave = startOctave;

        for (let i = 0; i < config.notes.length; i++) {
            const noteName = config.notes[i];
            
            if (i > 0 && config.notes[i-1] === 'B' && noteName === 'C') {
                currentOctave++;
            }
            const noteWithOctave = `${noteName}${currentOctave}`;
            
            // White key
            const whiteCode = this.reversedLeftSubMaps.white[noteName]?.[0];
            const whiteLabel = whiteCode ? this.keyboardMapping.getKeyDisplayName(whiteCode) : '';
            const whiteKey = this._createSubKeyboardKey('white', noteWithOctave, whiteLabel, whiteCode);
            leftPianoEl.appendChild(whiteKey);

            // Black key
            if (!['B', 'E'].includes(noteName)) {
                const blackNoteName = `${noteName}#`;
                const blackNoteWithOctave = `${blackNoteName}${currentOctave}`;
                
                const blackCode = this.reversedLeftSubMaps.black[blackNoteName]?.[0];
                const blackLabel = blackCode ? this.keyboardMapping.getKeyDisplayName(blackCode) : '';
                const blackKey = this._createSubKeyboardKey('black', blackNoteWithOctave, blackLabel, blackCode);

                const leftPosition = (i * 31) + 20; 
                blackKey.style.left = `${leftPosition}px`;
                leftPianoEl.appendChild(blackKey);
            }
        }
    }

    renderRightSubKeyboard() {
        const rightPianoEl = document.getElementById('right-sub-keyboard');
        rightPianoEl.innerHTML = '';
        
        const octaveShift = this.isRightShiftDown ? 1 : 0;
        let baseOctave = this.currentOctave + 2 + octaveShift;
        let currentOctave = baseOctave;
        
        const config = KeyboardConfig.getRightSubKeyboardConfig();

        // Functional R-SHIFT key at the start
        const rShiftKey = this._createSubKeyboardKey('white', '', 'N-Enter', 'NumpadEnter');
        rShiftKey.classList.add('function-key');
        rShiftKey.id = 'numpad-enter-key'; // This was mis-identified before, it is NumpadEnter
        rightPianoEl.appendChild(rShiftKey);
        
        for (let i = 0; i < config.notes.length; i++) {
            const noteName = config.notes[i];
            if (i > 0 && config.notes[i-1] === 'B' && noteName === 'C') {
                currentOctave++;
            }
            const noteWithOctave = `${noteName}${currentOctave}`;

            // White Key
            const whiteCode = this.reversedRightSubMaps.white[noteName]?.[0];
            const whiteLabel = whiteCode ? this.keyboardMapping.getKeyDisplayName(whiteCode) : '';
            const whiteKey = this._createSubKeyboardKey('white', noteWithOctave, whiteLabel, whiteCode);
            rightPianoEl.appendChild(whiteKey);

            // Black Key
            if (['C', 'D', 'F', 'G', 'A'].includes(noteName)) {
                const blackNoteName = `${noteName}#`;
                const blackNoteWithOctave = `${blackNoteName}${currentOctave}`;

                const blackCode = this.reversedRightSubMaps.black[blackNoteName]?.[0];
                const blackLabel = blackCode ? this.keyboardMapping.getKeyDisplayName(blackCode) : '';
                const blackKey = this._createSubKeyboardKey('black', blackNoteWithOctave, blackLabel, blackCode);
                
                const leftPosition = ((i+1) * 31) + 20;
                blackKey.style.left = `${leftPosition}px`;
                rightPianoEl.appendChild(blackKey);
            }
        }
    }

    _createSubKeyboardKey(type, note, label, code = null) {
        const key = document.createElement('div');
        key.className = `piano-key ${type}-key`;
        key.dataset.note = note;
        if(code) {
            key.dataset.code = code;
        }
        key.textContent = label;

        this._addKeyEventListeners(key, note);
        return key;
    }

    _addKeyEventListeners(keyElement, note) {
        keyElement.addEventListener('mousedown', () => this.eventCallbacks.onNotePlay(note));
        keyElement.addEventListener('mouseup', () => this.eventCallbacks.onNoteStop(note));
        keyElement.addEventListener('mouseleave', () => this.eventCallbacks.onNoteStop(note));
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

    renderAllKeyboards() {
        this.updateReversedMaps(); // Ensure we have latest mappings
        this.renderMainPiano();
        this.renderLeftSubKeyboard();
        this.renderRightSubKeyboard();
    }
}