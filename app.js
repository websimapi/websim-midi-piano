import { Piano } from './piano.js';
import { MidiLoader } from './midi-loader.js';
import { MidiPlayer } from './midi-player.js';

class App {
    constructor() {
        this.piano = new Piano();
        this.midiPlayer = null; // Will be initialized after MIDI is loaded
        
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        const midiFileInput = document.getElementById('midi-file');
        const playBtn = document.getElementById('play-btn');
        const stopBtn = document.getElementById('stop-btn');
        
        midiFileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file) {
                const midiData = await MidiLoader.load(file);
                if (midiData) {
                    // If a player exists, stop it before creating a new one
                    if (this.midiPlayer) {
                        this.midiPlayer.stop();
                    }
                    this.midiPlayer = new MidiPlayer(this.piano, midiData);
                    playBtn.disabled = false;
                    playBtn.textContent = 'Play';
                    stopBtn.disabled = true;
                    console.log('MIDI file loaded successfully');
                } else {
                    alert('Error loading MIDI file');
                    playBtn.disabled = true;
                    stopBtn.disabled = true;
                }
            }
        });
        
        playBtn.addEventListener('click', () => {
            if (!this.midiPlayer) return;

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
            if (!this.midiPlayer) return;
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