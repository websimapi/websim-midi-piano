export class NoteScheduler {
    constructor(midiData, fallTime) {
        this.midiData = midiData;
        this.fallTime = fallTime; 
        this.allNotes = this.getAllNotes();
        this.scheduledNotes = new Set();
        this.lastScheduleTime = -1;
    }

    getAllNotes() {
        const notes = [];
        this.midiData.tracks.forEach(track => {
            track.notes.forEach(note => {
                notes.push({
                    name: note.name,
                    time: note.time,
                    duration: note.duration,
                    velocity: note.velocity
                });
            });
        });
        notes.sort((a, b) => a.time - b.time);
        return notes;
    }

    getNotesToCreate(currentTime) {
        if (currentTime > 0 && currentTime - this.lastScheduleTime < 0.1) {
            return [];
        }
        this.lastScheduleTime = currentTime;

        const notesToCreate = [];
        this.allNotes.forEach(note => {
            const noteKey = `${note.name}-${note.time}`;
            const timeTillNote = note.time - currentTime;
            
            if (timeTillNote <= this.fallTime && timeTillNote > -0.1 && !this.scheduledNotes.has(noteKey)) {
                notesToCreate.push(note);
                this.scheduledNotes.add(noteKey);
            }
        });
        return notesToCreate;
    }
    
    reset() {
        this.scheduledNotes.clear();
        this.lastScheduleTime = -1;
    }
}