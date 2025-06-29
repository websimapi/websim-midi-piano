import * as Tone from 'tonejs';
import { NoteScheduler } from './note-scheduler.js';
import { NoteVisualizer } from './note-visualizer.js';

export class MidiPlayer {
    constructor(piano, midiData) {
        this.piano = piano;
        this.midiData = midiData;
        
        this.isPlaying = false;
        this.currentTime = 0;
        this.startTime = 0;
        this.pausedTime = null;
        this.animationId = null;

        this.fallingNotes = [];
        this.activeNotesByFallingNote = new Map(); // Track which falling notes are actively playing

        const canvas = document.getElementById('falling-keys');
        this.visualizer = new NoteVisualizer(canvas, this.piano);
        this.scheduler = new NoteScheduler(this.midiData, this.visualizer.fallTime);
    }
    
    play() {
        if (!this.midiData || this.isPlaying) return;

        this.isPlaying = true;
        
        if (this.pausedTime !== null) { // Resuming from pause
            if (Tone.context.state !== 'running') {
                 Tone.context.resume();
            }
            this.startTime = performance.now() - this.pausedTime * 1000;
            this.visualizer.resumeCSSHitAnimations();
        } else { // Starting fresh
            this.resetPlayback();
            const initialNotes = this.scheduler.getNotesToCreate(this.currentTime);
            initialNotes.forEach(note => this.createFallingNote(note));
        }

        this.pausedTime = null;
        this.animate();
    }
    
    pause() {
        if (!this.isPlaying) return;
        this.isPlaying = false;
        this.pausedTime = this.currentTime;

        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }

        this.visualizer.pauseCSSHitAnimations();
        if (Tone.context.state === 'running') {
            Tone.context.suspend();
        }
    }
    
    stop() {
        this.isPlaying = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }

        this.visualizer.clearCanvas();
        
        // Stop all playing notes
        for (const note of this.piano.activeKeys) {
            this.piano.stopNote(note);
        }
        
        this.resetPlayback();
    }

    resetPlayback() {
        this.pausedTime = null;
        this.currentTime = 0;
        this.startTime = performance.now();
        this.fallingNotes = [];
        this.activeNotesByFallingNote.clear();
        this.scheduler.reset();
    }

    createFallingNote(noteData) {
        const fallingNote = this.visualizer.createFallingNote(noteData);
        if (fallingNote) {
            this.fallingNotes.push(fallingNote);
        }
    }
    
    animate() {
        if (!this.isPlaying) return;
        
        this.currentTime = (performance.now() - this.startTime) / 1000;
        
        this.visualizer.drawFallingNotes(this.fallingNotes, this.currentTime);

        // Update and filter notes
        this.fallingNotes = this.fallingNotes.filter(note => {
            if (note.released) return false;

            // Play note when it's time
            if (!note.played && this.currentTime >= note.time - 0.05) {
                this.piano.playNote(note.name);
                note.played = true;
                this.activeNotesByFallingNote.set(note.id, note.name);
                if (!note.hitAnimationStarted) {
                    this.visualizer.startKeyHitAnimation(note);
                    note.hitAnimationStarted = true;
                }
            }

            this.visualizer.updateShiftKeyHighlight(note, this.fallingNotes);

            // Release note after its duration
            if (note.played && !note.released && this.currentTime >= note.time + note.duration - 0.02) {
                if (this.activeNotesByFallingNote.has(note.id)) {
                    this.piano.stopNote(note.name);
                    this.activeNotesByFallingNote.delete(note.id);
                }
                note.released = true;
            }
            
            // Remove note if it's far below the screen
            const shouldKeep = note.y < this.visualizer.canvas.height + 50;
            if (!shouldKeep && this.activeNotesByFallingNote.has(note.id)) {
                this.piano.stopNote(note.name);
                this.activeNotesByFallingNote.delete(note.id);
            }
            
            return shouldKeep;
        });
        
        if (this.animationId % 30 === 0) {
            this.cleanupStuckNotes();
        }
        
        // Schedule new notes to fall
        const newNotes = this.scheduler.getNotesToCreate(this.currentTime);
        newNotes.forEach(note => this.createFallingNote(note));
        
        this.animationId = requestAnimationFrame(() => this.animate());
        
        // Check for song completion
        if (this.midiData && this.currentTime > this.midiData.duration + 2) {
            this.stop();
            document.getElementById('play-btn').disabled = false;
            document.getElementById('stop-btn').disabled = true;
            document.getElementById('play-btn').textContent = 'Play';
        }
    }
    
    cleanupStuckNotes() {
        const currentFallingNoteIds = new Set(this.fallingNotes.map(note => note.id));
        for (const [noteId, noteName] of this.activeNotesByFallingNote.entries()) {
            if (!currentFallingNoteIds.has(noteId)) {
                this.piano.stopNote(noteName);
                this.activeNotesByFallingNote.delete(noteId);
            }
        }
        
        this.fallingNotes.forEach(note => {
            if (note.played && !note.released && this.currentTime > note.time + note.duration + 0.5) {
                if (this.activeNotesByFallingNote.has(note.id)) {
                    this.piano.stopNote(note.name);
                    this.activeNotesByFallingNote.delete(note.id);
                }
                note.released = true;
            }
        });
    }
}