import { bindSubtitleLayout } from '../captions/subtitle-layout';
import { initializeSource, releaseSource } from '../media/media-source';
import { cancelQualitySwitch, switchQuality, updateQualityTarget } from '../media/quality-switching';
import { showNotice } from '../ui/notifications';
import { bindPlayerEvents, bindVideoEvents, unbindVideoEvents } from './video-events';

/* global NEOPLAYER_VERSION */

import SubtitleMenu from '../captions/subtitle-menu';
import SubtitleRenderer from '../captions/subtitle-renderer';
import ContextMenu from '../controls/context-menu';
import KeyboardShortcuts from '../controls/keyboard-shortcuts';
import PlaybackControls from '../controls/playback-controls';
import ProgressBars from '../controls/progress-bars';
import Settings from '../controls/settings';
import CommentInput from '../danmaku/comment-input';
import DanmakuRenderer from '../danmaku/renderer';
import { i18n } from '../i18n/index';
import FullScreen from '../media/fullscreen';
import PlaybackResume from '../media/playback-resume';
import type { AllEventName, DanmakuOptions, EventCallback, NeoPlayerOptions, VideoOptions, VideoQualityOption } from '../types';
import Icons from '../ui/icons';
import InfoPanel from '../ui/info-panel';
import PlaybackFeedback from '../ui/playback-feedback';
import PlayerElements from '../ui/player-elements';
import Events from './events';
import handleOption from './options';
import PlaybackMonitor from './playback-monitor';
import Preferences from './preferences';
import utils from './utils';

let index = 0;
const instances: NeoPlayer[] = [];

class NeoPlayer {
    options: NeoPlayerOptions;
    video: HTMLVideoElement;
    prevVideo: HTMLVideoElement | null = null;
    container: HTMLElement;
    paused = true;
    focus: boolean;
    moveBar = false;
    type = '';
    qualityIndex = 0;
    prevIndex = 0;
    quality: VideoQualityOption | undefined;
    switchingQuality = false;
    arrow: boolean;
    noticeList: Record<string, ReturnType<typeof setTimeout> | null> = {};
    _savedPlaybackRate = 1;
    plugins: Record<string, unknown> = {};
    docClickFun: (() => void) | null = null;
    containerClickFun: (() => void) | null = null;
    visibilityChangeFun: (() => void) | null = null;
    private _tabHidden = false;

    tran: (key: string) => string;
    events: Events;
    user: Preferences;
    template: PlayerElements;
    bar: ProgressBars;
    bezel: PlaybackFeedback;
    private resume: PlaybackResume;
    fullScreen: FullScreen;
    controller: PlaybackControls;
    danmaku?: DanmakuRenderer;
    comment?: CommentInput;
    setting!: Settings;
    hotkey!: KeyboardShortcuts;
    contextmenu!: ContextMenu;
    infoPanel!: InfoPanel;
    timer!: PlaybackMonitor;
    subtitle?: SubtitleRenderer;
    subtitles?: SubtitleMenu;

    constructor(options: Partial<NeoPlayerOptions> & { video: VideoOptions }) {
        const resolved = handleOption({
            preload: options.video.type === 'webtorrent' ? 'none' : 'metadata',
            ...options,
        });
        this.options = resolved;

        if (this.options.video.quality) {
            this.qualityIndex = this.options.video.defaultQuality ?? 0;
            this.quality = this.options.video.quality[this.qualityIndex];
        }

        this.tran = new i18n(resolved.lang).tran;
        this.events = new Events();
        this.user = new Preferences(this);
        this.container = this.options.container;
        this.noticeList = {};

        this.container.classList.add('neoplayer');
        if (!this.options.danmaku) this.container.classList.add('neoplayer-no-danmaku');
        if (this.options.live) {
            this.container.classList.add('neoplayer-live');
        } else {
            this.container.classList.remove('neoplayer-live');
        }
        if (utils.isMobile) this.container.classList.add('neoplayer-mobile');

        this.arrow = this.container.offsetWidth <= 500;
        if (this.arrow) this.container.classList.add('neoplayer-arrow');

        // Multi-subtitle: resolve default subtitle index
        if (this.options.subtitle && Array.isArray(this.options.subtitle.url)) {
            const offSubtitle = { subtitle: '', lang: 'off' };
            this.options.subtitle.url.push(offSubtitle as typeof offSubtitle & { name?: string });

            if (this.options.subtitle.defaultSubtitle !== undefined) {
                const ds = this.options.subtitle.defaultSubtitle;
                if (typeof ds === 'string') {
                    this.options.subtitle.index = (this.options.subtitle.url as Array<{ lang?: string; name?: string }>).findIndex((sub) => sub.lang === ds || sub.name === ds);
                } else if (typeof ds === 'number') {
                    this.options.subtitle.index = ds;
                }
            }

            const urls = this.options.subtitle.url as Array<{ lang?: string }>;
            if (this.options.subtitle.index === undefined || this.options.subtitle.index < 0 || this.options.subtitle.index > urls.length - 1) {
                this.options.subtitle.index = urls.findIndex((sub) => sub.lang === this.options.lang);
            }
            if (this.options.subtitle.index === -1) {
                this.options.subtitle.index = urls.length - 1;
            }
        }

        if (this.options.theme) {
            this.container.style.setProperty('--neoplayer-theme', this.options.theme);
        }

        this.template = new PlayerElements({
            container: this.container,
            options: this.options,
            index,
            tran: this.tran,
        });

        this.video = this.template.video;
        this.bezel = new PlaybackFeedback(this.template);
        this.bar = new ProgressBars(this.template, this.bezel.skipRail);
        this.fullScreen = new FullScreen(this);
        this.controller = new PlaybackControls(this);

        if (this.options.danmaku) {
            this.danmaku = new DanmakuRenderer({
                player: this,
                container: this.template.danmaku,
                opacity: this.user.get('opacity'),
                callback: () => {
                    setTimeout(() => {
                        this.template.danmakuLoading.style.display = 'none';
                        if (this.options.autoplay) this.play();
                    }, 0);
                },
                error: (msg) => {
                    this.notice(msg ?? '');
                },
                apiBackend: resolved.apiBackend,
                borderColor: resolved.theme,
                height: this.arrow ? 24 : 30,
                time: () => this.video.currentTime,
                unlimited: this.user.get('unlimited'),
                api: {
                    id: this.options.danmaku.id,
                    address: this.options.danmaku.api,
                    token: this.options.danmaku.token,
                    maximum: this.options.danmaku.maximum,
                    addition: this.options.danmaku.addition,
                    user: this.options.danmaku.user,
                    speedRate: this.options.danmaku.speedRate,
                },
                events: this.events,
                tran: (msg) => this.tran(msg),
            });
            this.comment = new CommentInput(this);
        }

        this.setting = new Settings(this);
        this.plugins = {};

        if (this.options.globalHotkey) {
            this.focus = true;
            this.docClickFun = null;
            this.containerClickFun = null;
        } else {
            this.focus = false;
            this.docClickFun = () => {
                this.focus = false;
            };
            this.containerClickFun = () => {
                this.focus = true;
            };
            document.addEventListener('click', this.docClickFun, true);
            this.container.addEventListener('click', this.containerClickFun, true);
        }

        this.visibilityChangeFun = () => {
            if (document.hidden) {
                this._tabHidden = true;
            } else if (this._tabHidden) {
                this._tabHidden = false;
                if (!this.paused && this.video.paused) {
                    this.video.play().catch(() => {});
                }
            }
        };
        document.addEventListener('visibilitychange', this.visibilityChangeFun);

        this.paused = true;
        this.timer = new PlaybackMonitor(this);
        this.resume = new PlaybackResume(this);
        this.resume.reset(this.options.video.resumeId);
        this.hotkey = new KeyboardShortcuts(this);
        this.contextmenu = new ContextMenu(this);

        bindPlayerEvents(this);
        if (this.options.subtitle) bindSubtitleLayout(this);
        this.initVideo(this.video, this.quality?.type ?? this.options.video.type ?? 'auto');

        this.infoPanel = new InfoPanel(this);

        if (!this.danmaku && this.options.autoplay) {
            this.play();
        }

        this.moveBar = false;
        index++;
        instances.push(this);
    }

    // Reusing the same listener lets the browser coalesce overlapping paused seeks.
    private readonly pauseAfterSeek = (event: Event): void => {
        if (event.currentTarget === this.video && this.paused) this.video.pause();
    };

    /** Seek to a time (in seconds) */
    seek(time: number, nonotice = false): void {
        time = Math.max(time, 0);
        if (this.video.duration) {
            time = Math.min(time, this.video.duration);
        }
        if (!nonotice && Number.isFinite(this.video.duration) && this.video.duration > 0) {
            this.bezel.showPosition(time, this.video.duration);
        }

        const wasPaused = this.paused;

        if (this.switchingQuality) updateQualityTarget(this, time);
        this.video.currentTime = time;

        // When seeking while paused, some files (e.g. MP4s with malformed
        // MPEG-4 Systems tracks) cause the browser to briefly start audio
        // decoding before the video decoder catches up. Explicitly re-pause
        // the native element to prevent audio from leaking through.
        if (wasPaused) {
            this.video.pause();
            this.video.addEventListener('seeked', this.pauseAfterSeek, { once: true });
        }

        this.danmaku?.seek();
        this.bar.updateBuffered(this.video, time);
        this.bar.set('played', time / this.video.duration, 'width');
        this.controller.updateTime(time);
    }

    /** Start playback */
    play(fromNative?: boolean): void {
        if (this.paused && !utils.isMobile) {
            this.bezel.switch(Icons.play);
        }
        this.paused = false;

        this.template.playIcon.innerHTML = Icons.pause;
        this.template.setButtonLabel(this.template.playButton, 'Pause');
        this.template.mobilePlayButton.setAttribute('aria-label', 'Pause');
        this.template.mobilePlayButton.innerHTML = Icons.pause;

        if (!fromNative && !this.switchingQuality) {
            const video = this.video;
            const playedPromise = Promise.resolve(video.play());
            playedPromise
                .catch(() => {
                    if (this.video === video) this.pause();
                })
                .then(() => {});
        }

        // Restarting an active loader aborts in-flight fragments on slow connections.
        if (this.plugins.hls && (this.type !== 'hls' || this.options.pluginOptions?.hls?.autoStartLoad === false)) {
            const hlsInst = this.plugins.hls as { loadingEnabled?: boolean; startLoad?: (pos?: number) => void };
            if (!hlsInst.loadingEnabled && typeof hlsInst.startLoad === 'function') {
                hlsInst.startLoad(this.video.currentTime);
            }
        }

        this.timer.enable('loading');
        this.container.classList.remove('neoplayer-paused');
        this.container.classList.add('neoplayer-playing');
        this.danmaku?.play();

        if (this.options.mutex) {
            instances.forEach((inst) => {
                if (inst !== this) inst.pause();
            });
        }
    }

    /** Pause playback */
    pause(fromNative?: boolean): void {
        if (!this.paused && !utils.isMobile) {
            this.bezel.switch(Icons.pause);
        }
        this.paused = true;
        this.container.classList.remove('neoplayer-loading');

        this.template.playIcon.innerHTML = Icons.play;
        this.template.setButtonLabel(this.template.playButton, 'Play');
        this.template.mobilePlayButton.setAttribute('aria-label', 'Play');
        this.template.mobilePlayButton.innerHTML = Icons.play;

        if (!fromNative) this.video.pause();

        this.timer.disable('loading');
        this.container.classList.remove('neoplayer-playing');
        this.container.classList.add('neoplayer-paused');
        this.danmaku?.pause();
    }

    toggleMute(): void {
        this.video.muted = !this.video.muted;
        this.switchVolumeIcon(true);
    }

    switchVolumeIcon(showFeedback = false): void {
        const level = this.video.muted ? 0 : this.volume();
        const icon = level >= 0.95 ? Icons.volumeUp : level > 0 ? Icons.volumeDown : Icons.volumeOff;
        this.template.volumeIcon.innerHTML = icon;
        this.template.setButtonLabel(this.template.volumeButtonIcon, level ? 'Mute' : 'Unmute');
        this.bar.set('volume', level, 'width');
        this.template.volumeBarWrapWrap.dataset.balloon = `${Math.round(level * 100)}%`;
        if (showFeedback) this.bezel.showVolume(level, icon);
    }

    /**
     * Get or set volume.
     * Called with no argument it returns the current volume.
     */
    volume(percentage?: number, nostorage?: boolean, nonotice?: boolean): number {
        if (percentage !== undefined) {
            const p = Math.max(0, Math.min(1, parseFloat(String(percentage))));
            if (!Number.isNaN(p)) {
                if (!nostorage) this.user.set('volume', p);
                this.video.volume = p;
                if (this.video.muted) this.video.muted = false;
                this.switchVolumeIcon(!nonotice);
            }
        }
        return this.video.volume;
    }

    /** Toggle play / pause */
    toggle(): void {
        if (this.switchingQuality ? this.paused : this.video.paused) {
            this.play();
        } else {
            this.pause();
        }
    }

    /** Attach an event listener */
    on(name: AllEventName, callback: EventCallback): void {
        this.events.on(name, callback);
    }

    /** Switch to a different video source */
    switchVideo(video: VideoOptions, danmakuAPI?: DanmakuOptions): void {
        this.pause();
        cancelQualitySwitch(this);
        this.controller.resetTimeline();
        releaseSource(this.video);
        this.resume.reset(video.resumeId);
        this.options.video = { ...this.options.video, url: video.url, name: video.name, chapters: video.chapters, fps: video.fps, resumeId: video.resumeId };
        this.video.poster = video.pic ?? '';
        this.video.src = video.url;
        this.initMSE(this.video, video.type ?? 'auto');

        if (danmakuAPI) {
            this.template.danmakuLoading.style.display = 'block';
            this.template.danmaku.innerHTML = '';
            this.danmaku?.reload({
                id: danmakuAPI.id,
                address: danmakuAPI.api,
                token: danmakuAPI.token,
                maximum: danmakuAPI.maximum,
                addition: danmakuAPI.addition,
                user: danmakuAPI.user,
            });
        }
    }

    initMSE(video: HTMLVideoElement, type: string): void {
        initializeSource(this, video, type);
    }

    initVideo(video: HTMLVideoElement, type: string): void {
        this.initMSE(video, type);

        bindVideoEvents(this, video);

        if (this.prevVideo) {
            video.muted = this.prevVideo.muted;
            video.volume = this.prevVideo.volume;
            video.playbackRate = this._savedPlaybackRate;
        } else {
            this.volume(this.user.get('volume'), true, true);
        }

        if (this.options.subtitle) {
            this.subtitle = new SubtitleRenderer(this.template.subtitle, this.video, this.options.subtitle, this.events);
            if (Array.isArray(this.options.subtitle.url)) {
                this.subtitles ??= new SubtitleMenu(this);
            }
            if (!this.user.get('subtitle')) {
                this.subtitle.hide();
            }
        }
    }

    switchQuality(index: number | string): void {
        switchQuality(this, index);
    }

    notice(text: string, time = 2000, opacity = 1, id?: string): void {
        showNotice(this, text, time, opacity, id);
    }

    resize(): void {
        this.danmaku?.resize();
        if (this.controller.thumbnails) {
            this.controller.thumbnails.resize(160, (this.video.videoHeight / this.video.videoWidth) * 160, this.template.barWrap.offsetWidth);
        }
        this.events.trigger('resize');
    }

    speed(rate: number, showFeedback = true): void {
        this._savedPlaybackRate = rate;
        this.video.playbackRate = rate;
        if (this.template.speedIndicator) {
            this.template.speedIndicator.textContent = `${rate}x`;
        }
        this.setting?.updateSpeedPanelActive(rate);
        if (showFeedback) this.bezel.showSpeed(rate);
    }

    destroy(): void {
        instances.splice(instances.indexOf(this), 1);
        this.pause();
        if (this.docClickFun) document.removeEventListener('click', this.docClickFun, true);
        if (this.containerClickFun) this.container.removeEventListener('click', this.containerClickFun, true);
        if (this.visibilityChangeFun) document.removeEventListener('visibilitychange', this.visibilityChangeFun);
        this.fullScreen.destroy();
        this.resume.destroy();
        this.hotkey.destroy();
        this.contextmenu.destroy();
        this.controller.destroy();
        this.timer.destroy();
        cancelQualitySwitch(this);
        unbindVideoEvents(this);
        releaseSource(this.video);
        this.video.src = '';
        this.container.innerHTML = '';
        this.events.trigger('destroy');
    }

    static get version(): string {
        return NEOPLAYER_VERSION;
    }
}

export default NeoPlayer;
