export class CSSAnimationManager {
    constructor(player) {
        this.player = player;
        this.pausedHitAnimations = [];
    }

    startKeyHitAnimation(note) {
        const keyEl = document.querySelector(`[data-note="${note.name}"]`);
        if (!keyEl) return;
        keyEl.dataset.hitDuration = note.duration;
        const gradient = note.isBlack
            ? 'linear-gradient(to bottom, #ff6b6b, #ee5a52)'
            : 'linear-gradient(to bottom, #4ecdc4, #44a08d)';
        keyEl.style.backgroundImage = gradient;
        keyEl.style.backgroundRepeat = 'no-repeat';
        keyEl.style.backgroundPosition = 'top center';
        keyEl.style.backgroundSize = '100% 0%';
        void keyEl.offsetWidth;
        keyEl.style.transition = `background-size ${note.duration}s linear`;
        keyEl.style.backgroundSize = '100% 100%';
    }

    pauseCSSHitAnimations() {
        this.pausedHitAnimations = [];
        document.querySelectorAll('.piano-key').forEach(keyEl => {
            const transition = keyEl.style.transition;
            if (transition && transition.includes('background-size')) {
                const bgSize = getComputedStyle(keyEl).backgroundSize.split(' ');
                const percent = bgSize[1].endsWith('%') ? parseFloat(bgSize[1]) : 0;
                const durationMatch = transition.match(/background-size\s+([\d.]+)s/);
                const total = keyEl.dataset.hitDuration
                    ? parseFloat(keyEl.dataset.hitDuration)
                    : (durationMatch ? parseFloat(durationMatch[1]) : 0);

                keyEl.style.transition = 'none';
                keyEl.style.backgroundSize = `100% ${percent}%`;

                if (percent > 0 && percent < 100 && total > 0 && keyEl.dataset.note) {
                    this.pausedHitAnimations.push({
                        noteName: keyEl.dataset.note,
                        remainingTime: total * (1 - percent / 100)
                    });
                }
            }
        });
    }

    resumeCSSHitAnimations() {
        this.pausedHitAnimations.forEach(({ noteName, remainingTime }) => {
            const keyEl = document.querySelector(`[data-note="${noteName}"]`);
            if (!keyEl) return;
            keyEl.style.transition = `background-size ${remainingTime}s linear`;
            void keyEl.offsetWidth;
            keyEl.style.backgroundSize = '100% 100%';
        });
        this.pausedHitAnimations = [];
    }
}