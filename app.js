import { Piano } from './piano.js';
import { MidiPlayer } from './midi-player.js';
import { KeyboardMapping } from './keyboard-mapping.js';

class App {
    constructor() {
        // Create keyboardMapping first, as Piano depends on it for initial render.
        this.keyboardMapping = new KeyboardMapping(null, null); // Create instance without dependencies first
        
        // Now create piano and midi player, providing the mapping instance
        this.piano = new Piano(this.keyboardMapping);
        this.midiPlayer = new MidiPlayer(this.piano);
        
        // Now that piano and midiPlayer exist, set them on the keyboardMapping instance
        this.keyboardMapping.piano = this.piano;
        this.keyboardMapping.midiPlayer = this.midiPlayer;

        // Render the UI for mapping now that all components are linked.
        this.keyboardMapping.renderMappingUI();
        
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
                    console.log('MIDI file loaded successfully');
                } else {
                    alert('Error loading MIDI file');
                }
            }
        });
        
        playBtn.addEventListener('click', () => {
            this.midiPlayer.play();
            playBtn.disabled = true;
            stopBtn.disabled = false;
        });
        
        stopBtn.addEventListener('click', () => {
            this.midiPlayer.stop();
            playBtn.disabled = false;
            stopBtn.disabled = true;
        });
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new App();
});