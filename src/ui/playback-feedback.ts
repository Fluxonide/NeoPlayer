import type PlayerElements from './player-elements';
import { symbol } from './symbols';

class PlaybackFeedback {
    private container: HTMLElement;

    private speedLabel = document.createElement('span');
    private speedBadge = document.createElement('span');
    private volumeOverlay = document.createElement('span');
    private volumeLabel = document.createElement('span');
    private volumeFill = document.createElement('span');
    private volumeIcon = document.createElement('span');
    private feedback?: Animation;
    private skip = document.createElement('span');
    private skipBadge = document.createElement('span');
    private skipAnimation?: Animation;
    private badgeMorph?: Animation;
    private previewPriority = false;
    private readonly previewObserver = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => this.checkPreview());
    readonly skipRail = document.createElement('span');
    private lastSeek = 0;
    private totalOffset = 0;

    constructor(private template: PlayerElements) {
        const { bezel: container, controller } = template;
        this.container = container;
        this.skip.className = 'neoplayer-skip-feedback';
        this.skip.setAttribute('aria-hidden', 'true');
        this.skipRail.className = 'neoplayer-skip-rail';
        this.skipBadge.className = 'neoplayer-skip-badge';
        this.skip.append(this.skipRail, this.skipBadge);
        controller.before(this.skip);

        this.speedBadge.innerHTML = symbol('fastForward');
        this.speedBadge.append(this.speedLabel);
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
        const repeat = now - this.lastSeek < 900;
        this.totalOffset = repeat ? this.totalOffset + offset : offset;
        this.lastSeek = now;
        const seconds = Math.round(Math.abs(this.totalOffset));
        const label = Math.abs(this.totalOffset) < 0.001 ? '0' : `${this.totalOffset > 0 ? '+' : '−'}${seconds || '<1'}`;
        this.showSeekBadge(label, target, duration);
    }

    showPosition(target: number, duration: number): void {
        this.totalOffset = 0;
        this.showSeekBadge(`${Math.round((target / duration) * 100)}%`, target, duration);
    }

    private showSeekBadge(label: string, target: number, duration: number): void {
        this.skip.setAttribute('data-active', '');
        this.skipBadge.textContent = label;
        this.skip.style.setProperty('--neoplayer-seek-position', String(target / duration));
        this.morphBadge();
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

    private morphBadge(): void {
        const elapsed = Math.min(Number(this.badgeMorph?.currentTime ?? 0), 200);
        const duration = 900 + elapsed;
        this.badgeMorph?.cancel();
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        // Grow at the seek target, then collapse back to the square thumb.
        const thumb = { minWidth: '14px', width: '14px', height: '14px', color: 'transparent' };
        const badge = { minWidth: '14px', width: `${this.skipBadge.offsetWidth}px`, height: '24px', color: '#101010' };
        // Only reveal the label at full width so the digits never clip.
        const blank = { ...badge, color: 'transparent' };
        this.badgeMorph = this.skipBadge.animate(
            [
                { ...thumb, easing: 'cubic-bezier(.05, 0, 0, 1)' },
                { ...blank, offset: 100 / duration, easing: 'cubic-bezier(0, 0, .2, 1)' },
                { ...badge, offset: 200 / duration },
                { ...badge, offset: 1 - 240 / duration, easing: 'cubic-bezier(.4, 0, 1, 1)' },
                { ...blank, offset: 1 - 140 / duration, easing: 'cubic-bezier(.4, 0, .2, 1)' },
                { ...thumb, offset: 1 - 40 / duration },
                thumb,
            ],
            { duration, fill: 'forwards' }
        );
        // Repeated skips extend the hold without replaying the opening.
        this.badgeMorph.currentTime = elapsed;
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
        this.badgeMorph?.cancel();
        this.badgeMorph = undefined;
        this.skip.removeAttribute('data-active');
        this.template.playedBarWrap.classList.remove('neoplayer-preview-covered');
        this.totalOffset = 0;
    }

    cancelFeedback(): void {
        this.feedback?.cancel();
    }

    showSpeed(rate: number): void {
        if (this.template.container.classList.contains('neoplayer-boosting')) return;
        this.speedLabel.textContent = `${rate}×`;
        this.showFeedback(this.speedBadge);
    }

    showVolume(level: number, icon: string): void {
        this.volumeLabel.textContent = `${Math.round(level * 100)}%`;
        this.volumeFill.style.height = this.volumeLabel.textContent;
        this.volumeIcon.innerHTML = icon;
        this.showFeedback(this.volumeOverlay);
    }

    private showFeedback(overlay: HTMLElement): Animation {
        const entrance: Keyframe[] = [];
        if (overlay === this.skip && !this.skipAnimation && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            entrance.push({ opacity: 0, easing: 'cubic-bezier(0, 0, .2, 1)' }, { opacity: 1, offset: 1 / 9 });
        } else {
            entrance.push({ opacity: 1 });
        }
        this.feedback?.cancel();
        const fade = overlay === this.skip ? { offset: 8 / 9, easing: 'cubic-bezier(.4, 0, 1, 1)' } : { offset: 0.8 };
        this.feedback = overlay.animate([...entrance, { opacity: 1, ...fade }, { opacity: 0 }], 900);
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

export default PlaybackFeedback;
