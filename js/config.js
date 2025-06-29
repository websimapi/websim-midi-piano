// This file centralizes keyboard layout configurations.

const createKey = (type, note, octaveOffset, label, code) => ({ type, note, octaveOffset, label, code });
const createWhiteKey = (note, octaveOffset, label, code) => createKey('white', note, octaveOffset, label, code);
const createBlackKey = (note, octaveOffset, label, code) => createKey('black', note, octaveOffset, label, code);
const createFuncKey = (id, label) => ({ type: 'function', id, label, note: '' });

// Main Piano Layout
export const mainPianoLayout = [
    createFuncKey('tab-key', 'TAB'),
    // Octave 1
    createWhiteKey('C', 0, 'Q', 'KeyQ'),
    createBlackKey('C#', 0, '2', 'Digit2'),
    createWhiteKey('D', 0, 'W', 'KeyW'),
    createBlackKey('D#', 0, '3', 'Digit3'),
    createWhiteKey('E', 0, 'E', 'KeyE'),
    createWhiteKey('F', 0, 'R', 'KeyR'),
    createBlackKey('F#', 0, '5', 'Digit5'),
    createWhiteKey('G', 0, 'T', 'KeyT'),
    createBlackKey('G#', 0, '6', 'Digit6'),
    createWhiteKey('A', 0, 'Y', 'KeyY'),
    createBlackKey('A#', 0, '7', 'Digit7'),
    createWhiteKey('B', 0, 'U', 'KeyU'),
    // Octave 2
    createWhiteKey('C', 1, 'I', 'KeyI'),
    createBlackKey('C#', 1, '9', 'Digit9'),
    createWhiteKey('D', 1, 'O', 'KeyO'),
    createBlackKey('D#', 1, '0', 'Digit0'),
    createWhiteKey('E', 1, 'P', 'KeyP'),
    createWhiteKey('F', 1, '[', 'BracketLeft'),
    createBlackKey('F#', 1, '-', 'Minus'),
    createWhiteKey('G', 1, ']', 'BracketRight'),
    createBlackKey('G#', 1, '=', 'Equal'),
    createWhiteKey('A', 1, '\\', 'Backslash'),
    createBlackKey('A#', 1, '⌫', 'Backspace'),
    createWhiteKey('B', 1, '7/Home', 'Home'),
    createFuncKey('octave-up-key', '8/Up')
];

// Left Sub-Keyboard Layout
export const leftSubKeyboardLayout = [
    createWhiteKey('E', 0, 'L-CTRL', 'ControlLeft'),
    createWhiteKey('F', 0, 'L-SHIFT', 'ShiftLeft'),
    createBlackKey('F#', 0, 'A', 'KeyA'),
    createWhiteKey('G', 0, 'Z', 'KeyZ'),
    createBlackKey('G#', 0, 'S', 'KeyS'),
    createWhiteKey('A', 0, 'X', 'KeyX'),
    createBlackKey('A#', 0, 'D', 'KeyD'),
    createWhiteKey('B', 0, 'C', 'KeyC'),
    createWhiteKey('C', 1, 'V', 'KeyV'),
    createBlackKey('C#', 1, 'G', 'KeyG'),
    createWhiteKey('D', 1, 'B', 'KeyB'),
    createBlackKey('D#', 1, 'H', 'KeyH'),
    createWhiteKey('E', 1, 'N', 'KeyN'),
    createWhiteKey('F', 1, 'M', 'KeyM'),
    createBlackKey('F#', 1, 'K', 'KeyK'),
    createWhiteKey('G', 1, ',', 'Comma'),
    createBlackKey('G#', 1, 'L', 'KeyL'),
    createWhiteKey('A', 1, '.', 'Period'),
    createBlackKey('A#', 1, ';', 'Semicolon'),
    createWhiteKey('B', 1, '/', 'Slash'),
];

// Right Sub-Keyboard Layout
export const rightSubKeyboardLayout = [
    createFuncKey('right-shift-key', 'R-SHIFT'),
    // Normal state
    createWhiteKey('C', 0, '↑', 'ArrowUp'),
    createBlackKey('C#', 0, 'N4', 'Numpad4'),
    createWhiteKey('D', 0, 'N1', 'Numpad1'),
    createBlackKey('D#', 0, 'N5', 'Numpad5'),
    createWhiteKey('E', 0, 'N2', 'Numpad2'),
    createWhiteKey('F', 0, 'N3', 'Numpad3'),
    createBlackKey('F#', 0, 'N-ADD', 'NumpadAdd'),
    createWhiteKey('G', 0, '←', 'ArrowLeft'),
    createBlackKey('G#', 0, 'N-SUB', 'NumpadSubtract'),
    createWhiteKey('A', 0, '↓', 'ArrowDown'),
    createBlackKey('A#', 0, 'N-MUL', 'NumpadMultiply'),
    createWhiteKey('B', 0, '→', 'ArrowRight'),
    createWhiteKey('C', 1, 'N0', 'Numpad0'),
    createBlackKey('C#', 1, 'N9', 'Numpad9'),
    createWhiteKey('D', 1, '.', 'NumpadDecimal'),
    createBlackKey('D#', 1, 'N/', 'NumpadDivide'),
    createWhiteKey('E', 1, '', null),
    // Shifted state (octaveShift = 1) - total octaveOffset will be 1 + original
    createWhiteKey('F', 1, '↑', 'ArrowUp'),
    createBlackKey('F#', 1, 'N4', 'Numpad4'),
    createWhiteKey('G', 1, 'N1', 'Numpad1'),
    createBlackKey('G#', 1, 'N5', 'Numpad5'),
    createWhiteKey('A', 1, 'N2', 'Numpad2'),
    createBlackKey('A#', 1, 'N-ADD', 'NumpadAdd'),
    createWhiteKey('B', 1, 'N3', 'Numpad3'),
    createWhiteKey('C', 2, '←', 'ArrowLeft'),
    createBlackKey('C#', 2, 'N-SUB', 'NumpadSubtract'),
    createWhiteKey('D', 2, '↓', 'ArrowDown'),
    createBlackKey('D#', 2, 'N-MUL', 'NumpadMultiply'),
    createWhiteKey('E', 2, '→', 'ArrowRight'),
    createWhiteKey('F', 2, 'N0', 'Numpad0'),
    createBlackKey('F#', 2, 'N9', 'Numpad9'),
    createWhiteKey('G', 2, '.', 'NumpadDecimal'),
    createBlackKey('G#', 2, 'N/', 'NumpadDivide'),
    createWhiteKey('A', 2, '', null),
    createFuncKey('numpad-enter-key', 'N-ENTER')
];