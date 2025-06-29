import { Midi } from 'tone';
import * as Tone from 'tonejs';
import { FallingNotesVisualizer } from './visualizer.js';

/**
 * MidiPlayer manages MIDI loading, playback, pause, stop, and passing note events to both
 * the Piano and the visualizer.
 */
export class MidiPlayer {
    constructor(piano) {
        this.piano = piano;
        this.midiData = null;
        this.isPlaying = false;
        this.currentTime = 0;
        this.startTime = 0;
        this.fallingNotes = [];
        this.scheduledNotes = new Set();
        this.activeNotesByFallingNote = new Map();
        this.nextNoteId = 0;
        this.lastScheduleTime = 0;
        this.pausedTime = null;
        this.pausedHitAnimations = [];

        // Visualizer handles canvas rendering and note scheduling
        this.visualizer = new FallingNotesVisualizer(
            this,
            piano,
            document.getElementById('falling-keys')
        );

        // Bind animation loop
        this.animationId = null;
        this.animate = this.animate.bind(this);
    }

    async loadMidi(file) {
        try {
            const arrayBuffer = await file.arrayBuffer();
            this.midiData = new Midi(arrayBuffer);
            return true;
        } catch (error) {
            console.error('Error loading MIDI:', error);
            return false;
        }
    }

    play() {
        if (!this.midiData) return;
        if (this.isPlaying) return;
        if (this.pausedTime != null) {
            this.isPlaying = true;
            this._resumeAudioContext();
            this.startTime = performance.now() - this.pausedTime * 1000;
            this.visualizer.resumeCSSHitAnimations();
            this.animate();
        } else {
            // Fresh start
            this.isPlaying = true;
            this.pausedTime = null;
            this.startTime = performance.now();
            this.currentTime = 0;
            this.fallingNotes = [];
            this.scheduledNotes.clear();
            this.activeNotesByFallingNote.clear();
            this.lastScheduleTime = 0;
            this.visualizer.reset();
            this.visualizer.scheduleInitialNotes(this.midiData, this.fallingNotes, this.scheduledNotes);
            this.animate();
        }
    }

    pause() {
        if (!this.isPlaying) return;
        this.isPlaying = false;
        this.pausedTime = this.currentTime;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        this.visualizer.pauseCSSHitAnimations();
        this._suspendAudioContext();
    }

    stop() {
        this.isPlaying = false;
        this.pausedTime = null;
        this.currentTime = 0;
        this.fallingNotes = [];
        this.activeNotesByFallingNote.clear();
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        this.visualizer.clear();
        for (const note of this.piano.activeKeys) {
            this.piano.stopNote(note);
        }
    }

    animate() {
        if (!this.isPlaying) return;
        this.currentTime = (performance.now() - this.startTime) / 1000;
        this.visualizer.updateAndDraw(
            this.midiData,
            this.fallingNotes,
            this.scheduledNotes,
            this.activeNotesByFallingNote,
            this.currentTime
        );
        this.animationId = requestAnimationFrame(this.animate);

        // If song is finished
        if (this.midiData && this.currentTime > this.midiData.duration + 1) {
            this.stop();
            document.getElementById('play-btn').disabled = this.midiData === null;
            document.getElementById('stop-btn').disabled = true;
        }
    }

    /* Utility: manage AudioContext state */
    _resumeAudioContext() {
        if (Tone.context.state !== 'running') {
            if (typeof Tone.context.resume === 'function') {
                Tone.context.resume();
            } else if (Tone.context.rawContext && typeof Tone.context.rawContext.resume === 'function') {
                Tone.context.rawContext.resume();
            }
        }
    }
    _suspendAudioContext() {
        if (Tone.context.state === 'running') {
            if (typeof Tone.context.suspend === 'function') {
                Tone.context.suspend();
            } else if (Tone.context.rawContext && typeof Tone.context.rawContext.suspend === 'function') {
                Tone.context.rawContext.suspend();
            }
        }
    }
}