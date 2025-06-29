export class PianoUI {
    constructor(playNoteCallback, stopNoteCallback) {
        this.playNote = playNoteCallback;
        this.stopNote = stopNoteCallback;
    }

    render(elementId, layout, baseOctave, isShifted = false) {
        const pianoEl = document.getElementById(elementId);
        if (!pianoEl) return;
        pianoEl.innerHTML = '';
        
        const whiteKeys = [];
        const blackKeys = [];

        let layoutSlice;
        if (elementId === 'right-sub-keyboard') {
            const shiftKeyIndex = layout.findIndex(k => k.id === 'right-shift-key');
            const enterKeyIndex = layout.findIndex(k => k.id === 'numpad-enter-key');
            
            pianoEl.appendChild(this.createKeyElement(layout[shiftKeyIndex], baseOctave));

            const middleLayout = layout.slice(shiftKeyIndex + 1, enterKeyIndex);
            const half = Math.floor(middleLayout.length / 2);
            layoutSlice = isShifted ? middleLayout.slice(half) : middleLayout.slice(0, half);
        } else {
            layoutSlice = layout;
        }

        for (const keyConfig of layoutSlice) {
            const keyEl = this.createKeyElement(keyConfig, baseOctave);
            
            if (keyConfig.type === 'white' || keyConfig.type === 'function') {
                whiteKeys.push(keyEl);
            } else if (keyConfig.type === 'black') {
                blackKeys.push({ el: keyEl, config: keyConfig });
            }
        }
        
        // Append white keys first
        whiteKeys.forEach(key => pianoEl.appendChild(key));
        
        // Position and append black keys relative to white keys
        let whiteKeyIndex = 0;
        let lastWhiteKeyOffset = 0;
        let whiteKeyElements = Array.from(pianoEl.children).filter(el => el.classList.contains('white-key'));

        for(let i = 0; i < layoutSlice.length; i++) {
            const config = layoutSlice[i];
            if(config.type === 'black') {
                 const blackKey = blackKeys.find(bk => bk.config === config)?.el;
                 if(blackKey) {
                    const whiteKeyEl = whiteKeyElements[whiteKeyIndex];
                    if(whiteKeyEl) {
                        lastWhiteKeyOffset = whiteKeyEl.offsetLeft + whiteKeyEl.offsetWidth / 2;
                        blackKey.style.left = `${lastWhiteKeyOffset}px`;
                        pianoEl.appendChild(blackKey);
                    }
                 }
            } else if (config.type === 'white') {
                whiteKeyIndex++;
            }
        }
        
        if (elementId === 'right-sub-keyboard') {
            const enterKeyConfig = layout.find(k => k.id === 'numpad-enter-key');
            pianoEl.appendChild(this.createKeyElement(enterKeyConfig, baseOctave));
            if (isShifted) {
                document.getElementById('right-shift-key')?.classList.add('active');
            }
        }
    }

    createKeyElement(config, baseOctave) {
        const keyEl = document.createElement('div');
        const noteWithOctave = config.note ? `${config.note}${baseOctave + (config.octaveOffset || 0)}` : '';

        keyEl.className = `piano-key ${config.type}-key`;
        if (config.id) keyEl.id = config.id;
        
        keyEl.dataset.note = noteWithOctave;
        if (config.code) keyEl.dataset.code = config.code;
        keyEl.textContent = config.label;

        if (config.type !== 'function') {
            keyEl.addEventListener('mousedown', () => this.playNote(noteWithOctave));
            keyEl.addEventListener('mouseup', () => this.stopNote(noteWithOctave));
            keyEl.addEventListener('mouseleave', () => this.stopNote(noteWithOctave));
        } else {
             keyEl.classList.add('function-key');
        }

        return keyEl;
    }
}