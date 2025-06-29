import { Piano } from './piano.js';
import { MidiPlayer } from './midi-player.js';

class App {
    constructor() {
        this.piano = new Piano();
        // The piano needs to be rendered before other components that depend on its layout
        this.piano.onPianoRendered = () => {
            this.midiPlayer = new MidiPlayer(this.piano);
        };
        
        this.setupEventListeners();
        this.piano.initializePiano(); // This will trigger the rendering and midiPlayer initialization
    }
    
    setupEventListeners() {
        const midiFileInput = document.getElementById('midi-file');
        const playBtn = document.getElementById('play-btn');
        const stopBtn = document.getElementById('stop-btn');
        const delaySlider = document.getElementById('midi-delay');
        const delayValueSpan = document.getElementById('delay-value');
        
        delaySlider.addEventListener('input', () => {
            const newDelay = parseFloat(delaySlider.value);
            delayValueSpan.textContent = newDelay;
            // Update the midi player with the new delay if a file is loaded
            if (this.midiPlayer) {
                this.midiPlayer.updateMidiDelay(newDelay);
            }
        });

        midiFileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file) {
                const timeOffset = parseFloat(delaySlider.value);
                const success = await this.midiPlayer.loadMidi(file, timeOffset);
                if (success) {
                    playBtn.disabled = false;
                    playBtn.textContent = 'Play';
                    console.log('MIDI file loaded successfully');
                } else {
                    alert('Error loading MIDI file');
                }
            }
        });
        
        playBtn.addEventListener('click', () => {
            if (this.midiPlayer.isPlaying) {
                this.midiPlayer.pause();
                playBtn.textContent = 'Play';
                stopBtn.disabled = false;
            } else {
                this.midiPlayer.play();
                playBtn.textContent = 'Pause';
                playBtn.disabled = false;
                stopBtn.disabled = false;
            }
        });
        
        stopBtn.addEventListener('click', () => {
            this.midiPlayer.stop();
            playBtn.disabled = false;
            stopBtn.disabled = true;
            playBtn.textContent = 'Play';
        });
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new App();
});