class Bezel {
    private container: HTMLElement;

    private seekOverlay = document.createElement('span');
    private seekTime = document.createElement('span');
    private seekFill = document.createElement('span');
    private seekDelta = document.createElement('span');
    private lastSeek = 0;
    private totalOffset = 0;

    constructor(container: HTMLElement) {
        this.container = container;
        this.seekOverlay.className = 'neoplayer-seek-overlay';
        this.seekOverlay.setAttribute('aria-hidden', 'true');
        const track = document.createElement('span');
        track.className = 'neoplayer-seek-track';
        track.append(this.seekFill);
        this.seekOverlay.append(this.seekTime, track, this.seekDelta);
        container.after(this.seekOverlay);

        this.container.addEventListener('animationend', () => {
            this.container.classList.remove('neoplayer-bezel-transition');
        });
    }

    showSeek(offset: number, time: string, progress: number): void {
        const now = performance.now();
        const repeat = now - this.lastSeek < 1000 && Math.sign(offset) === Math.sign(this.totalOffset);
        this.totalOffset = repeat ? this.totalOffset + offset : offset;
        this.lastSeek = now;
        this.seekTime.textContent = time;
        this.seekFill.style.width = `${progress * 100}%`;
        this.seekDelta.textContent = `${this.totalOffset > 0 ? '+' : '−'}${Math.abs(this.totalOffset)}s`;
        this.container.classList.remove('neoplayer-bezel-transition');
        this.seekOverlay.animate([{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], 900);
    }

    switch(icon: string): void {
        for (const animation of this.seekOverlay.getAnimations()) {
            animation.cancel();
        }
        this.container.innerHTML = icon;
        this.container.classList.add('neoplayer-bezel-transition');
        for (const animation of this.container.getAnimations()) {
            animation.currentTime = 0;
        }
    }
}

export default Bezel;
