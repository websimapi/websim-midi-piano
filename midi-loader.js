import { Midi } from 'tone';

export class MidiLoader {
    static async load(file) {
        try {
            const arrayBuffer = await file.arrayBuffer();
            const midiData = new Midi(arrayBuffer);
            return midiData;
        } catch (error) {
            console.error('Error loading MIDI:', error);
            return null;
        }
    }
}

