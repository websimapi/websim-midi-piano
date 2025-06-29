import { Midi } from 'tone';

export class MidiPlayer {
    constructor(piano) {
        this.piano = piano;
        this.midiData = null;
        this.isPlaying = false;
        this.currentTime = 0;
        this.startTime = 0;
        this.animationId = null;
        this.fallingNotes = [];
        this.canvas = document.getElementById('falling-keys');
        this.ctx = this.canvas.getContext('2d');
        this.noteSpeed = 100; // pixels per second
        this.lookaheadTime = 4; // seconds to look ahead for notes
        
        this.setupCanvas();
    }
    
    setupCanvas() {
        // Resize canvas to fit container
        const resizeCanvas = () => {
            const rect = this.canvas.getBoundingClientRect();
            this.canvas.width = rect.width;
            this.canvas.height = rect.height;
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
        if (!this.midiData || this.isPlaying) return;
        
        this.isPlaying = true;
        this.startTime = Date.now();
        this.currentTime = 0;
        this.fallingNotes = [];
        
        this.scheduleNotes();
        this.animate();
    }
    
    stop() {
        this.isPlaying = false;
        this.currentTime = 0;
        this.fallingNotes = [];
        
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
    
    scheduleNotes() {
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
        
        // Schedule notes for falling animation
        allNotes.forEach(note => {
            if (note.time >= this.currentTime && note.time <= this.currentTime + this.lookaheadTime) {
                this.createFallingNote(note);
            }
        });
    }
    
    createFallingNote(note) {
        const keyPosition = this.getKeyPosition(note.name);
        if (keyPosition === null) return;
        
        const fallingNote = {
            name: note.name,
            x: keyPosition.x,
            y: -50,
            width: keyPosition.width,
            height: 30,
            targetY: keyPosition.y,
            time: note.time,
            duration: note.duration,
            velocity: note.velocity,
            isBlack: note.name.includes('#'),
            played: false
        };
        
        this.fallingNotes.push(fallingNote);
    }
    
    getKeyPosition(noteName) {
        const keyElement = document.querySelector(`[data-note="${noteName}"]`);
        if (!keyElement) return null;
        
        const pianoRect = document.getElementById('piano').getBoundingClientRect();
        const keyRect = keyElement.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();
        
        return {
            x: (keyRect.left - pianoRect.left) * (this.canvas.width / pianoRect.width),
            y: this.canvas.height - 50,
            width: keyRect.width * (this.canvas.width / pianoRect.width),
            height: keyRect.height * 0.3
        };
    }
    
    animate() {
        if (!this.isPlaying) return;
        
        this.currentTime = (Date.now() - this.startTime) / 1000;
        
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Update and draw falling notes
        this.fallingNotes = this.fallingNotes.filter(note => {
            // Move note down
            note.y += this.noteSpeed * (1/60); // Assuming 60fps
            
            // Check if note should be played
            if (!note.played && note.y >= note.targetY - 30) {
                this.piano.playNoteForTime(note.name, note.duration);
                note.played = true;
            }
            
            // Draw note
            this.drawFallingNote(note);
            
            // Remove note if it's past the target
            return note.y < note.targetY + 50;
        });
        
        // Schedule new notes if needed
        if (this.currentTime % 0.1 < 0.016) { // Check every 100ms
            this.scheduleNotes();
        }
        
        // Continue animation
        this.animationId = requestAnimationFrame(() => this.animate());
        
        // Check if song is finished
        if (this.midiData && this.currentTime > this.midiData.duration) {
            this.stop();
        }
    }
    
    drawFallingNote(note) {
        this.ctx.save();
        
        // Set colors
        if (note.isBlack) {
            this.ctx.fillStyle = '#ff6b6b';
            this.ctx.strokeStyle = '#ffffff';
        } else {
            this.ctx.fillStyle = '#4ecdc4';
            this.ctx.strokeStyle = '#ffffff';
        }
        
        this.ctx.lineWidth = 2;
        
        // Draw note
        this.ctx.fillRect(note.x, note.y, note.width, note.height);
        this.ctx.strokeRect(note.x, note.y, note.width, note.height);
        
        // Add note name text
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(note.name, note.x + note.width / 2, note.y + note.height / 2 + 4);
        
        this.ctx.restore();
    }
}

