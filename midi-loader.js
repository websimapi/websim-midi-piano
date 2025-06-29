import { Midi } from 'tone';

export class MidiLoader {
    constructor() {
        this.midiData = null;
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
    
    hasMidiData() {
        return this.midiData !== null;
    }
}

