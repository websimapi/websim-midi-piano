export class KeyboardConfig {
    static whiteKeys = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
    static blackKeys = ['C#', 'D#', 'F#', 'G#', 'A#'];
    
    // Default mappings - now used as fallback
    static whiteKeyMap = {
        'KeyQ': 'C', 'KeyW': 'D', 'KeyE': 'E', 'KeyR': 'F', 'KeyT': 'G', 
        'KeyY': 'A', 'KeyU': 'B', 'KeyI': 'C', 'KeyO': 'D', 'KeyP': 'E',
        'BracketLeft': 'F', 'BracketRight': 'G', 'Backslash': 'A',
        'Numpad7': 'B', 'Home': 'B'
    };
    
    static blackKeyMap = {
        'Digit2': 'C#', 'Digit3': 'D#', 'Digit5': 'F#', 'Digit6': 'G#', 'Digit7': 'A#',
        'Digit9': 'C#', 'Digit0': 'D#', 'Minus': 'F#', 'Equal': 'G#', 'Backspace': 'A#'
    };

    static subKeyboards = {
        left: {
            white: { 
                'ControlLeft': 'E', 'ShiftLeft': 'F', 'KeyZ': 'G', 'KeyX': 'A', 'KeyC': 'B',
                'KeyV': 'C', 'KeyB': 'D', 'KeyN': 'E', 'KeyM': 'F', 'Comma': 'G',
                'Period': 'A', 'Slash': 'B'
            },
            black: { 
                'KeyA': 'F#', 'KeyS': 'G#', 'KeyD': 'A#', 'KeyG': 'C#', 'KeyH': 'D#',
                'KeyK': 'F#', 'KeyL': 'G#', 'Semicolon': 'A#'
            }
        },
        right: {
            white: { 
                'ArrowUp': 'D', 'Numpad1': 'E', 'Numpad2': 'F', 'Numpad3': 'G',
                'ArrowLeft': 'A', 'ArrowDown': 'B', 'ArrowRight': 'C',
                'Numpad0': 'D', 'NumpadDecimal': 'E'
            },
            black: { 
                'Numpad4': 'C#', 'Numpad5': 'D#', 'NumpadAdd': 'F#', 'NumpadSubtract': 'G#',
                'NumpadMultiply': 'A#', 'Numpad9': 'C#', 'NumpadDivide': 'D#'
            }
        }
    };

    // Updated to use current mappings
    static getCurrentMappings(keyboardMapping) {
        if (keyboardMapping) {
            return keyboardMapping.getCurrentMappings();
        }
        // Fallback to defaults if no mapping system available
        return {
            main: {
                white: KeyboardConfig.whiteKeyMap,
                black: KeyboardConfig.blackKeyMap
            },
            leftSub: KeyboardConfig.subKeyboards.left,
            rightSub: KeyboardConfig.subKeyboards.right
        };
    }

    static getMainKeyboardConfig() {
        return {
            whiteKeyLabels: ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\', '7/Home'],
            blackKeyLabels: ['2', '3', '5', '6', '7', '9', '0', '-', '=', '⌫']
        };
    }

    static getLeftSubKeyboardConfig() {
        return {
            // These configs are no longer used for rendering labels/codes, but can be useful for structure.
            notes: ['E', 'F', 'G', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'A', 'B']
        };
    }

    static getRightSubKeyboardConfig() {
        return {
            // These configs are no longer used for rendering labels/codes, but can be useful for structure.
            notes: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C', 'D', 'E']
        };
    }

    static invertMap(map) {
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
}