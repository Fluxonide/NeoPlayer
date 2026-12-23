import type { NeoPlayerInstance } from '../types';
import utils from '../core/utils';
import FramePreview from './frame-preview';
import SpritePreview from './sprite-preview';
import Chapters from './chapters';

export default class SeekBar {
    readonly chapters: Chapters;
    thumbnails?: SpritePreview;
    private autoThumbnails?: FramePreview;

    constructor(private player: NeoPlayerInstance) {
        this.chapters = new Chapters(player);
    }

    get previewVisible() {
        return this.autoThumbnails?.visible;
    }

    destroy(): void {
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
                this.thumbnails!.resize(160, (this.player.video.videoHeight / this.player.video.videoWidth) * 160, this.player.template.barWrap.offsetWidth);
            });
        }
    }

    updateTime(seconds = this.player.video.currentTime): void {
        this.chapters.update(seconds);
        const { ptime } = this.player.template;
        const duration = this.player.video.duration;
        const remaining = ptime.parentElement!.getAttribute('aria-pressed') === 'true' && Number.isFinite(duration);
        const value = remaining ? Math.ceil(Math.max(0, duration - seconds)) : seconds;
        const hours = Number.isFinite(duration) && duration >= 3600 && value < 3600 ? '0:' : '';
        const label = (remaining ? '−' : '') + hours + utils.secondToTime(value);
        if (ptime.textContent !== label) ptime.textContent = label;
    }

    initPlayedBar(): void {
        const time = this.player.template.ptime.parentElement!;
        time.addEventListener('click', (event) => {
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

        const thumbMove = (e: Event): void => {
            let percentage = (getClientX(e) - utils.getBoundingClientRectViewLeft(this.player.template.playedBarWrap)) / this.player.template.playedBarWrap.clientWidth;
            percentage = Math.max(0, Math.min(1, percentage));
            this.player.bar.set('played', percentage, 'width');
            this.updateTime(percentage * this.player.video.duration);
        };

        const thumbUp = (e: Event): void => {
            document.removeEventListener(utils.nameMap.dragEnd, thumbUp);
            document.removeEventListener(utils.nameMap.dragMove, thumbMove);
            let percentage = (getClientX(e) - utils.getBoundingClientRectViewLeft(this.player.template.playedBarWrap)) / this.player.template.playedBarWrap.clientWidth;
            percentage = Math.max(0, Math.min(1, percentage));
            this.player.bar.set('played', percentage, 'width');
            this.player.seek(percentage * this.player.video.duration, true);
            this.player.moveBar = false;
            if (!utils.isMobile) this.player.controller.setAutoHide();
        };

        this.player.template.playedBarWrap.addEventListener(utils.nameMap.dragStart, () => {
            this.player.bezel.dismissSkip();
            this.player.moveBar = true;
            document.addEventListener(utils.nameMap.dragMove, thumbMove);
            document.addEventListener(utils.nameMap.dragEnd, thumbUp);
        });

        this.player.template.playedBarWrap.addEventListener(utils.nameMap.dragMove, (e: Event) => {
            if (!this.player.video.duration) return;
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

        this.player.template.playedBarWrap.addEventListener(utils.nameMap.dragEnd, () => {
            if (utils.isMobile) {
                this.thumbnails?.hide();
                this.autoThumbnails?.hide();
            }
        });

        if (!utils.isMobile) {
            this.player.template.playedBarWrap.addEventListener('mouseenter', () => {
                if (this.player.video.duration) {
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
