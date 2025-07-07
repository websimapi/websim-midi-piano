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
        const synthTypeSelect = document.getElementById('synth-type');
        
        delaySlider.addEventListener('input', () => {
            const newDelay = parseFloat(delaySlider.value);
            delayValueSpan.textContent = newDelay;
            // Update the midi player with the new delay if a file is loaded
            if (this.midiPlayer && this.midiPlayer.midiLoader.midiData) {
                const trackInfo = this.midiPlayer.updateMidiDelay(newDelay);
                this.updateTrackControls(trackInfo);
            }
        });

        midiFileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file) {
                // When a new file is loaded, ensure the current instrument is ready
                await this.piano.ensureSynthReady();
                const timeOffset = parseFloat(delaySlider.value);
                const trackInfo = await this.midiPlayer.loadMidi(file, timeOffset);
                if (trackInfo) {
                    playBtn.disabled = false;
                    playBtn.textContent = 'Play';
                    this.updateTrackControls(trackInfo);
                    console.log('MIDI file loaded successfully');
                } else {
                    alert('Error loading MIDI file');
                    this.updateTrackControls([]); // Clear controls on error
                }
            }
        });
        
        playBtn.addEventListener('click', async () => {
            // Ensure instrument is loaded before playing
            await this.piano.ensureSynthReady();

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

        this.piano.onSynthLoading = (isLoading) => {
            if (isLoading) {
                synthTypeSelect.disabled = true;
                synthTypeSelect.classList.add('loading');
                if (!this.midiPlayer?.isPlaying) {
                    playBtn.disabled = true;
                    playBtn.textContent = 'Loading...';
                }
            } else {
                synthTypeSelect.disabled = false;
                synthTypeSelect.classList.remove('loading');
                if (playBtn.textContent === 'Loading...') {
                    playBtn.disabled = this.midiPlayer?.midiLoader?.midiData === null;
                    playBtn.textContent = 'Play';
                }
            }
        };
    }

    updateTrackControls(tracks) {
        const trackControlsContainer = document.getElementById('track-controls');
        trackControlsContainer.innerHTML = ''; // Clear existing controls

        if (!tracks || tracks.length === 0) {
            return;
        }
        
        const colors = ['#ff6b6b', '#4ecdc4', '#ffc837', '#7b2cbf', '#f77f00', '#00f5d4'];

        tracks.forEach((track, index) => {
            const btn = document.createElement('button');
            btn.className = 'track-toggle-btn active'; // Active by default
            btn.dataset.trackIndex = track.index;

            const icon = document.createElement('div');
            icon.className = 'track-icon';
            icon.style.backgroundColor = colors[index % colors.length];

            const label = document.createElement('span');
            label.textContent = track.name;
            
            btn.appendChild(icon);
            btn.appendChild(label);

            btn.addEventListener('click', () => {
                const wasActive = btn.classList.toggle('active');
                this.midiPlayer.setTrackEnabled(track.index, wasActive);
            });

            trackControlsContainer.appendChild(btn);
        });
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new App();
});