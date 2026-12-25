import utils from '../core/utils';
import type { NeoPlayerInstance } from '../types';
import Chapters from './chapters';
import FramePreview from './frame-preview';
import SpritePreview from './sprite-preview';

export default class SeekBar {
    readonly chapters: Chapters;
    thumbnails?: SpritePreview;
    private autoThumbnails?: FramePreview;
    private scrub?: AbortController;

    constructor(private player: NeoPlayerInstance) {
        this.chapters = new Chapters(player);
        player.on('emptied', () => this.endScrub());
    }

    get previewVisible() {
        return this.autoThumbnails?.visible;
    }

    private endScrub(keepPreview = false): void {
        if (!this.scrub) return;
        this.scrub.abort();
        this.scrub = undefined;
        this.player.moveBar = false;
        if (keepPreview) return;
        this.thumbnails?.hide();
        this.autoThumbnails?.hide();
        this.player.template.playedBarTime.classList.add('hidden');
    }

    private cancelScrub = (): void => {
        this.endScrub();
        const { video, bar } = this.player;
        const valid = Number.isFinite(video.duration) && video.duration > 0;
        bar.set('played', valid ? video.currentTime / video.duration : 0, 'width');
        bar.updateBuffered(video);
        this.updateTime(valid ? video.currentTime : 0);
    };

    destroy(): void {
        this.endScrub();
        this.autoThumbnails?.destroy();
    }

    initHighlights(): void {
        this.player.on('durationchange', () => {
            if (this.player.video.duration !== 1 && this.player.video.duration !== Infinity) {
                if (this.player.options.highlight) {
                    const highlights = this.player.template.playedBarWrap.querySelectorAll<HTMLElement>('.neoplayer-highlight');
                    highlights.forEach((item) => {
                        this.player.template.playedBarWrap.removeChild(item);
                    });
                    for (const hl of this.player.options.highlight) {
                        if (!hl.text || !hl.time) continue;
                        const p = document.createElement('div');
                        p.classList.add('neoplayer-highlight');
                        p.style.left = `${(hl.time / this.player.video.duration) * 100}%`;
                        p.innerHTML = `<span class="neoplayer-highlight-text">${hl.text}</span>`;
                        this.player.template.playedBarWrap.insertBefore(p, this.player.template.playedBarTime);
                    }
                }
            }
        });
    }

    setPreviewSource(source: string, type: string): void {
        this.endScrub();
        this.autoThumbnails?.destroy();
        this.autoThumbnails = undefined;
        const { options, template } = this.player;
        if (!options.autoThumbnails || options.live || this.thumbnails || !source) return;
        const isHls = type === 'hls' || /\.m3u8(?:[?#]|$)/i.test(source);
        this.autoThumbnails = new FramePreview(template.barPreview, source, isHls, options.pluginOptions?.hls);
    }

    initThumbnails(): void {
        if (this.player.options.video.thumbnails) {
            this.thumbnails = new SpritePreview({
                container: this.player.template.barPreview,
                barWidth: this.player.template.barWrap.offsetWidth,
                url: this.player.options.video.thumbnails,
                events: this.player.events,
            });

            this.player.on('loadedmetadata', () => {
                this.thumbnails?.resize(160, (this.player.video.videoHeight / this.player.video.videoWidth) * 160, this.player.template.barWrap.offsetWidth);
            });
        }
    }

    updateTime(seconds = this.player.video.currentTime): void {
        this.chapters.update(seconds);
        const { ptime } = this.player.template;
        const duration = this.player.video.duration;
        const remaining = ptime.parentElement?.getAttribute('aria-pressed') === 'true' && Number.isFinite(duration);
        const value = remaining ? Math.ceil(Math.max(0, duration - seconds)) : seconds;
        const hours = Number.isFinite(duration) && duration >= 3600 && value < 3600 ? '0:' : '';
        const label = (remaining ? '−' : '') + hours + utils.secondToTime(value);
        if (ptime.textContent !== label) ptime.textContent = label;
    }

    initPlayedBar(): void {
        const time = this.player.template.ptime.parentElement;
        time?.addEventListener('click', (event) => {
            if (event.detail > 0) time.blur();
            const remaining = time.getAttribute('aria-pressed') !== 'true';
            time.setAttribute('aria-pressed', String(remaining));
            time.title = remaining ? 'Show elapsed time' : 'Show remaining time';
            this.updateTime();
        });

        const getClientX = (e: Event): number => {
            const me = e as MouseEvent & { changedTouches?: TouchList };
            return me.clientX ?? me.changedTouches?.[0]?.clientX ?? 0;
        };

        const wrap = this.player.template.playedBarWrap;
        const canScrub = () => {
            const { duration } = this.player.video;
            return !this.player.options.live && Number.isFinite(duration) && duration > 0 && wrap.clientWidth > 0;
        };
        const fractionAt = (event: Event) => {
            const { left, width } = wrap.getBoundingClientRect();
            return Math.max(0, Math.min(1, (getClientX(event) - left) / width));
        };
        const thumbMove = (event: Event): void => {
            if (!canScrub()) {
                this.cancelScrub();
                return;
            }
            const fraction = fractionAt(event);
            const time = fraction * this.player.video.duration;
            this.player.bar.set('played', fraction, 'width');
            this.player.bar.updateBuffered(this.player.video, time);
            this.updateTime(time);
        };

        const thumbUp = (event: Event): void => {
            if (!canScrub()) {
                this.cancelScrub();
                return;
            }
            const time = fractionAt(event) * this.player.video.duration;
            this.endScrub(!utils.isMobile && wrap.matches(':hover'));
            this.player.seek(time, true);
            if (!utils.isMobile) this.player.controller.setAutoHide();
        };

        wrap.addEventListener(utils.nameMap.dragStart, (event) => {
            if (this.scrub || !canScrub() || (event instanceof MouseEvent && event.button !== 0)) return;
            this.player.bezel.dismissSkip();
            this.player.moveBar = true;
            this.scrub = new AbortController();
            const { signal } = this.scrub;
            document.addEventListener(utils.nameMap.dragMove, thumbMove, { signal });
            document.addEventListener(utils.nameMap.dragEnd, thumbUp, { signal });
            document.addEventListener('touchcancel', this.cancelScrub, { signal });
            window.addEventListener('blur', this.cancelScrub, { signal });
        });

        wrap.addEventListener(utils.nameMap.dragMove, (e: Event) => {
            if (!canScrub()) return;
            const px = this.player.template.playedBarWrap.getBoundingClientRect().left;
            const tx = getClientX(e) - px;
            if (tx < 0 || tx > this.player.template.playedBarWrap.offsetWidth) return;

            const time = this.player.video.duration * (tx / this.player.template.playedBarWrap.offsetWidth);
            if (utils.isMobile) this.thumbnails?.show();
            this.thumbnails?.move(tx);
            const { playedBarTime, playedBarWrap } = this.player.template;
            const chapter = this.chapters.at(time);
            const timestamp = utils.secondToTime(time);
            playedBarTime.textContent = chapter ? `${timestamp} · ${chapter.title}` : timestamp;
            playedBarTime.classList.remove('hidden');
            const width = playedBarWrap.clientWidth;
            playedBarTime.style.left = `${Math.max(0, Math.min(width - playedBarTime.offsetWidth, tx - playedBarTime.offsetWidth / 2))}px`;
            this.autoThumbnails?.move(tx, width, time, this.player.video.duration);
            this.player.bezel.checkPreview(true);
        });

        if (!utils.isMobile) {
            wrap.addEventListener('mouseenter', () => {
                if (canScrub()) {
                    this.thumbnails?.show();
                    this.player.template.playedBarTime.classList.remove('hidden');
                }
            });

            this.player.template.playedBarWrap.addEventListener('mouseleave', () => {
                this.autoThumbnails?.hide();
                if (this.player.controller.isShow()) this.player.controller.setAutoHide();
                if (this.player.video.duration) {
                    this.thumbnails?.hide();
                    this.player.template.playedBarTime.classList.add('hidden');
                }
            });
        }
    }
}
