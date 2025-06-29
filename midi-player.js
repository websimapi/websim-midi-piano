import { Midi } from 'tone';
import * as Tone from 'tonejs';
import { NoteScheduler } from './note-scheduler.js';
import { CanvasRenderer } from './canvas-renderer.js';
import { CSSAnimationManager } from './css-animation-manager.js';
import { ShiftKeyHighlighter } from './shift-key-highlighter.js';
import { StuckNoteCleaner } from './stuck-note-cleaner.js';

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
        
        // Initialize sub-modules
        this.canvasRenderer = new CanvasRenderer(this);
        this.noteScheduler = new NoteScheduler(this);
        this.cssAnimationManager = new CSSAnimationManager(this);
        this.shiftKeyHighlighter = new ShiftKeyHighlighter(this);
        this.stuckNoteCleaner = new StuckNoteCleaner(this);
        this.frameCount = 0;
        
        this.canvasRenderer.setupCanvas();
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

    // Delegate to CanvasRenderer so NoteScheduler can fetch key positions
    getKeyPosition(noteName) {
        return this.canvasRenderer.getKeyPosition(noteName);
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
            this.cssAnimationManager.resumeCSSHitAnimations();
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
            this.noteScheduler.scheduleInitialNotes();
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
        this.cssAnimationManager.pauseCSSHitAnimations();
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
        this.canvasRenderer.clear();
        
        // Stop all playing notes
        for (const note of this.piano.activeKeys) {
            this.piano.stopNote(note);
        }
    }
    
    animate() {
        if (!this.isPlaying) return;
        
        this.currentTime = (performance.now() - this.startTime) / 1000; // Use high-resolution timer
        
        this.fallingNotes = this.fallingNotes.filter(note => {
            // Remove falling-note entry as soon as its play/release cycle (hit animation) finishes
            if (note.released) {
                return false;
            }
            // Calculate y position based on current time for perfect sync
            const timeToHit = note.time - this.currentTime;
            
            // Note's bottom should hit the line, so its top is at targetY
            note.y = note.targetY - (timeToHit * this.noteSpeed);

            // Play note when it reaches the right time (not position)
            if (!note.played && this.currentTime >= note.time - 0.05) {
                this.piano.playNote(note.name);
                note.played = true;
                this.activeNotesByFallingNote.set(note.id, note.name);
            }
            
            // When note hits the piano, start the fill animation
            if (note.played && !note.hitAnimationStarted) {
                this.cssAnimationManager.startKeyHitAnimation(note);
                note.hitAnimationStarted = true;
            }

            // Also manage shift key highlighting for out-of-range notes
            this.shiftKeyHighlighter.update(note.name);

            // Release note after duration with more generous timing tolerance
            if (note.played && !note.released && this.currentTime >= note.time + note.duration - 0.02) {
                if (this.activeNotesByFallingNote.has(note.id)) {
                    this.piano.stopNote(note.name);
                    this.activeNotesByFallingNote.delete(note.id);
                }
                note.released = true;
            }

            // Draw note (always) so it passes under the piano keys
            this.canvasRenderer.draw(note);

            // Remove note if it's far below the screen
            const shouldKeep = note.y < this.canvas.height + 50;
            if (!shouldKeep && this.activeNotesByFallingNote.has(note.id)) {
                this.piano.stopNote(note.name);
                this.activeNotesByFallingNote.delete(note.id);
            }
            
            return shouldKeep;
        });
        
        this.frameCount++;
        if (this.frameCount % 30 === 0) {
            this.stuckNoteCleaner.cleanup();
        }
        
        this.noteScheduler.scheduleNotes();
        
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
}