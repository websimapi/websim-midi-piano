import { Midi } from 'tone';

export class MidiLoader {
    constructor() {
        this.midiData = null;
    }
    
    async loadMidi(file) {
        try {
            const arrayBuffer = await file.arrayBuffer();
            this.midiData = new Midi(arrayBuffer);

            const timeOffset = 5; // 5 seconds of silence at the beginning

            // Shift all notes
            this.midiData.tracks.forEach(track => {
                track.notes.forEach(note => {
                    note.time += timeOffset;
                });
            });

            // The duration is a getter and will be automatically recalculated
            // after shifting the notes. The following block caused the error.
            /*
            if (this.midiData.duration > 0) {
                this.midiData.duration += timeOffset;
            }
            */
            
            console.log('MIDI loaded and shifted by 5s:', this.midiData);
            return true;
        } catch (error) {
            console.error('Error loading MIDI:', error);
            return false;
        }
    }
    
    getAllNotes() {
        if (!this.midiData) return [];
        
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
        
        return allNotes.sort((a, b) => a.time - b.time);
    }
    
    getDuration() {
        return this.midiData ? this.midiData.duration : 0;
    }
}