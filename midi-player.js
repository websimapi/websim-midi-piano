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
        this.scheduledNotes = new Set(); // Track scheduled notes to avoid duplicates
        this.canvas = document.getElementById('falling-keys');
        this.ctx = this.canvas.getContext('2d');
        this.noteSpeed = 80; // pixels per second
        this.lookaheadTime = 5; // seconds to look ahead for notes
        this.fallTime = 3; // seconds for notes to fall from top to piano
        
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
        this.scheduledNotes.clear(); // Clear scheduled notes tracking
        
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
            const noteKey = `${note.name}-${note.time}`;
            // Only schedule notes that are within lookahead time and haven't been scheduled
            if (note.time >= this.currentTime - this.fallTime && 
                note.time <= this.currentTime + this.lookaheadTime && 
                !this.scheduledNotes.has(noteKey)) {
                this.createFallingNote(note);
                this.scheduledNotes.add(noteKey);
            }
        });
    }
    
    createFallingNote(note) {
        const keyPosition = this.getKeyPosition(note.name);
        if (keyPosition === null) return;
        
        // Calculate note height based on duration (minimum 20px, scale with duration)
        const minHeight = 20;
        const durationHeight = Math.max(minHeight, note.duration * 50);
        
        // Calculate starting Y position so note arrives exactly on time
        const timeUntilPlay = note.time - this.currentTime;
        const startY = -(this.fallTime - timeUntilPlay) * this.noteSpeed;
        
        const fallingNote = {
            name: note.name,
            x: keyPosition.x,
            y: startY,
            width: keyPosition.width,
            height: durationHeight,
            targetY: keyPosition.y,
            time: note.time,
            duration: note.duration,
            velocity: note.velocity,
            isBlack: note.name.includes('#'),
            played: false,
            released: false
        };
        
        this.fallingNotes.push(fallingNote);
    }
    
    getKeyPosition(noteName) {
        // Try to find exact match first
        let keyElement = document.querySelector(`[data-note="${noteName}"]`);
        
        // If not found, try to find a key in the visible octaves
        if (!keyElement) {
            const noteWithoutOctave = noteName.replace(/\d+$/, '');
            const octaveNumber = parseInt(noteName.match(/\d+$/)?.[0] || '4');
            
            // Try adjacent octaves if the exact octave isn't visible
            for (let offset = 0; offset <= 2; offset++) {
                const testNote = `${noteWithoutOctave}${octaveNumber + offset}`;
                keyElement = document.querySelector(`[data-note="${testNote}"]`);
                if (keyElement) break;
                
                if (offset > 0) {
                    const testNoteLower = `${noteWithoutOctave}${octaveNumber - offset}`;
                    keyElement = document.querySelector(`[data-note="${testNoteLower}"]`);
                    if (keyElement) break;
                }
            }
        }
        
        if (!keyElement) return null;
        
        const pianoRect = document.getElementById('piano').getBoundingClientRect();
        const keyRect = keyElement.getBoundingClientRect();
        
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
            
            // Check if note should be played (when it reaches the piano keys)
            if (!note.played && this.currentTime >= note.time) {
                this.piano.playNote(note.name);
                note.played = true;
            }
            
            // Check if note should be released
            if (note.played && !note.released && this.currentTime >= note.time + note.duration) {
                this.piano.stopNote(note.name);
                note.released = true;
            }
            
            // Draw note
            this.drawFallingNote(note);
            
            // Remove note if it's well past the target and has been released
            return note.y < this.canvas.height + 100;
        });
        
        // Schedule new notes periodically
        if (Math.floor(this.currentTime * 10) % 2 === 0) { // Check every 200ms
            this.scheduleNotes();
        }
        
        // Continue animation
        this.animationId = requestAnimationFrame(() => this.animate());
        
        // Check if song is finished
        if (this.midiData && this.currentTime > this.midiData.duration + 2) {
            this.stop();
        }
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
}