export class KeyHitAnimator {
    constructor() {
        this.pausedHitAnimations = [];
    }
    
    startKeyHitAnimation(note) {
        const keyElement = document.querySelector(`[data-note="${note.name}"]`);
        if (!keyElement) return;
        
        // Remember the animation duration for pause/resume
        keyElement.dataset.hitDuration = note.duration;
        
        // Determine gradient fill based on key type
        const gradient = note.isBlack
            ? 'linear-gradient(to bottom, #ff6b6b, #ee5a52)'
            : 'linear-gradient(to bottom, #4ecdc4, #44a08d)';
            
        // Set up gradient as background image, starting with zero height
        keyElement.style.backgroundImage = gradient;
        keyElement.style.backgroundRepeat = 'no-repeat';
        keyElement.style.backgroundPosition = 'top center';
        keyElement.style.backgroundSize = '100% 0%';
        
        // Force reflow for reliable transition
        void keyElement.offsetWidth;
        
        // Animate the background-size to fill height over note duration
        keyElement.style.transition = `background-size ${note.duration}s linear`;
        keyElement.style.backgroundSize = '100% 100%';
    }
    
    // Capture and freeze any ongoing key hit fill animations
    pauseCSSHitAnimations() {
        this.pausedHitAnimations = [];
        document.querySelectorAll('.piano-key').forEach(keyEl => {
            const transition = keyEl.style.transition;
            if (transition && transition.includes('background-size')) {
                const computedBS = getComputedStyle(keyEl).backgroundSize;
                const parts = computedBS.split(' ');
                if (parts.length >= 2) {
                    let percent = 0;
                    const heightPart = parts[1];
                    if (heightPart.endsWith('%')) {
                        percent = parseFloat(heightPart);
                    }
                    const duration = keyEl.dataset.hitDuration
                        ? parseFloat(keyEl.dataset.hitDuration)
                        : (() => {
                            const m = transition.match(/background-size\s+([\d.]+)s/);
                            return m ? parseFloat(m[1]) : 0;
                        })();
                    // Freeze the CSS gradient fill at current percent
                    keyEl.style.transition = 'none';
                    keyEl.style.backgroundSize = `100% ${percent}%`;
                    // Record only if it's mid-animation
                    if (percent > 0 && percent < 100 && duration > 0 && keyEl.dataset.note) {
                        this.pausedHitAnimations.push({
                            noteName: keyEl.dataset.note,
                            remainingTime: duration * (1 - percent / 100),
                        });
                    }
                }
            }
        });
    }
    
    // Resume any frozen key hit fill animations from where they left off
    resumeCSSHitAnimations() {
        if (!this.pausedHitAnimations || this.pausedHitAnimations.length === 0) return;
        this.pausedHitAnimations.forEach(({ noteName, remainingTime }) => {
            const keyEl = document.querySelector(`[data-note="${noteName}"]`);
            if (keyEl) {
                keyEl.style.transition = `background-size ${remainingTime}s linear`;
                // Force reflow to ensure transition restarts
                void keyEl.offsetWidth;
                keyEl.style.backgroundSize = '100% 100%';
            }
        });
        this.pausedHitAnimations = [];
    }
}