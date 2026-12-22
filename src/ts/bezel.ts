import type Template from './template';
import utils from './utils';

class Bezel {
    private container: HTMLElement;

    private speedBadge = document.createElement('span');
    private volumeOverlay = document.createElement('span');
    private volumeLabel = document.createElement('span');
    private volumeFill = document.createElement('span');
    private volumeIcon = document.createElement('span');
    private feedback?: Animation;
    private skip = document.createElement('span');
    private skipBadge = document.createElement('span');
    private skipAnimation?: Animation;
    private previewPriority = false;
    private readonly previewObserver = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => this.checkPreview());
    private skipDelta = document.createElement('strong');
    private skipTime = document.createElement('span');
    readonly skipRail = document.createElement('span');
    private lastSeek = 0;
    private totalOffset = 0;

    constructor(
        private template: Template,
        private readonly currentVideo: () => HTMLVideoElement
    ) {
        const { bezel: container, controller } = template;
        this.container = container;
        this.skip.className = 'neoplayer-skip-feedback';
        this.skip.setAttribute('aria-hidden', 'true');
        this.skipRail.className = 'neoplayer-skip-rail';
        this.skipBadge.className = 'neoplayer-skip-badge';
        this.skipBadge.append(this.skipDelta, this.skipTime);
        this.skip.append(this.skipRail, this.skipBadge);
        controller.before(this.skip);

        this.speedBadge.className = 'neoplayer-speed-feedback';
        this.speedBadge.setAttribute('aria-hidden', 'true');
        this.volumeOverlay.className = 'neoplayer-volume-overlay';
        this.volumeOverlay.setAttribute('aria-hidden', 'true');
        const volumeTrack = document.createElement('span');
        volumeTrack.className = 'neoplayer-volume-track';
        volumeTrack.append(this.volumeFill);
        this.volumeIcon.className = 'neoplayer-volume-symbol';
        this.volumeOverlay.append(this.volumeLabel, volumeTrack, this.volumeIcon);
        container.after(this.speedBadge, this.volumeOverlay);
    }

    showSeek(offset: number, target: number, duration: number): void {
        const now = performance.now();
        const repeat = now - this.lastSeek < 900 && (!offset || Math.sign(offset) === Math.sign(this.totalOffset));
        this.totalOffset = repeat ? this.totalOffset + offset : offset;
        this.lastSeek = now;
        const seconds = Math.round(Math.abs(this.totalOffset));
        const label = seconds ? `${this.totalOffset > 0 ? '+' : '−'}${seconds}s` : '0s';
        this.showSeekBadge(label, target, duration, 'relative');
    }

    showPosition(target: number, duration: number): void {
        this.totalOffset = 0;
        this.showSeekBadge(`${Math.round((target / duration) * 100)}%`, target, duration, 'absolute');
    }

    private showSeekBadge(label: string, target: number, duration: number, kind: 'relative' | 'absolute'): void {
        // Keep the requested position stable for the whole badge animation,
        // even if the stream starts or stops buffering midway through it.
        const { buffered } = this.currentVideo();
        let bufferedTarget = false;
        for (let i = 0; i < buffered.length; i++) {
            if (target >= buffered.start(i) && target <= buffered.end(i)) {
                bufferedTarget = true;
                break;
            }
        }
        this.skip.toggleAttribute('data-unbuffered', !bufferedTarget);
        this.skip.setAttribute('data-active', '');
        this.skipBadge.dataset.kind = kind;
        this.skipDelta.textContent = label;
        const hours = duration >= 3600 && target < 3600 ? '00:' : '';
        this.skipTime.textContent = `${hours}${utils.secondToTime(target)} / ${utils.secondToTime(duration)}`;
        this.skip.style.setProperty('--seek-position', String(target / duration));
        const animation = this.showFeedback(this.skip);
        this.skipAnimation = animation;
        const { playedBarWrap, barPreview } = this.template;
        // A thumbnail can finish decoding after the key press.
        this.previewPriority = false;
        this.previewObserver?.observe(barPreview);
        this.previewObserver?.observe(playedBarWrap);
        this.previewObserver?.observe(this.skipBadge);
        animation.onfinish = animation.oncancel = () => {
            if (this.skipAnimation !== animation) return;
            this.dismissSkip();
        };
        this.checkPreview();
    }

    checkPreview(pointerMoved = false): void {
        if (!this.skipAnimation) return;
        if (pointerMoved) this.previewPriority = true;
        const { playedBarWrap, playedBarTime, barPreview } = this.template;
        const badge = this.skipBadge.getBoundingClientRect();
        const overlaps = [playedBarTime, barPreview].some((element) => {
            if (element.classList.contains('hidden')) return false;
            const rect = element.getBoundingClientRect();
            return rect.width && rect.left < badge.right + 4 && rect.right > badge.left - 4 && rect.bottom > badge.top - 4 && rect.top < badge.bottom + 4;
        });
        if (this.previewPriority && overlaps) this.dismissSkip();
        else playedBarWrap.classList.toggle('neoplayer-preview-covered', overlaps);
    }

    dismissSkip(): void {
        this.previewObserver?.disconnect();
        this.skipAnimation?.cancel();
        this.skipAnimation = undefined;
        this.skip.removeAttribute('data-active');
        this.template.playedBarWrap.classList.remove('neoplayer-preview-covered');
        this.totalOffset = 0;
    }

    cancelFeedback(): void {
        this.feedback?.cancel();
    }

    showSpeed(rate: number): void {
        if (this.template.container.classList.contains('neoplayer-boosting')) return;
        this.speedBadge.textContent = `${rate}×`;
        this.showFeedback(this.speedBadge);
    }

    showVolume(level: number, icon: string): void {
        this.volumeLabel.textContent = `${Math.round(level * 100)}%`;
        this.volumeFill.style.height = this.volumeLabel.textContent;
        this.volumeIcon.innerHTML = icon;
        this.showFeedback(this.volumeOverlay);
    }

    private showFeedback(overlay: HTMLElement): Animation {
        this.feedback?.cancel();
        this.feedback = overlay.animate([{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], 900);
        return this.feedback;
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
