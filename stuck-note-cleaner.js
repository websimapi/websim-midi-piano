export class StuckNoteCleaner {
    constructor(player) {
        this.player = player;
    }

    cleanup() {
        const activeIds = new Set(this.player.fallingNotes.map(n => n.id));
        for (const [id, name] of this.player.activeNotesByFallingNote.entries()) {
            if (!activeIds.has(id)) {
                this.player.piano.stopNote(name);
                this.player.activeNotesByFallingNote.delete(id);
            }
        }
        this.player.fallingNotes.forEach(note => {
            if (note.played && !note.released &&
                this.player.currentTime > note.time + note.duration + 0.5
            ) {
                if (this.player.activeNotesByFallingNote.has(note.id)) {
                    this.player.piano.stopNote(note.name);
                    this.player.activeNotesByFallingNote.delete(note.id);
                }
                note.released = true;
            }
        });
    }
}

