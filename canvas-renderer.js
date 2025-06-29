export class CanvasRenderer {
    constructor(player) {
        this.player = player;
        this.canvas = document.getElementById('falling-keys');
        this.ctx = this.canvas.getContext('2d');
    }

    setupCanvas() {
        const visualizerWrapper = document.querySelector('.visualizer-wrapper');
        const resizeCanvas = () => {
            const rect = visualizerWrapper.getBoundingClientRect();
            this.canvas.width = rect.width;
            this.canvas.height = rect.height;
        };
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
    }

    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    getKeyPosition(noteName) {
        const noteMatch = noteName.match(/^([A-G]#?)(\d+)$/);
        if (!noteMatch) return null;
        const [, , ] = noteMatch;
        const keyElement = document.querySelector(`[data-note="${noteName}"]`);
        if (!keyElement) return null;
        const pianoContainer = keyElement.closest('.piano-container');
        if (!pianoContainer) return null;

        const containerRect = pianoContainer.getBoundingClientRect();
        const keyRect = keyElement.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();

        const hitLineY = this.canvas.height - containerRect.height;
        const pianoX = containerRect.left - canvasRect.left;
        const keyX = keyRect.left - containerRect.left;

        return {
            x: pianoX + keyX,
            width: keyRect.width,
            hitLineY
        };
    }

    draw(note) {
        this.ctx.save();
        let alpha = 0.8;
        if (note.played && !note.released) alpha = 1.0;
        else if (note.released) alpha = 0.4;

        if (note.isBlack) {
            this.ctx.fillStyle = `rgba(255, 107, 107, ${alpha})`;
            this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        } else {
            this.ctx.fillStyle = `rgba(78, 205, 196, ${alpha})`;
            this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        }

        this.ctx.lineWidth = 2;
        this.ctx.fillRect(note.x, note.y, note.width, note.height);
        this.ctx.strokeRect(note.x, note.y, note.width, note.height);

        this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        this.ctx.font = '10px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(note.name, note.x + note.width / 2, note.y + 15);
        this.ctx.restore();
    }
}

