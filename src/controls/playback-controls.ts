import utils from '../core/utils';
import Casting from '../media/casting';
import SeekBar from '../timeline/seek-bar';
import type SpritePreview from '../timeline/sprite-preview';
import type { NeoPlayerInstance } from '../types';
import TouchGestures from './touch-gestures';

class PlaybackControls {
    private player: NeoPlayerInstance;
    private autoHideTimer = 0;
    private setAutoHideHandler?: () => void;
    private readonly gestures: TouchGestures;
    private readonly seekBar: SeekBar;
    disableAutoHide = false;

    private readonly casting: Casting;

    constructor(player: NeoPlayerInstance) {
        this.player = player;
        this.casting = new Casting(player);
        this.gestures = new TouchGestures(player);
        this.seekBar = new SeekBar(player);

        if (!utils.isMobile) {
            this.setAutoHideHandler = this.setAutoHide.bind(this);
            this.player.template.controller.addEventListener('focusin', this.setAutoHideHandler);
            this.player.template.controller.addEventListener('focusout', this.setAutoHideHandler);
            this.player.container.addEventListener('mousemove', this.setAutoHideHandler);
            this.player.container.addEventListener('click', this.setAutoHideHandler);
            this.player.on('play', this.setAutoHideHandler);
            this.player.on('pause', this.setAutoHideHandler);
        }

        this.initPlayButton();
        this.initThumbnails();
        this.initPlayedBar();
        this.initFullButton();
        this.initScreenshotButton();

        // Only init single subtitle button when URL is a string (not array)
        if (this.player.options.subtitle) {
            if (typeof this.player.options.subtitle.url === 'string') {
                this.initSubtitleButton();
            }
        }

        this.initHighlights();
        this.player.on('durationchange', () => this.refreshTimeline());
        this.player.on('emptied', () => {
            this.resetTimeline();
            this.seekBar.chapters.render();
        });
        this.player.on('quality_start', () => this.player.bezel.dismissSkip());
        this.initAirplayButton();
        this.initChromecastButton();

        if (!utils.isMobile) {
            this.initVolumeButton();
        }
    }

    initPlayButton(): void {
        this.player.container.querySelectorAll<HTMLButtonElement>('.neoplayer-skip').forEach((button) => {
            button.addEventListener('click', () => {
                if (Number.isFinite(this.player.video.duration)) this.seekBy(Number(button.dataset.seconds));
            });
        });

        this.player.template.playButton.addEventListener('click', () => {
            this.player.toggle();
        });

        this.player.template.mobilePlayButton.addEventListener('click', () => {
            this.player.toggle();
        });

        if (!utils.isMobile) {
            if (!this.player.options.preventClickToggle) {
                this.player.template.videoWrap.addEventListener('click', () => {
                    this.player.toggle();
                });
                this.player.template.controllerMask.addEventListener('click', () => {
                    this.player.toggle();
                });
            }
        } else {
            this.player.template.videoWrap.addEventListener('click', this.gestures.handleMobileTap);
            this.player.template.controllerMask.addEventListener('click', this.gestures.handleMobileTap);
            this.player.on('fullscreen_cancel', this.gestures.clearPendingTap);
            this.player.on('webfullscreen_cancel', this.gestures.clearPendingTap);
            this.player.on('emptied', this.gestures.clearPendingTap);
            this.player.on('quality_start', this.gestures.clearPendingTap);
        }
    }

    seekBy(offset: number, end = this.player.video.duration): void {
        const { video, bezel } = this.player;
        if (this.player.moveBar) return;
        if (!Number.isFinite(video.duration) || video.duration <= 0) return;
        const start = video.currentTime;
        const target = Math.max(0, Math.min(start + offset, end, video.duration));
        if (!Number.isFinite(target) || target === start) return;
        this.player.seek(target, true);
        if (!utils.isMobile && this.isShow()) this.setAutoHide();
        bezel.showSeek(target - start, target, video.duration);
    }

    get thumbnails(): SpritePreview | undefined {
        return this.seekBar.thumbnails;
    }

    set thumbnails(value: SpritePreview | undefined) {
        this.seekBar.thumbnails = value;
    }

    jumpChapter(direction: number): boolean {
        return this.seekBar.chapters.jump(direction);
    }

    initHighlights(): void {
        this.seekBar.initHighlights();
    }

    setPreviewSource(source: string, type: string): void {
        this.seekBar.setPreviewSource(source, type);
    }

    initThumbnails(): void {
        this.seekBar.initThumbnails();
    }

    resetTimeline(): void {
        const { bar, bezel, template } = this.player;
        bezel.dismissSkip();
        bar.set('loaded', 0, 'width');
        bar.set('played', 0, 'width');
        template.ptime.textContent = '00:00';
        template.dtime.textContent = '00:00';
    }

    refreshTimeline(): void {
        const { video, bar, template, moveBar } = this.player;
        this.seekBar.chapters.render();
        template.dtime.textContent = utils.secondToTime(video.duration);
        if (moveBar) return;
        const valid = Number.isFinite(video.duration) && video.duration > 0;
        bar.set('played', valid ? video.currentTime / video.duration : 0, 'width');
        bar.updateBuffered(video);
        this.updateTime();
    }

    updateTime(seconds = this.player.video.currentTime): void {
        this.seekBar.updateTime(seconds);
    }

    initPlayedBar(): void {
        this.seekBar.initPlayedBar();
    }

    initFullButton(): void {
        const { browserFullButton, webFullButton } = this.player.template;
        const label = (button: HTMLElement, key: string) => this.player.template.setButtonLabel(button, this.player.tran(key));
        this.player.on('fullscreen', () => label(browserFullButton, 'exit-fullscreen'));
        this.player.on('fullscreen_cancel', () => label(browserFullButton, 'fullscreen'));
        this.player.on('webfullscreen', () => label(webFullButton, 'exit-web-fullscreen'));
        this.player.on('webfullscreen_cancel', () => label(webFullButton, 'web-fullscreen'));
        this.player.template.browserFullButton.addEventListener('click', () => {
            this.player.fullScreen.toggle('browser');
        });
        this.player.template.webFullButton.addEventListener('click', () => {
            this.player.fullScreen.toggle('web');
        });
    }

    initVolumeButton(): void {
        const getClientX = (e: Event): number => {
            const me = e as MouseEvent & { changedTouches?: TouchList };
            return me.clientX ?? me.changedTouches?.[0]?.clientX ?? 0;
        };

        const volumeMove = (e: Event): void => {
            const rect = this.player.template.volumeBarWrap.getBoundingClientRect();
            if (rect.width) this.player.volume((getClientX(e) - rect.left) / rect.width);
        };

        const volumeUp = (): void => {
            document.removeEventListener(utils.nameMap.dragEnd, volumeUp);
            document.removeEventListener(utils.nameMap.dragMove, volumeMove);
            this.player.template.volumeButton.classList.remove('neoplayer-volume-active');
        };

        this.player.template.volumeBarWrapWrap.addEventListener('click', volumeMove);

        this.player.template.volumeBarWrapWrap.addEventListener(utils.nameMap.dragStart, () => {
            document.addEventListener(utils.nameMap.dragMove, volumeMove);
            document.addEventListener(utils.nameMap.dragEnd, volumeUp);
            this.player.template.volumeButton.classList.add('neoplayer-volume-active');
        });

        this.player.template.volumeButtonIcon.addEventListener('click', () => {
            this.player.toggleMute();
        });
    }

    initScreenshotButton(): void {
        if (this.player.options.screenshot) {
            this.player.template.camareButton.addEventListener('click', () => {
                this.player.hotkey.takeScreenshot();
            });
        }
    }

    initAirplayButton(): void {
        this.casting.initAirplayButton();
    }

    initChromecastButton(): void {
        this.casting.initChromecastButton();
    }

    initSubtitleButton(): void {
        this.player.events.on('subtitle_show', () => {
            this.player.template.subtitleButton.dataset.balloon = this.player.tran('hide-subs');
            this.player.template.subtitleButtonInner.style.opacity = '';
            this.player.user.set('subtitle', 1);
        });

        this.player.events.on('subtitle_hide', () => {
            this.player.template.subtitleButton.dataset.balloon = this.player.tran('show-subs');
            this.player.template.subtitleButtonInner.style.opacity = '0.4';
            this.player.user.set('subtitle', 0);
        });

        this.player.template.subtitleButton.addEventListener('click', () => {
            this.player.subtitle?.toggle();
        });
    }

    setAutoHide(): void {
        if (this.player.container.classList.contains('neoplayer-boosting')) return;
        this.show();
        clearTimeout(this.autoHideTimer);
        this.autoHideTimer = window.setTimeout(() => {
            const { video, moveBar, template } = this.player;
            if (video.paused && !video.currentTime && !video.played.length) return;
            if (template.controller.querySelector(':focus-visible') || this.disableAutoHide || moveBar || this.seekBar.previewVisible || template.playedBarWrap.matches(':hover')) return;
            this.hide();
        }, 3000);
    }

    show(): void {
        this.player.container.classList.remove('neoplayer-hide-controller');
    }

    hide(): void {
        this.player.container.classList.add('neoplayer-hide-controller');
        this.player.setting.hide();
        this.player.comment?.hide();
    }

    isShow(): boolean {
        return !this.player.container.classList.contains('neoplayer-hide-controller');
    }

    toggle(): void {
        if (this.isShow()) {
            this.hide();
        } else {
            this.show();
        }
    }

    destroy(): void {
        this.player.bezel.dismissSkip();
        this.seekBar.destroy();
        if (utils.isMobile) {
            this.player.template.videoWrap.removeEventListener('click', this.gestures.handleMobileTap);
            this.player.template.controllerMask.removeEventListener('click', this.gestures.handleMobileTap);
            this.gestures.clearPendingTap();
        }
        if (!utils.isMobile && this.setAutoHideHandler) {
            this.player.template.controller.removeEventListener('focusin', this.setAutoHideHandler);
            this.player.template.controller.removeEventListener('focusout', this.setAutoHideHandler);
            this.player.container.removeEventListener('mousemove', this.setAutoHideHandler);
            this.player.container.removeEventListener('click', this.setAutoHideHandler);
        }
        clearTimeout(this.autoHideTimer);
    }
}

export default PlaybackControls;
