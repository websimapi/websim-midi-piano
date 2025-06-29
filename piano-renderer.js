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
            for (let i = 0; i < KeyboardConfig.whiteKeys.length; i++) {
                const whiteKey = this._createMainWhiteKey(i, octave, config, whiteKeyLabelIndex);
                pianoElement.appendChild(whiteKey);
                whiteKeyLabelIndex++;
                
                // Add black keys after C, D, F, G, A
                if (['C', 'D', 'F', 'G', 'A'].includes(KeyboardConfig.whiteKeys[i])) {
                    const blackKey = this._createMainBlackKey(i, octave, config, blackKeyLabelIndex);
                    pianoElement.appendChild(blackKey);
                    blackKeyLabelIndex++;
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

    _createMainWhiteKey(keyIndex, octave, config, labelIndex) {
        const whiteKey = document.createElement('div');
        const note = KeyboardConfig.whiteKeys[keyIndex];
        const noteWithOctave = `${note}${this.currentOctave + octave}`;
        
        whiteKey.className = 'piano-key white-key';
        whiteKey.dataset.note = noteWithOctave;
        
        // Assign data-code for keyboard events using current mappings
        const codesForNote = this.reversedWhiteKeyMap[note] || [];
        const code = codesForNote[octave] || codesForNote[0];
        if (code) {
            whiteKey.dataset.code = code;
        }
        
        // Label with keyboard keys
        if (labelIndex < config.whiteKeyLabels.length) {
            whiteKey.textContent = config.whiteKeyLabels[labelIndex];
        }
        
        this._addKeyEventListeners(whiteKey, noteWithOctave);
        return whiteKey;
    }

    _createMainBlackKey(keyIndex, octave, config, labelIndex) {
        const blackKey = document.createElement('div');
        const note = KeyboardConfig.whiteKeys[keyIndex];
        const blackNote = `${note}#`;
        const blackNoteWithOctave = `${blackNote}${this.currentOctave + octave}`;
        
        blackKey.className = 'piano-key black-key';
        blackKey.dataset.note = blackNoteWithOctave;

        // Assign data-code for keyboard events using current mappings
        const codesForBlackNote = this.reversedBlackKeyMap[blackNote] || [];
        const blackCode = codesForBlackNote[octave] || codesForBlackNote[0];
        if (blackCode) {
            blackKey.dataset.code = blackCode;
        }
        
        if (labelIndex < config.blackKeyLabels.length) {
           blackKey.textContent = config.blackKeyLabels[labelIndex];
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
        let blackKeyIndex = 0;
        let startOctave = this.currentOctave - 2;
        let currentOctave = startOctave;

        const mappings = KeyboardConfig.getCurrentMappings(this.keyboardMapping);

        for (let i = 0; i < config.whiteKeyLabels.length; i++) {
            const noteName = config.notes[i];
            
            // Octave increases after B and not before C.
            if (i > 0 && config.notes[i-1] === 'B') {
                currentOctave++;
            }
            const note = `${noteName}${currentOctave}`;
            const whiteKey = this._createSubKeyboardKey('white', note, config.whiteKeyLabels[i], config.whiteKeyCodes[i]);
            leftPianoEl.appendChild(whiteKey);

            // Add black keys
            if (!['B', 'E'].includes(noteName)) {
                 const blackNoteName = `${noteName}#`;
                 const blackNote = `${blackNoteName}${currentOctave}`;
                 
                 const label = config.blackKeyLabels[blackKeyIndex] || '';
                 const code = config.blackKeyCodes[blackKeyIndex] || null;
                 const blackKey = this._createSubKeyboardKey('black', blackNote, label, code);
                 blackKeyIndex++;

                 const leftPosition = (i * 31) + 20; 
                 blackKey.style.left = `${leftPosition}px`;
                 leftPianoEl.appendChild(blackKey);
            }
        }
    }

    renderRightSubKeyboard() {
        const rightPianoEl = document.getElementById('right-sub-keyboard');
        rightPianoEl.innerHTML = '';
        
        const config = KeyboardConfig.getRightSubKeyboardConfig();
        const octaveShift = this.isRightShiftDown ? 1 : 0;
        let startOctave = this.currentOctave + 2 + octaveShift;
        let blackKeyIndex = 0;

        // Correctly handle the functional R-SHIFT key at the start
        const rShiftKey = this._createSubKeyboardKey('white', '', 'R-SHIFT', 'ShiftRight');
        rShiftKey.classList.add('function-key');
        rShiftKey.id = 'right-shift-key';
         if (this.isRightShiftDown) {
            rShiftKey.classList.add('active');
        }
        rightPianoEl.appendChild(rShiftKey);
        
        // Start from the second item for playable keys
        for (let i = 1; i < config.whiteKeyConfig.length; i++) {
            const noteName = config.notes[(i-1) % 7];
            if (i > 1 && noteName === 'C') {
                startOctave++;
            }
            const note = `${noteName}${startOctave}`;
            const whiteKey = this._createSubKeyboardKey('white', note, config.whiteKeyConfig[i].label, config.whiteKeyConfig[i].code);
            rightPianoEl.appendChild(whiteKey);

            if (['C', 'D', 'F', 'G', 'A'].includes(noteName)) {
                const blackNote = `${noteName}#${startOctave}`;
                const blackConfig = config.blackKeyConfig[blackKeyIndex];
                const label = blackConfig ? blackConfig.label : '';
                const code = blackConfig ? blackConfig.code : null;
                const blackKey = this._createSubKeyboardKey('black', blackNote, label, code);
                blackKeyIndex++;

                const leftPosition = (i * 31) + 20;
                blackKey.style.left = `${leftPosition}px`;
                rightPianoEl.appendChild(blackKey);
            }
        }
        
        // Add visual shift key at the end
        const enterKey = this._createSubKeyboardKey('white', '', 'N-ENTER', 'NumpadEnter');
        enterKey.classList.add('function-key');
        enterKey.id = 'numpad-enter-key';
        rightPianoEl.appendChild(enterKey);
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