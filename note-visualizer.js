export class NoteVisualizer {
    constructor(canvas, piano) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.piano = piano;

        this.noteSpeed = 80; // pixels per second
        this.fallTime = 5; // seconds for notes to fall from top to piano
        this.pausedHitAnimations = [];
        this.nextNoteId = 0;

        this.setupCanvas();
    }

    setupCanvas() {
        const visualizerWrapper = document.querySelector('.visualizer-wrapper');
        const resizeCanvas = () => {
            const rect = visualizerWrapper.getBoundingClientRect();
            this.canvas.width = rect.width;
            this.canvas.height = rect.height;
        };
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
    }
    
    clearCanvas() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    createFallingNote(noteData) {
        const keyPosition = this.getKeyPosition(noteData.name);
        if (!keyPosition) return null;

        const minHeight = 30;
        const maxHeight = 100;
        const durationHeight = Math.min(maxHeight, Math.max(minHeight, noteData.duration * 40));

        return {
            id: this.nextNoteId++,
            name: noteData.name,
            x: keyPosition.x,
            y: 0,
            width: keyPosition.width * 0.9,
            height: durationHeight,
            targetY: keyPosition.hitLineY - durationHeight,
            time: noteData.time,
            duration: noteData.duration,
            velocity: noteData.velocity,
            isBlack: noteData.name.includes('#'),
            played: false,
            released: false,
            hitAnimationStarted: false,
        };
    }

    getKeyPosition(noteName) {
        const keyElement = document.querySelector(`[data-note="${noteName}"]`);
        if (!keyElement) return null;

        const pianoContainer = keyElement.closest('.piano-container');
        if (!pianoContainer) return null;

        const pianoContainerRect = pianoContainer.getBoundingClientRect();
        const keyRect = keyElement.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();
        const hitLineY = this.canvas.height - pianoContainerRect.height;
        const pianoContainerXInCanvas = pianoContainerRect.left - canvasRect.left;
        const keyXInPiano = keyRect.left - pianoContainerRect.left;

        return {
            x: pianoContainerXInCanvas + keyXInPiano,
            width: keyRect.width,
            hitLineY: hitLineY,
        };
    }
    
    drawFallingNotes(notes, currentTime) {
        this.clearCanvas();
        notes.forEach(note => {
            const timeToHit = note.time - currentTime;
            note.y = note.targetY - (timeToHit * this.noteSpeed);
            this.drawFallingNote(note);
        });
    }

    drawFallingNote(note) {
        this.ctx.save();
        let alpha = note.played && !note.released ? 1.0 : 0.8;
        if (note.released) alpha = 0.4;

        if (note.isBlack) {
            this.ctx.fillStyle = `rgba(255, 107, 107, ${alpha})`;
        } else {
            this.ctx.fillStyle = `rgba(78, 205, 196, ${alpha})`;
        }
        this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        this.ctx.lineWidth = 2;
        this.ctx.fillRect(note.x, note.y, note.width, note.height);
        this.ctx.strokeRect(note.x, note.y, note.width, note.height);

        this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        this.ctx.font = '10px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(note.name, note.x + note.width / 2, note.y + 15);
        this.ctx.restore();
    }

    startKeyHitAnimation(note) {
        const keyElement = document.querySelector(`[data-note="${note.name}"]`);
        if (!keyElement) return;

        keyElement.dataset.hitDuration = note.duration;
        const gradient = note.isBlack
            ? 'linear-gradient(to bottom, #ff6b6b, #ee5a52)'
            : 'linear-gradient(to bottom, #4ecdc4, #44a08d)';
            
        keyElement.style.backgroundImage = gradient;
        keyElement.style.backgroundRepeat = 'no-repeat';
        keyElement.style.backgroundPosition = 'top center';
        keyElement.style.backgroundSize = '100% 0%';
        void keyElement.offsetWidth;
        keyElement.style.transition = `background-size ${note.duration}s linear`;
        keyElement.style.backgroundSize = '100% 100%';
    }

    pauseCSSHitAnimations() {
        this.pausedHitAnimations = [];
        document.querySelectorAll('.piano-key').forEach(keyEl => {
            if (keyEl.style.transition.includes('background-size')) {
                const computedBS = getComputedStyle(keyEl).backgroundSize;
                const percent = parseFloat(computedBS.split(' ')[1]);
                const duration = parseFloat(keyEl.dataset.hitDuration);
                
                keyEl.style.transition = 'none';
                keyEl.style.backgroundSize = `100% ${percent}%`;
                
                if (percent > 0 && percent < 100 && duration > 0 && keyEl.dataset.note) {
                    this.pausedHitAnimations.push({
                        noteName: keyEl.dataset.note,
                        remainingTime: duration * (1 - percent / 100),
                    });
                }
            }
        });
    }

    resumeCSSHitAnimations() {
        this.pausedHitAnimations.forEach(({ noteName, remainingTime }) => {
            const keyEl = document.querySelector(`[data-note="${noteName}"]`);
            if (keyEl) {
                keyEl.style.transition = `background-size ${remainingTime}s linear`;
                void keyEl.offsetWidth;
                keyEl.style.backgroundSize = '100% 100%';
            }
        });
        this.pausedHitAnimations = [];
    }

    updateShiftKeyHighlight(currentNote, allFallingNotes) {
        if (!this.piano || !currentNote.played || currentNote.released) return;

        const noteOctave = parseInt(currentNote.name.match(/\d+$/)[0]);
        const mainOctave = this.piano.currentOctave;
        const isLeftShiftNote = noteOctave < mainOctave - 1;
        const isRightShiftNote = noteOctave > mainOctave + 2;

        const leftShiftKey = document.getElementById('left-shift-key');
        const rightShiftKey = document.getElementById('right-shift-key');

        if (leftShiftKey) {
            const needsLeftShift = allFallingNotes.some(n => n.played && !n.released && parseInt(n.name.match(/\d+$/)[0]) < mainOctave - 1);
            leftShiftKey.classList.toggle('active', needsLeftShift);
        }
        if (rightShiftKey) {
            const needsRightShift = allFallingNotes.some(n => n.played && !n.released && parseInt(n.name.match(/\d+$/)[0]) > mainOctave + 2);
            rightShiftKey.classList.toggle('active', needsRightShift);
        }
    }
}