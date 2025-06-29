export class FallingNotesRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.setupCanvas();
    }
    
    setupCanvas() {
        const visualizerWrapper = document.querySelector('.visualizer-wrapper');
        // Resize canvas to fit container
        const resizeCanvas = () => {
            const rect = visualizerWrapper.getBoundingClientRect();
            this.canvas.width = rect.width;
            this.canvas.height = rect.height;
        };
        
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
    }
    
    clearCanvas() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    
    drawFallingNote(note) {
        this.ctx.save();
        
        // Calculate opacity based on whether note is active
        let alpha = 0.8;
        if (note.played && !note.released) {
            alpha = 1.0; // Full opacity while playing
        } else if (note.released) {
            alpha = 0.4; // Fade out after release
        }
        
        // Set colors with alpha
        if (note.isBlack) {
            this.ctx.fillStyle = `rgba(255, 107, 107, ${alpha})`;
            this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        } else {
            this.ctx.fillStyle = `rgba(78, 205, 196, ${alpha})`;
            this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        }
        
        this.ctx.lineWidth = 2;
        
        // Draw note rectangle
        this.ctx.fillRect(note.x, note.y, note.width, note.height);
        this.ctx.strokeRect(note.x, note.y, note.width, note.height);
        
        // Add note name text (smaller font for better fit)
        this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        this.ctx.font = '10px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(note.name, note.x + note.width / 2, note.y + 15);
        
        this.ctx.restore();
    }
    
    updateShiftKeyHighlight(piano, fallingNotes, noteName) {
        if (!piano) return;

        const noteOctave = parseInt(noteName.match(/\d+$/)[0]);
        const mainOctave = piano.currentOctave;

        // Determine if note falls into a range that requires shift
        const isLeftShiftNote = noteOctave < mainOctave - 1;
        const isRightShiftNote = noteOctave > mainOctave + 2;

        const leftShiftKey = document.getElementById('left-shift-key');
        const rightShiftKey = document.getElementById('right-shift-key');

        if (leftShiftKey) {
            if (isLeftShiftNote) {
                leftShiftKey.classList.add('active');
            } else {
                // Only remove if no other note requires it
                const needsLeftShift = fallingNotes.some(n => n.played && !n.released && parseInt(n.name.match(/\d+$/)[0]) < mainOctave - 1);
                if (!needsLeftShift) {
                    leftShiftKey.classList.remove('active');
                }
            }
        }
        
        if (rightShiftKey) {
            if (isRightShiftNote) {
                rightShiftKey.classList.add('active');
            } else {
                const needsRightShift = fallingNotes.some(n => n.played && !n.released && parseInt(n.name.match(/\d+$/)[0]) > mainOctave + 2);
                 if (!needsRightShift) {
                    rightShiftKey.classList.remove('active');
                }
            }
        }
    }
}