import * as Tone from 'tonejs';
import { MidiLoader } from './midi-loader.js';
import { NoteScheduler } from './note-scheduler.js';
import { FallingNotesRenderer } from './falling-notes-renderer.js';
import { KeyHitAnimator } from './key-hit-animator.js';

export class MidiPlayer {
    constructor(piano) {
        this.piano = piano;
        this.isPlaying = false;
        this.currentTime = 0;
        this.startTime = 0;
        this.animationId = null;
        this.fallingNotes = [];
        this.activeNotesByFallingNote = new Map(); // Track which falling notes are actively playing
        this.lookaheadTime = 5; // seconds to look ahead for notes
        this.lastScheduleTime = 0; // Track last time we scheduled notes
        this.pausedTime = null;
        
        // Initialize components
        this.canvas = document.getElementById('falling-keys');
        this.midiLoader = new MidiLoader();
        this.noteScheduler = new NoteScheduler(piano, this.canvas);
        this.renderer = new FallingNotesRenderer(this.canvas);
        this.keyAnimator = new KeyHitAnimator();
    }
    
    async loadMidi(file) {
        return await this.midiLoader.loadMidi(file);
    }
    
    play() {
        if (!this.midiLoader.hasMidiData()) return;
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
            this.keyAnimator.resumeCSSHitAnimations();
            this.animate();
        } else {
            // Fresh start
            this.isPlaying = true;
            this.pausedTime = null;
            this.startTime = performance.now();
            this.currentTime = 0;
            this.fallingNotes = [];
            this.noteScheduler.reset();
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
        this.keyAnimator.pauseCSSHitAnimations();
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
        this.renderer.clearCanvas();
        
        // Stop all playing notes
        for (const note of this.piano.activeKeys) {
            this.piano.stopNote(note);
        }
    }
    
    scheduleInitialNotes() {
        if (!this.midiLoader.hasMidiData()) return;
        
        const allNotes = this.midiLoader.getAllNotes();
        
        // Schedule notes that should start falling now
        allNotes.forEach(note => {
            if (note.time <= this.noteScheduler.fallTime) {
                const fallingNote = this.noteScheduler.createFallingNote(note);
                if (fallingNote) {
                    this.fallingNotes.push(fallingNote);
                }
            }
        });
    }
    
    scheduleNotes() {
        if (!this.midiLoader.hasMidiData()) return;
        
        // Only schedule new notes periodically to avoid performance issues
        if (this.currentTime - this.lastScheduleTime < 0.1) return;
        this.lastScheduleTime = this.currentTime;
        
        const allNotes = this.midiLoader.getAllNotes();
        this.lastScheduleTime = this.noteScheduler.scheduleNotes(allNotes, this.currentTime, this.lastScheduleTime);
        
        // Add newly created notes to our falling notes array
        allNotes.forEach(note => {
            const noteKey = `${note.name}-${note.time}`;
            const timeTillNote = note.time - this.currentTime;
            
            if (timeTillNote <= this.noteScheduler.fallTime && timeTillNote > -0.1 && 
                this.noteScheduler.scheduledNotes.has(noteKey) &&
                !this.fallingNotes.some(fn => fn.name === note.name && fn.time === note.time)) {
                const fallingNote = this.noteScheduler.createFallingNote(note);
                if (fallingNote) {
                    this.fallingNotes.push(fallingNote);
                }
            }
        });
    }
    
    animate() {
        if (!this.isPlaying) return;
        
        this.currentTime = (performance.now() - this.startTime) / 1000; // Use high-resolution timer
        
        // Clear canvas
        this.renderer.clearCanvas();
        
        // Update and draw falling notes
        this.fallingNotes = this.fallingNotes.filter(note => {
            // Remove falling-note entry as soon as its play/release cycle (hit animation) finishes
            if (note.released) {
                return false;
            }
            // Calculate y position based on current time for perfect sync
            const timeToHit = note.time - this.currentTime;
            
            // Note's bottom should hit the line, so its top is at targetY
            note.y = note.targetY - (timeToHit * this.noteScheduler.noteSpeed);

            // Play note when it reaches the right time (not position)
            if (!note.played && this.currentTime >= note.time - 0.05) {
                this.piano.playNote(note.name);
                note.played = true;
                this.activeNotesByFallingNote.set(note.id, note.name);
            }
            
            // When note hits the piano, start the fill animation
            if (note.played && !note.hitAnimationStarted) {
                this.keyAnimator.startKeyHitAnimation(note);
                note.hitAnimationStarted = true;
            }

            // Also manage shift key highlighting for out-of-range notes
            this.renderer.updateShiftKeyHighlight(this.piano, this.fallingNotes, note.name);

            // Release note after duration with more generous timing tolerance
            if (note.played && !note.released && this.currentTime >= note.time + note.duration - 0.02) {
                if (this.activeNotesByFallingNote.has(note.id)) {
                    this.piano.stopNote(note.name);
                    this.activeNotesByFallingNote.delete(note.id);
                }
                note.released = true;
            }

            // Draw note (always) so it passes under the piano keys
            this.renderer.drawFallingNote(note);

            // Remove note if it's far below the screen
            const shouldKeep = note.y < this.canvas.height + 50;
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
        if (this.midiLoader.hasMidiData() && this.currentTime > this.midiLoader.getDuration() + 1) {
            this.stop();
            // After stopping, reactivate the play button.
            document.getElementById('play-btn').disabled = !this.midiLoader.hasMidiData();
            document.getElementById('stop-btn').disabled = true;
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
}