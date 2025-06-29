import { Piano } from './piano.js';
import { MidiPlayer } from './midi-player.js';

class App {
    constructor() {
        this.piano = new Piano();
        this.midiPlayer = new MidiPlayer(this.piano);
        
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        const midiFileInput = document.getElementById('midi-file');
        const playBtn = document.getElementById('play-btn');
        const stopBtn = document.getElementById('stop-btn');
        
        midiFileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file) {
                const success = await this.midiPlayer.loadMidi(file);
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