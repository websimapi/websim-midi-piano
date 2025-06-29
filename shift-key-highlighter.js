export class ShiftKeyHighlighter {
    constructor(player) {
        this.player = player;
    }

    update(noteName) {
        const noteOctave = parseInt(noteName.match(/\d+$/)[0]);
        const mainOctave = this.player.piano.currentOctave;
        const leftShiftKey = document.getElementById('left-shift-key');
        const rightShiftKey = document.getElementById('right-shift-key');

        const needsLeft = noteOctave < mainOctave - 1;
        const needsRight = noteOctave > mainOctave + 2;

        if (leftShiftKey) {
            if (needsLeft) leftShiftKey.classList.add('active');
            else {
                const still = this.player.fallingNotes.some(n =>
                    n.played && !n.released && parseInt(n.name.match(/\d+$/)[0]) < mainOctave - 1
                );
                if (!still) leftShiftKey.classList.remove('active');
            }
        }
        if (rightShiftKey) {
            if (needsRight) rightShiftKey.classList.add('active');
            else {
                const still = this.player.fallingNotes.some(n =>
                    n.played && !n.released && parseInt(n.name.match(/\d+$/)[0]) > mainOctave + 2
                );
                if (!still) rightShiftKey.classList.remove('active');
            }
        }
    }
}