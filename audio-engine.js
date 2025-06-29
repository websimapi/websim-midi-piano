import * as Tone from 'tonejs';

export class AudioEngine {
    constructor() {
        this.synth = new Tone.PolySynth(Tone.Synth).toDestination();
        this.activeKeys = new Set();
    }

    async initializeAudio() {
        if (Tone.context.state !== 'running') {
            await Tone.context.resume();
        }
    }

    playNote(note) {
        if (!this.activeKeys.has(note)) {
            this.activeKeys.add(note);
            this.synth.triggerAttack(note);
            return true;
        }
        return false;
    }

    stopNote(note) {
        if (this.activeKeys.has(note)) {
            this.activeKeys.delete(note);
            this.synth.triggerRelease(note);
            return true;
        }
        return false;
    }

    stopAllNotes() {
        for (const note of this.activeKeys) {
            this.synth.triggerRelease(note);
        }
        this.activeKeys.clear();
    }

    getActiveKeys() {
        return new Set(this.activeKeys);
    }
}

