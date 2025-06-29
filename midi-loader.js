import { Midi } from 'tone';

export class MidiLoader {
    constructor() {
        this.midiData = null;
        this.allNotes = [];
    }
    
    async loadMidi(file, timeOffset = 5) {
        try {
            const arrayBuffer = await file.arrayBuffer();
            const midi = new Midi(arrayBuffer);
            this.midiData = midi;

            // Instead of modifying the original midi object, we'll create our own
            // array of note objects that we can modify.
            this.allNotes = [];
            midi.tracks.forEach(track => {
                track.notes.forEach(note => {
                    this.allNotes.push({
                        name: note.name,
                        time: note.time + timeOffset, // Apply offset here
                        duration: note.duration,
                        velocity: note.velocity
                    });
                });
            });

            this.allNotes.sort((a, b) => a.time - b.time);

            console.log(`MIDI loaded and notes shifted by ${timeOffset}s.`);
            return true;
        } catch (error) {
            console.error('Error loading MIDI:', error);
            this.midiData = null;
            this.allNotes = [];
            return false;
        }
    }
    
    getAllNotes() {
        return this.allNotes;
    }
    
    getDuration() {
        return this.midiData ? this.midiData.duration : 0;
    }
}