import utils from './utils';

class Bezel {
    private container: HTMLElement;

    private seekOverlay = document.createElement('span');
    private feedbackLabel = document.createElement('span');
    private feedbackFill = document.createElement('span');
    private feedbackValue = document.createElement('span');
    private volumeOverlay = document.createElement('span');
    private volumeLabel = document.createElement('span');
    private volumeFill = document.createElement('span');
    private volumeIcon = document.createElement('span');
    private feedback?: Animation;
    private skip = document.createElement('span');
    private skipDelta = document.createElement('strong');
    private skipTime = document.createElement('span');
    readonly skipRail = document.createElement('span');
    private lastSeek = 0;
    private totalOffset = 0;

    constructor(container: HTMLElement, controller: HTMLElement) {
        this.container = container;
        this.skip.className = 'neoplayer-skip-feedback';
        this.skip.setAttribute('aria-hidden', 'true');
        this.skipRail.className = 'neoplayer-skip-rail';
        const badge = document.createElement('span');
        badge.className = 'neoplayer-skip-badge';
        badge.append(this.skipDelta, this.skipTime);
        this.skip.append(this.skipRail, badge);
        controller.before(this.skip);

        this.seekOverlay.className = 'neoplayer-seek-overlay';
        this.seekOverlay.setAttribute('aria-hidden', 'true');
        const track = document.createElement('span');
        track.className = 'neoplayer-seek-track';
        track.append(this.feedbackFill);
        this.seekOverlay.append(this.feedbackLabel, track, this.feedbackValue);
        this.volumeOverlay.className = 'neoplayer-volume-overlay';
        this.volumeOverlay.setAttribute('aria-hidden', 'true');
        const volumeTrack = document.createElement('span');
        volumeTrack.className = 'neoplayer-volume-track';
        volumeTrack.append(this.volumeFill);
        this.volumeIcon.className = 'neoplayer-volume-symbol';
        this.volumeOverlay.append(this.volumeLabel, volumeTrack, this.volumeIcon);
        container.after(this.seekOverlay, this.volumeOverlay);
    }

    showSeek(offset: number, target: number, duration: number): void {
        const now = performance.now();
        const repeat = now - this.lastSeek < 900 && (!offset || Math.sign(offset) === Math.sign(this.totalOffset));
        this.totalOffset = repeat ? this.totalOffset + offset : offset;
        this.lastSeek = now;
        const seconds = Math.round(Math.abs(this.totalOffset));
        this.skipDelta.textContent = seconds ? `${this.totalOffset > 0 ? '+' : '−'}${seconds}s` : '0s';
        const hours = duration >= 3600 && target < 3600 ? '00:' : '';
        this.skipTime.textContent = `${hours}${utils.secondToTime(target)} / ${utils.secondToTime(duration)}`;
        this.skip.style.setProperty('--seek-position', String(target / duration));
        this.showFeedback(this.skip);
    }

    showPosition(time: string, progress: number): void {
        this.totalOffset = 0;
        this.seekOverlay.classList.remove('neoplayer-speed-feedback');
        this.feedbackLabel.textContent = time;
        this.feedbackFill.style.width = `${progress * 100}%`;
        this.feedbackValue.textContent = `${Math.round(progress * 100)}%`;
        this.showFeedback(this.seekOverlay);
    }

    showSpeed(label: string, rate: number, progress: number): void {
        this.seekOverlay.classList.add('neoplayer-speed-feedback');
        this.feedbackLabel.textContent = label;
        this.feedbackFill.style.width = `${progress * 100}%`;
        this.feedbackValue.textContent = `${rate}×`;
        this.showFeedback(this.seekOverlay);
    }

    showVolume(level: number, icon: string): void {
        this.volumeLabel.textContent = `${Math.round(level * 100)}%`;
        this.volumeFill.style.height = this.volumeLabel.textContent;
        this.volumeIcon.innerHTML = icon;
        this.showFeedback(this.volumeOverlay);
    }

    private showFeedback(overlay: HTMLElement): void {
        this.feedback?.cancel();
        this.feedback = overlay.animate([{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], 900);
    }

    switch(icon: string): void {
        if (this.container.closest('.neoplayer-boosting')) return;
        // Keep the current opacity when play and pause alternate mid-fade.
        const opacity = Number(getComputedStyle(this.container).opacity);
        this.feedback?.cancel();
        this.container.innerHTML = icon;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.feedback = this.container.animate([{ opacity: reduced ? 1 : opacity, easing: 'ease-out' }, { opacity: 1, offset: 0.14 }, { opacity: 1, offset: 0.48, easing: 'ease-in-out' }, { opacity: 0 }], reduced ? 320 : 540);
    }
}

export default Bezel;
