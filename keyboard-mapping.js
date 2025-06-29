export class KeyboardMapping {
    constructor(piano, midiPlayer = null) {
        this.piano = piano;
        this.midiPlayer = midiPlayer;
        this.defaultMappings = this.getDefaultMappings();
        this.currentMappings = this.loadMappings();
        this.isRemapping = false;
        this.pendingRemapKey = null;
        this.setupEventListeners();
        this.renderMappingUI();
    }

    getDefaultMappings() {
        return {
            main: {
                white: {
                    'KeyQ': 'C', 'KeyW': 'D', 'KeyE': 'E', 'KeyR': 'F', 'KeyT': 'G',
                    'KeyY': 'A', 'KeyU': 'B', 'KeyI': 'C', 'KeyO': 'D', 'KeyP': 'E',
                    'BracketLeft': 'F', 'BracketRight': 'G', 'Backslash': 'A',
                    'Numpad7': 'B', 'Home': 'B'
                },
                black: {
                    'Digit2': 'C#', 'Digit3': 'D#', 'Digit5': 'F#', 'Digit6': 'G#', 'Digit7': 'A#',
                    'Digit9': 'C#', 'Digit0': 'D#', 'Minus': 'F#', 'Equal': 'G#', 'Backspace': 'A#'
                }
            },
            leftSub: {
                white: {
                    'ControlLeft': 'E', 'ShiftLeft': 'F', 'KeyZ': 'G', 'KeyX': 'A', 'KeyC': 'B',
                    'KeyV': 'C', 'KeyB': 'D', 'KeyN': 'E', 'KeyM': 'F', 'Comma': 'G',
                    'Period': 'A', 'Slash': 'B'
                },
                black: {
                    'KeyA': 'F#', 'KeyS': 'G#', 'KeyD': 'A#', 
                    'KeyG': 'C#', 'KeyH': 'D#', 'KeyK': 'F#', 
                    'KeyL': 'G#', 'Semicolon': 'A#'
                }
            },
            rightSub: {
                white: {
                    'ShiftRight': 'C', 'ArrowUp': 'D', 'Numpad1': 'E', 'Numpad2': 'F', 'Numpad3': 'G',
                    'ArrowLeft': 'A', 'ArrowDown': 'B', 'ArrowRight': 'C',
                    'Numpad0': 'D', 'NumpadDecimal': 'E'
                },
                black: {
                    'Numpad4': 'C#', 'Numpad5': 'D#', 'NumpadAdd': 'F#', 'NumpadSubtract': 'G#',
                    'NumpadMultiply': 'A#', 'Numpad9': 'C#', 'NumpadDivide': 'D#'
                }
            }
        };
    }

    loadMappings() {
        const saved = localStorage.getItem('pianoKeyMappings');
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error('Error loading mappings:', e);
            }
        }
        return JSON.parse(JSON.stringify(this.defaultMappings));
    }

    saveMappings() {
        localStorage.setItem('pianoKeyMappings', JSON.stringify(this.currentMappings));
    }

    resetToDefaults() {
        this.currentMappings = JSON.parse(JSON.stringify(this.defaultMappings));
        this.saveMappings();
        this.renderMappingUI();
        this.piano.renderer.renderAllKeyboards();
    }

    getKeyDisplayName(code) {
        const keyNames = {
            'ControlLeft': 'L-Ctrl', 'ShiftLeft': 'L-Shift', 'ShiftRight': 'R-Shift',
            'ArrowUp': '↑', 'ArrowDown': '↓', 'ArrowLeft': '←', 'ArrowRight': '→',
            'Numpad0': 'N0', 'Numpad1': 'N1', 'Numpad2': 'N2', 'Numpad3': 'N3',
            'Numpad4': 'N4', 'Numpad5': 'N5', 'Numpad6': 'N6', 'Numpad7': 'N7',
            'Numpad8': 'N8', 'Numpad9': 'N9', 'NumpadDecimal': 'N.',
            'NumpadAdd': 'N+', 'NumpadSubtract': 'N-', 'NumpadMultiply': 'N*',
            'NumpadDivide': 'N/', 'NumpadEnter': 'N-Enter',
            'BracketLeft': '[', 'BracketRight': ']', 'Backslash': '\\',
            'Semicolon': ';', 'Quote': "'", 'Comma': ',', 'Period': '.', 'Slash': '/',
            'Minus': '-', 'Equal': '=', 'Backspace': '⌫'
        };
        
        if (keyNames[code]) return keyNames[code];
        if (code.startsWith('Key')) return code.replace('Key', '');
        if (code.startsWith('Digit')) return code.replace('Digit', '');
        return code;
    }

    startRemapping(keyboard, keyType, keyCode) {
        // Stop MIDI playback when starting to remap keys
        if (this.midiPlayer && this.midiPlayer.isPlaying) {
            this.midiPlayer.stop();
            // Re-enable play button
            const playBtn = document.getElementById('play-btn');
            const stopBtn = document.getElementById('stop-btn');
            if (playBtn && stopBtn) {
                playBtn.disabled = this.midiPlayer.midiData === null;
                stopBtn.disabled = true;
            }
        }

        this.isRemapping = true;
        this.pendingRemapKey = { keyboard, keyType, keyCode };
        
        // Update UI to show remapping state
        document.querySelectorAll('.key-mapping-item').forEach(item => {
            item.classList.remove('remapping');
        });
        
        const targetItem = document.querySelector(`[data-keyboard="${keyboard}"][data-key-type="${keyType}"][data-key-code="${keyCode}"]`);
        if (targetItem) {
            targetItem.classList.add('remapping');
        }
        
        // Show instruction
        this.showRemappingInstruction();
    }

    showRemappingInstruction() {
        const existingInstruction = document.getElementById('remap-instruction');
        if (existingInstruction) existingInstruction.remove();
        
        const instruction = document.createElement('div');
        instruction.id = 'remap-instruction';
        instruction.className = 'remap-instruction';
        instruction.textContent = 'Press the new key you want to assign, or press Escape to cancel';
        
        document.querySelector('.keyboard-guide').appendChild(instruction);
    }

    handleRemapKeyPress(event) {
        if (!this.isRemapping || !this.pendingRemapKey) return;
        
        event.preventDefault();
        
        if (event.code === 'Escape') {
            this.cancelRemapping();
            return;
        }

        const newKeyCode = event.code;
        const { keyboard, keyType, keyCode: oldKeyCode } = this.pendingRemapKey;
        
        // If remapping to the same key, just cancel.
        if (newKeyCode === oldKeyCode) {
            this.cancelRemapping();
            return;
        }
        
        // Check if key is already mapped
        const isAlreadyMapped = this.isKeyAlreadyMapped(newKeyCode);
        if (isAlreadyMapped && !confirm(`Key "${this.getKeyDisplayName(newKeyCode)}" is already mapped. Replace it?`)) {
            this.cancelRemapping();
            return;
        }
        
        // Get the note from the original key before any changes
        const noteToAssign = this.currentMappings[keyboard][keyType][oldKeyCode];
        
        // Remove old mapping if it exists
        if (isAlreadyMapped) {
            this.removeKeyMapping(newKeyCode);
        }
        
        // Apply new mapping
        this.currentMappings[keyboard][keyType][newKeyCode] = noteToAssign;
        delete this.currentMappings[keyboard][keyType][oldKeyCode];
        
        this.saveMappings();
        this.cancelRemapping();
        this.renderMappingUI();
        this.piano.renderer.renderAllKeyboards();
    }

    isKeyAlreadyMapped(code) {
        for (const keyboard in this.currentMappings) {
            for (const keyType in this.currentMappings[keyboard]) {
                if (this.currentMappings[keyboard][keyType][code]) {
                    return { keyboard, keyType };
                }
            }
        }
        return false;
    }

    removeKeyMapping(code) {
        for (const keyboard in this.currentMappings) {
            for (const keyType in this.currentMappings[keyboard]) {
                if (this.currentMappings[keyboard][keyType][code]) {
                    delete this.currentMappings[keyboard][keyType][code];
                }
            }
        }
    }

    cancelRemapping() {
        this.isRemapping = false;
        this.pendingRemapKey = null;
        
        document.querySelectorAll('.key-mapping-item').forEach(item => {
            item.classList.remove('remapping');
        });
        
        const instruction = document.getElementById('remap-instruction');
        if (instruction) instruction.remove();
    }

    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            if (this.isRemapping) {
                this.handleRemapKeyPress(e);
            }
        });
    }

    renderMappingUI() {
        const container = document.querySelector('.keyboard-guide');
        const existingMapping = container.querySelector('.interactive-mapping');
        if (existingMapping) existingMapping.remove();
        
        const mappingDiv = document.createElement('div');
        mappingDiv.className = 'interactive-mapping';
        
        mappingDiv.innerHTML = `
            <div class="mapping-header">
                <h3>Interactive Keyboard Mapping</h3>
                <button id="reset-mappings" class="reset-btn">Reset to Defaults</button>
            </div>
            <div class="mapping-sections">
                ${this.renderKeyboardSection('leftSub', 'Left Sub-Keyboard')}
                ${this.renderKeyboardSection('main', 'Main Piano')}
                ${this.renderKeyboardSection('rightSub', 'Right Sub-Keyboard')}
            </div>
            <p class="mapping-hint">Click any key mapping to reassign it</p>
        `;
        
        container.appendChild(mappingDiv);
        
        // Add event listeners
        document.getElementById('reset-mappings').addEventListener('click', () => {
            if (confirm('Reset all key mappings to defaults?')) {
                this.resetToDefaults();
            }
        });
        
        // Add click listeners to mapping items
        document.querySelectorAll('.key-mapping-item').forEach(item => {
            item.addEventListener('click', () => {
                const keyboard = item.dataset.keyboard;
                const keyType = item.dataset.keyType;
                const keyCode = item.dataset.keyCode;
                this.startRemapping(keyboard, keyType, keyCode);
            });
        });
    }

    renderKeyboardSection(keyboard, title) {
        const mappings = this.currentMappings[keyboard];
        
        return `
            <div class="mapping-section">
                <h4>${title}</h4>
                <div class="key-type-group">
                    <h5>White Keys</h5>
                    <div class="key-mappings">
                        ${Object.entries(mappings.white).map(([code, note]) => 
                            `<div class="key-mapping-item" data-keyboard="${keyboard}" data-key-type="white" data-key-code="${code}">
                                <span class="key-name">${this.getKeyDisplayName(code)}</span>
                                <span class="note-name">${note}</span>
                            </div>`
                        ).join('')}
                    </div>
                </div>
                <div class="key-type-group">
                    <h5>Black Keys</h5>
                    <div class="key-mappings">
                        ${Object.entries(mappings.black).map(([code, note]) => 
                            `<div class="key-mapping-item black-key-mapping" data-keyboard="${keyboard}" data-key-type="black" data-key-code="${code}">
                                <span class="key-name">${this.getKeyDisplayName(code)}</span>
                                <span class="note-name">${note}</span>
                            </div>`
                        ).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    getCurrentMappings() {
        return this.currentMappings;
    }
}