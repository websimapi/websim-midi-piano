export class NoteScheduler {
    constructor(player) {
        this.player = player;
    }

    scheduleInitialNotes() {
        if (!this.player.midiData) return;
        const allNotes = [];
        this.player.midiData.tracks.forEach(track => {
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
            if (note.time <= this.player.fallTime) {
                this.createFallingNote(note);
                this.player.scheduledNotes.add(`${note.name}-${note.time}`);
            }
        });
    }

    scheduleNotes() {
        if (!this.player.midiData) return;
        if (this.player.currentTime - this.player.lastScheduleTime < 0.1) return;
        this.player.lastScheduleTime = this.player.currentTime;

        const allNotes = [];
        this.player.midiData.tracks.forEach(track => {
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
            const timeTillNote = note.time - this.player.currentTime;
            if (timeTillNote <= this.player.fallTime && timeTillNote > -0.1 && !this.player.scheduledNotes.has(noteKey)) {
                this.createFallingNote(note);
                this.player.scheduledNotes.add(noteKey);
            }
        });
    }

    createFallingNote(note) {
        const keyPosition = this.player.getKeyPosition(note.name);
        if (!keyPosition) return;
        const minHeight = 30;
        const maxHeight = 100;
        const durationHeight = Math.min(maxHeight, Math.max(minHeight, note.duration * 40));
        const fallingNote = {
            id: this.player.nextNoteId++,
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
        this.player.fallingNotes.push(fallingNote);
    }
}