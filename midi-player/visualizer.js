// FallingNotesVisualizer deals with rendering the note-fall visualization on canvas,
// mapping MIDI notes to piano keys, managing falling note animations, and controlling CSS fills.
export class FallingNotesVisualizer {
    constructor(midiPlayer, piano, canvas) {
        this.midiPlayer = midiPlayer;
        this.piano = piano;
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.noteSpeed = 80;
        this.fallTime = 5;
        this.lookaheadTime = 5;
        this.setupCanvas();

        // Keep temporarily paused hit CSS animations for resume
        this.pausedHitAnimations = [];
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

    reset() {
        this.clear();
        this.pausedHitAnimations = [];
    }

    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    scheduleInitialNotes(midiData, fallingNotes, scheduledNotes) {
        if (!midiData) return;
        const allNotes = [];
        midiData.tracks.forEach(track => {
            track.notes.forEach(note => {
                allNotes.push({
                    name: note.name,
                    time: note.time,
                    duration: note.duration,
                    velocity: note.velocity
                });
            });
        });
        allNotes.sort((a, b) => a.time - b.time);
        allNotes.forEach(note => {
            if (note.time <= this.fallTime) {
                this.createFallingNote(note, fallingNotes, scheduledNotes);
                scheduledNotes.add(`${note.name}-${note.time}`);
            }
        });
    }

    scheduleNotes(midiData, fallingNotes, scheduledNotes, currentTime, lastScheduleTime, nextNoteId) {
        if (!midiData) return;
        if (currentTime - lastScheduleTime < 0.1) return;
        const allNotes = [];
        midiData.tracks.forEach(track => {
            track.notes.forEach(note => {
                allNotes.push({
                    name: note.name,
                    time: note.time,
                    duration: note.duration,
                    velocity: note.velocity
                });
            });
        });

        allNotes.forEach(note => {
            const noteKey = `${note.name}-${note.time}`;
            const timeTillNote = note.time - currentTime;
            if (timeTillNote <= this.fallTime && timeTillNote > -0.1 && !scheduledNotes.has(noteKey)) {
                this.createFallingNote(note, fallingNotes, scheduledNotes, nextNoteId);
                scheduledNotes.add(noteKey);
            }
        });
    }

    createFallingNote(note, fallingNotes, scheduledNotes, nextNoteId) {
        const keyPosition = this.getKeyPosition(note.name);
        if (keyPosition === null) return;
        const minHeight = 30;
        const maxHeight = 100;
        const durationHeight = Math.min(maxHeight, Math.max(minHeight, note.duration * 40));
        // nextNoteId handled by midiPlayer
        const id = this.midiPlayer.nextNoteId !== undefined ? this.midiPlayer.nextNoteId++ : Date.now() + Math.random();
        fallingNotes.push({
            id,
            name: note.name,
            x: keyPosition.x,
            y: 0, // will be set in drawing
            width: keyPosition.width * 0.9,
            height: durationHeight,
            targetY: keyPosition.hitLineY - durationHeight,
            time: note.time,
            duration: note.duration,
            velocity: note.velocity,
            isBlack: note.name.includes('#'),
            played: false,
            released: false,
            hitAnimationStarted: false
        });
    }

    getKeyPosition(noteName) {
        const noteMatch = noteName.match(/^([A-G]#?)(\d+)$/);
        if (!noteMatch) return null;
        const [, , octaveStr] = noteMatch;
        let keyElement = document.querySelector(`[data-note="${noteName}"]`);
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

    updateAndDraw(
        midiData,
        fallingNotes,
        scheduledNotes,
        activeNotesByFallingNote,
        currentTime
    ) {
        // Main update and draw loop for notes
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        let animationId = this.midiPlayer.animationId || 0;
        fallingNotes = fallingNotes.filter(note => {
            if (note.released) return false;
            const timeToHit = note.time - currentTime;
            note.y = note.targetY - (timeToHit * this.noteSpeed);
            if (!note.played && currentTime >= note.time - 0.05) {
                this.piano.playNote(note.name);
                note.played = true;
                activeNotesByFallingNote.set(note.id, note.name);
            }
            if (note.played && !note.hitAnimationStarted) {
                this.startKeyHitAnimation(note);
                note.hitAnimationStarted = true;
            }
            this.updateShiftKeyHighlight(note.name, fallingNotes);
            if (note.played && !note.released && currentTime >= note.time + note.duration - 0.02) {
                if (activeNotesByFallingNote.has(note.id)) {
                    this.piano.stopNote(note.name);
                    activeNotesByFallingNote.delete(note.id);
                }
                note.released = true;
            }
            this.drawFallingNote(note);
            const shouldKeep = note.y < this.canvas.height + 50;
            if (!shouldKeep && activeNotesByFallingNote.has(note.id)) {
                this.piano.stopNote(note.name);
                activeNotesByFallingNote.delete(note.id);
            }
            return shouldKeep;
        });
        // Periodically cleanup stuck notes
        if (animationId % 30 === 0) {
            this.cleanupStuckNotes(fallingNotes, activeNotesByFallingNote, currentTime);
        }
        this.midiPlayer.fallingNotes = fallingNotes;
        // Also handle new note scheduling
        this.scheduleNotes(
            midiData,
            fallingNotes,
            scheduledNotes,
            currentTime,
            this.midiPlayer.lastScheduleTime,
            this.midiPlayer.nextNoteId
        );
        this.midiPlayer.lastScheduleTime = currentTime;
    }

    updateShiftKeyHighlight(noteName, fallingNotes) {
        if (!this.piano) return;
        const noteOctave = parseInt(noteName.match(/\d+$/)[0]);
        const mainOctave = this.piano.currentOctave;
        const isLeftShiftNote = noteOctave < mainOctave - 1;
        const isRightShiftNote = noteOctave > mainOctave + 2;
        const leftShiftKey = document.getElementById('left-shift-key');
        const rightShiftKey = document.getElementById('right-shift-key');
        if (leftShiftKey) {
            if (isLeftShiftNote) {
                leftShiftKey.classList.add('active');
            } else {
                const needsLeftShift = fallingNotes.some(n => n.played && !n.released && parseInt(n.name.match(/\d+$/)[0]) < mainOctave - 1);
                if (!needsLeftShift) {
                    leftShiftKey.classList.remove('active');
                }
            }
        }
        if (rightShiftKey) {
            if (isRightShiftNote) {
                rightShiftKey.classList.add('active');
            } else {
                const needsRightShift = fallingNotes.some(n => n.played && !n.released && parseInt(n.name.match(/\d+$/)[0]) > mainOctave + 2);
                if (!needsRightShift) {
                    rightShiftKey.classList.remove('active');
                }
            }
        }
    }

    cleanupStuckNotes(fallingNotes, activeNotesByFallingNote, currentTime) {
        const currentFallingNoteIds = new Set(fallingNotes.map(note => note.id));
        for (const [noteId, noteName] of activeNotesByFallingNote.entries()) {
            if (!currentFallingNoteIds.has(noteId)) {
                this.piano.stopNote(noteName);
                activeNotesByFallingNote.delete(noteId);
            }
        }
        fallingNotes.forEach(note => {
            if (note.played && !note.released && currentTime > note.time + note.duration + 0.5) {
                if (activeNotesByFallingNote.has(note.id)) {
                    this.piano.stopNote(note.name);
                    activeNotesByFallingNote.delete(note.id);
                }
                note.released = true;
            }
        });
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

    drawFallingNote(note) {
        this.ctx.save();
        let alpha = 0.8;
        if (note.played && !note.released) {
            alpha = 1.0;
        } else if (note.released) {
            alpha = 0.4;
        }
        if (note.isBlack) {
            this.ctx.fillStyle = `rgba(255, 107, 107, ${alpha})`;
            this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        } else {
            this.ctx.fillStyle = `rgba(78, 205, 196, ${alpha})`;
            this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        }
        this.ctx.lineWidth = 2;
        this.ctx.fillRect(note.x, note.y, note.width, note.height);
        this.ctx.strokeRect(note.x, note.y, note.width, note.height);

        this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        this.ctx.font = '10px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(note.name, note.x + note.width / 2, note.y + 15);
        this.ctx.restore();
    }

    pauseCSSHitAnimations() {
        this.pausedHitAnimations = [];
        document.querySelectorAll('.piano-key').forEach(keyEl => {
            const transition = keyEl.style.transition;
            if (transition && transition.includes('background-size')) {
                const computedBS = getComputedStyle(keyEl).backgroundSize;
                const parts = computedBS.split(' ');
                if (parts.length >= 2) {
                    let percent = 0;
                    const heightPart = parts[1];
                    if (heightPart.endsWith('%')) {
                        percent = parseFloat(heightPart);
                    }
                    const duration = keyEl.dataset.hitDuration
                        ? parseFloat(keyEl.dataset.hitDuration)
                        : (() => {
                            const m = transition.match(/background-size\s+([\d.]+)s/);
                            return m ? parseFloat(m[1]) : 0;
                        })();
                    keyEl.style.transition = 'none';
                    keyEl.style.backgroundSize = `100% ${percent}%`;
                    if (percent > 0 && percent < 100 && duration > 0 && keyEl.dataset.note) {
                        this.pausedHitAnimations.push({
                            noteName: keyEl.dataset.note,
                            remainingTime: duration * (1 - percent / 100),
                        });
                    }
                }
            }
        });
    }

    resumeCSSHitAnimations() {
        if (!this.pausedHitAnimations || this.pausedHitAnimations.length === 0) return;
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
}