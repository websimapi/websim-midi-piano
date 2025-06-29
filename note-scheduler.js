export class NoteScheduler {
    constructor(piano, canvas) {
        this.piano = piano;
        this.canvas = canvas;
        this.scheduledNotes = new Set();
        this.nextNoteId = 0;
        this.fallTime = 5; // seconds for notes to fall from top to piano
        this.noteSpeed = 80; // pixels per second
    }
    
    reset() {
        this.scheduledNotes.clear();
        this.nextNoteId = 0;
    }
    
    scheduleInitialNotes(allNotes) {
        // Schedule notes that should start falling now
        allNotes.forEach(note => {
            if (note.time <= this.fallTime) {
                this.createFallingNote(note);
                this.scheduledNotes.add(`${note.name}-${note.time}`);
            }
        });
    }
    
    scheduleNotes(allNotes, currentTime, lastScheduleTime) {
        // Only schedule new notes periodically to avoid performance issues
        if (currentTime - lastScheduleTime < 0.1) return lastScheduleTime;
        
        // Schedule notes that should start falling soon
        allNotes.forEach(note => {
            const noteKey = `${note.name}-${note.time}`;
            const timeTillNote = note.time - currentTime;
            
            // Schedule note if it should start falling soon and hasn't been scheduled
            if (timeTillNote <= this.fallTime && timeTillNote > -0.1 && !this.scheduledNotes.has(noteKey)) {
                this.createFallingNote(note);
                this.scheduledNotes.add(noteKey);
            }
        });
        
        return currentTime;
    }
    
    createFallingNote(note) {
        const keyPosition = this.getKeyPosition(note.name);
        if (keyPosition === null) return null;
        
        // Calculate note height based on duration
        const minHeight = 30;
        const maxHeight = 100;
        const durationHeight = Math.min(maxHeight, Math.max(minHeight, note.duration * 40));
        
        const fallingNote = {
            id: this.nextNoteId++,
            name: note.name,
            x: keyPosition.x,
            y: 0,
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
        };
        
        return fallingNote;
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
}