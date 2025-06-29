import { Midi } from 'tone';
import * as Tone from 'tonejs';

export class MidiPlayer {
    constructor(piano) {
        this.piano = piano;
        this.midiData = null;
        this.isPlaying = false;
        this.currentTime = 0;
        this.startTime = 0;
        this.animationId = null;
        this.fallingNotes = [];
        this.scheduledNotes = new Set(); // Track scheduled notes to avoid duplicates
        this.activeNotesByFallingNote = new Map(); // Track which falling notes are actively playing
        this.nextNoteId = 0; // Unique ID counter for falling notes
        this.canvas = document.getElementById('falling-keys');
        this.ctx = this.canvas.getContext('2d');
        this.noteSpeed = 80; // pixels per second
        this.lookaheadTime = 5; // seconds to look ahead for notes
        this.fallTime = 5; // seconds for notes to fall from top to piano
        this.lastScheduleTime = 0; // Track last time we scheduled notes
        this.pausedTime = null;
        this.pausedHitAnimations = [];
        
        this.setupCanvas();
    }
    
    setupCanvas() {
        const visualizerWrapper = document.querySelector('.visualizer-wrapper');
        // Resize canvas to fit container
        const resizeCanvas = () => {
            const rect = visualizerWrapper.getBoundingClientRect();
            this.canvas.width = rect.width;
            this.canvas.height = rect.height;
            // No longer need to set a single hitLineY here.
        };
        
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
    }
    
    async loadMidi(file) {
        try {
            const arrayBuffer = await file.arrayBuffer();
            this.midiData = new Midi(arrayBuffer);
            console.log('MIDI loaded:', this.midiData);
            return true;
        } catch (error) {
            console.error('Error loading MIDI:', error);
            return false;
        }
    }
    
    play() {
        if (!this.midiData) return;
        if (this.isPlaying) return;
        // Resume from pause
        if (this.pausedTime != null) {
            this.isPlaying = true;
            // Resume audio context to continue sound
            if (Tone.context.state !== 'running') {
                if (typeof Tone.context.resume === 'function') {
                    Tone.context.resume();
                } else if (Tone.context.rawContext && typeof Tone.context.rawContext.resume === 'function') {
                    Tone.context.rawContext.resume();
                }
            }
            this.startTime = performance.now() - this.pausedTime * 1000;
            // Resume CSS hit animations
            this.resumeCSSHitAnimations();
            this.animate();
        } else {
            // Fresh start
            this.isPlaying = true;
            this.pausedTime = null;
            this.startTime = performance.now();
            this.currentTime = 0;
            this.fallingNotes = [];
            this.scheduledNotes.clear();
            this.activeNotesByFallingNote.clear();
            this.lastScheduleTime = 0;
            this.scheduleInitialNotes();
            this.animate();
        }
    }
    
    pause() {
        if (!this.isPlaying) return;
        this.isPlaying = false;
        // Record paused playback time
        this.pausedTime = this.currentTime;
        // Stop animation loop
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        // Pause CSS hit animations
        this.pauseCSSHitAnimations();
        // Suspend audio context to pause sound
        if (Tone.context.state === 'running') {
            if (typeof Tone.context.suspend === 'function') {
                Tone.context.suspend();
            } else if (Tone.context.rawContext && typeof Tone.context.rawContext.suspend === 'function') {
                Tone.context.rawContext.suspend();
            }
        }
    }
    
    stop() {
        this.isPlaying = false;
        this.pausedTime = null;
        this.currentTime = 0;
        this.fallingNotes = [];
        this.activeNotesByFallingNote.clear();
        
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Stop all playing notes
        for (const note of this.piano.activeKeys) {
            this.piano.stopNote(note);
        }
    }
    
    scheduleInitialNotes() {
        if (!this.midiData) return;
        
        // Get all notes from all tracks
        const allNotes = [];
        this.midiData.tracks.forEach(track => {
            track.notes.forEach(note => {
                allNotes.push({
                    name: note.name,
                    time: note.time,
                    duration: note.duration,
                    velocity: note.velocity
                });
            });
        });
        
        // Sort notes by time
        allNotes.sort((a, b) => a.time - b.time);
        
        // Schedule notes that should start falling now
        allNotes.forEach(note => {
            if (note.time <= this.fallTime) {
                this.createFallingNote(note);
                this.scheduledNotes.add(`${note.name}-${note.time}`);
            }
        });
    }
    
    scheduleNotes() {
        if (!this.midiData) return;
        
        // Only schedule new notes periodically to avoid performance issues
        if (this.currentTime - this.lastScheduleTime < 0.1) return;
        this.lastScheduleTime = this.currentTime;
        
        // Get all notes from all tracks
        const allNotes = [];
        this.midiData.tracks.forEach(track => {
            track.notes.forEach(note => {
                allNotes.push({
                    name: note.name,
                    time: note.time,
                    duration: note.duration,
                    velocity: note.velocity
                });
            });
        });
        
        // Schedule notes that should start falling soon
        allNotes.forEach(note => {
            const noteKey = `${note.name}-${note.time}`;
            const timeTillNote = note.time - this.currentTime;
            
            // Schedule note if it should start falling soon and hasn't been scheduled
            if (timeTillNote <= this.fallTime && timeTillNote > -0.1 && !this.scheduledNotes.has(noteKey)) {
                this.createFallingNote(note);
                this.scheduledNotes.add(noteKey);
            }
        });
    }
    
    createFallingNote(note) {
        const keyPosition = this.getKeyPosition(note.name);
        if (keyPosition === null) return;
        
        // Calculate note height based on duration
        const minHeight = 30;
        const maxHeight = 100;
        const durationHeight = Math.min(maxHeight, Math.max(minHeight, note.duration * 40));
        
        const fallingNote = {
            id: this.nextNoteId++, // Add unique ID
            name: note.name,
            x: keyPosition.x,
            y: 0, // Will be calculated in animate()
            width: keyPosition.width * 0.9, // Slightly smaller for better visual
            height: durationHeight,
            targetY: keyPosition.hitLineY - durationHeight, // Target for the top of the note
            time: note.time,
            duration: note.duration,
            velocity: note.velocity,
            isBlack: note.name.includes('#'),
            played: false,
            released: false,
            hitAnimationStarted: false // Track the new animation state
        };
        
        this.fallingNotes.push(fallingNote);
    }
    
    getKeyPosition(noteName) {
        // Extract note name and octave
        const noteMatch = noteName.match(/^([A-G]#?)(\d+)$/);
        if (!noteMatch) return null;
        
        const [, notePart, octaveStr] = noteMatch;
        const octave = parseInt(octaveStr);
        
        // Try to find a matching key in the current piano range
        let keyElement = document.querySelector(`[data-note="${noteName}"]`);
        
        if (!keyElement) return null;
        
        // Find the parent piano container to calculate relative positions correctly
        const pianoContainer = keyElement.closest('.piano-container');
        if (!pianoContainer) return null;

        const pianoContainerRect = pianoContainer.getBoundingClientRect();
        const keyRect = keyElement.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();

        const hitLineY = this.canvas.height - pianoContainerRect.height;
        
        // We calculate the position relative to the piano container itself, 
        // then add the container's offset from the canvas.
        const pianoContainerXInCanvas = pianoContainerRect.left - canvasRect.left;
        const keyXInPiano = keyRect.left - pianoContainerRect.left;

        return {
            x: pianoContainerXInCanvas + keyXInPiano,
            width: keyRect.width,
            hitLineY: hitLineY,
        };
    }
    
    animate() {
        if (!this.isPlaying) return;
        
        this.currentTime = (performance.now() - this.startTime) / 1000; // Use high-resolution timer
        
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Update and draw falling notes
        this.fallingNotes = this.fallingNotes.filter(note => {
            // Calculate y position based on current time for perfect sync
            const timeToHit = note.time - this.currentTime;
            
            // Note's bottom should hit the line, so its top is at targetY
            note.y = note.targetY - (timeToHit * this.noteSpeed);

            // Play note when it reaches the right time (not position)
            if (!note.played && this.currentTime >= note.time - 0.05) { // Small tolerance
                this.piano.playNote(note.name);
                note.played = true;
                this.activeNotesByFallingNote.set(note.id, note.name);
            }
            
            // When note hits the piano, start the fill animation
            if (note.played && !note.hitAnimationStarted) {
                this.startKeyHitAnimation(note);
                note.hitAnimationStarted = true;
            }

            // Also manage shift key highlighting for out-of-range notes
            this.updateShiftKeyHighlight(note.name);

            // Release note after duration with more generous timing tolerance
            if (note.played && !note.released && this.currentTime >= note.time + note.duration - 0.02) {
                if (this.activeNotesByFallingNote.has(note.id)) {
                    this.piano.stopNote(note.name);
                    this.activeNotesByFallingNote.delete(note.id);
                }
                note.released = true;
            }
            
            // Draw note only if it hasn't started the hit animation
            if (!note.hitAnimationStarted) {
                this.drawFallingNote(note);
            }
            
            // Remove note if it's far below the screen
            const shouldKeep = note.y < this.canvas.height + 50;
            
            // Clean up tracking if note is being removed
            if (!shouldKeep && this.activeNotesByFallingNote.has(note.id)) {
                this.piano.stopNote(note.name);
                this.activeNotesByFallingNote.delete(note.id);
            }
            
            return shouldKeep;
        });
        
        // Periodic cleanup to catch any stuck notes (every 30 frames)
        if (this.animationId % 30 === 0) {
            this.cleanupStuckNotes();
        }
        
        // Schedule new notes
        this.scheduleNotes();
        
        // Continue animation
        this.animationId = requestAnimationFrame(() => this.animate());
        
        // Check if song is finished
        if (this.midiData && this.currentTime > this.midiData.duration + 1) {
            this.stop();
            // After stopping, reactivate the play button.
            document.getElementById('play-btn').disabled = this.midiData === null;
            document.getElementById('stop-btn').disabled = true;
        }
    }
    
    updateShiftKeyHighlight(noteName) {
        if (!this.piano) return;

        const noteOctave = parseInt(noteName.match(/\d+$/)[0]);
        const mainOctave = this.piano.currentOctave;

        // Determine if note falls into a range that requires shift
        const isLeftShiftNote = noteOctave < mainOctave - 1;
        const isRightShiftNote = noteOctave > mainOctave + 2;

        const leftShiftKey = document.getElementById('left-shift-key');
        const rightShiftKey = document.getElementById('right-shift-key');

        if (leftShiftKey) {
            if (isLeftShiftNote) {
                leftShiftKey.classList.add('active');
            } else {
                // Only remove if no other note requires it
                const needsLeftShift = this.fallingNotes.some(n => n.played && !n.released && parseInt(n.name.match(/\d+$/)[0]) < mainOctave - 1);
                if (!needsLeftShift) {
                    leftShiftKey.classList.remove('active');
                }
            }
        }
        
        if (rightShiftKey) {
            if (isRightShiftNote) {
                rightShiftKey.classList.add('active');
            } else {
                const needsRightShift = this.fallingNotes.some(n => n.played && !n.released && parseInt(n.name.match(/\d+$/)[0]) > mainOctave + 2);
                 if (!needsRightShift) {
                    rightShiftKey.classList.remove('active');
                }
            }
        }
    }
    
    cleanupStuckNotes() {
        // Check for notes that should have been released but are still tracked
        const currentFallingNoteIds = new Set(this.fallingNotes.map(note => note.id));
        
        for (const [noteId, noteName] of this.activeNotesByFallingNote.entries()) {
            // If the falling note no longer exists, clean up its tracking
            if (!currentFallingNoteIds.has(noteId)) {
                this.piano.stopNote(noteName);
                this.activeNotesByFallingNote.delete(noteId);
            }
        }
        
        // Also check for notes that have exceeded their expected duration
        this.fallingNotes.forEach(note => {
            if (note.played && !note.released && 
                this.currentTime > note.time + note.duration + 0.5) { // Grace period
                if (this.activeNotesByFallingNote.has(note.id)) {
                    this.piano.stopNote(note.name);
                    this.activeNotesByFallingNote.delete(note.id);
                }
                note.released = true;
            }
        });
    }

    startKeyHitAnimation(note) {
        const keyElement = document.querySelector(`[data-note="${note.name}"]`);
        if (!keyElement) return;
        // Remember the animation duration for pause/resume
        keyElement.dataset.hitDuration = note.duration;
        // Determine gradient fill based on key type
        const gradient = note.isBlack
            ? 'linear-gradient(to bottom, #ff6b6b, #ee5a52)'
            : 'linear-gradient(to bottom, #4ecdc4, #44a08d)';
        // Set up gradient as background image, starting with zero height
        keyElement.style.backgroundImage = gradient;
        keyElement.style.backgroundRepeat = 'no-repeat';
        keyElement.style.backgroundPosition = 'top center';
        keyElement.style.backgroundSize = '100% 0%';
        // Force reflow for reliable transition
        void keyElement.offsetWidth;
        // Animate the background-size to fill height over note duration
        keyElement.style.transition = `background-size ${note.duration}s linear`;
        keyElement.style.backgroundSize = '100% 100%';
    }
    
    drawFallingNote(note) {
        this.ctx.save();
        
        // Calculate opacity based on whether note is active
        let alpha = 0.8;
        if (note.played && !note.released) {
            alpha = 1.0; // Full opacity while playing
        } else if (note.released) {
            alpha = 0.4; // Fade out after release
        }
        
        // Set colors with alpha
        if (note.isBlack) {
            this.ctx.fillStyle = `rgba(255, 107, 107, ${alpha})`;
            this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        } else {
            this.ctx.fillStyle = `rgba(78, 205, 196, ${alpha})`;
            this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        }
        
        this.ctx.lineWidth = 2;
        
        // Draw note rectangle
        this.ctx.fillRect(note.x, note.y, note.width, note.height);
        this.ctx.strokeRect(note.x, note.y, note.width, note.height);
        
        // Add note name text (smaller font for better fit)
        this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        this.ctx.font = '10px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(note.name, note.x + note.width / 2, note.y + 15);
        
        this.ctx.restore();
    }
    
    // Capture and freeze any ongoing key hit fill animations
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
                    // Freeze the CSS gradient fill at current percent
                    keyEl.style.transition = 'none';
                    keyEl.style.backgroundSize = `100% ${percent}%`;
                    // Record only if it's mid-animation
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
    
    // Resume any frozen key hit fill animations from where they left off
    resumeCSSHitAnimations() {
        if (!this.pausedHitAnimations || this.pausedHitAnimations.length === 0) return;
        this.pausedHitAnimations.forEach(({ noteName, remainingTime }) => {
            const keyEl = document.querySelector(`[data-note="${noteName}"]`);
            if (keyEl) {
                keyEl.style.transition = `background-size ${remainingTime}s linear`;
                // Force reflow to ensure transition restarts
                void keyEl.offsetWidth;
                keyEl.style.backgroundSize = '100% 100%';
            }
        });
        this.pausedHitAnimations = [];
    }
}