import utils from '../core/utils';
import type { NeoPlayerOptions, TemplateConstructorOptions } from '../types';
import Icons from './icons';
import { renderPlayer } from './player-markup';

class PlayerElements {
    container: HTMLElement;
    options: NeoPlayerOptions;
    index: number;
    tran: (key: string) => string;

    // Volume
    volumeBar!: HTMLElement;
    volumeBarWrap!: HTMLElement;
    volumeBarWrapWrap!: HTMLElement;
    volumeButton!: HTMLElement;
    volumeButtonIcon!: HTMLElement;
    volumeIcon!: HTMLElement;

    // Progress bars
    playedBar!: HTMLElement;
    loadedBar!: HTMLElement;
    playedBarWrap!: HTMLElement;
    playedBarTime!: HTMLElement;

    // Danmaku
    danmaku!: HTMLElement;
    danmakuLoading!: HTMLElement;
    danmakuOpacityBar!: HTMLElement;
    danmakuOpacityBarWrap!: HTMLElement;
    danmakuOpacityBarWrapWrap!: HTMLElement;
    danmakuOpacityBox!: HTMLElement;

    // Video
    video!: HTMLVideoElement;
    videoWrap!: HTMLElement;
    bezel!: HTMLElement;

    // Controls
    playButton!: HTMLElement;
    playIcon!: HTMLElement;
    mobilePlayButton!: HTMLElement;
    controllerMask!: HTMLElement;
    controller!: HTMLElement;
    ptime!: HTMLElement;
    dtime!: HTMLElement;

    // Settings
    settingButton!: HTMLElement;
    settingBox!: HTMLElement;
    mask!: HTMLElement;
    loop!: HTMLElement;
    showDanmaku: HTMLElement | null = null;
    showDanmakuToggle: HTMLInputElement | null = null;
    unlimitDanmaku: HTMLElement | null = null;
    unlimitDanmakuToggle: HTMLInputElement | null = null;
    speedCurrent!: HTMLElement;
    speedItem!: NodeListOf<HTMLElement>;

    // Speed panel / slider
    speedIndicator!: HTMLElement;
    speedSliderTrack!: HTMLElement;
    speedSliderFilled!: HTMLElement;
    speedSliderThumb!: HTMLElement;
    speedSliderTicks!: NodeListOf<HTMLElement>;
    speedSliderBtnMinus!: HTMLElement;
    speedSliderBtnPlus!: HTMLElement;

    // Comment input
    commentInput!: HTMLInputElement;
    commentButton!: HTMLElement;
    commentSettingBox!: HTMLElement;
    commentSettingButton!: HTMLElement;
    commentSettingFill!: HTMLElement;
    commentSendButton!: HTMLElement;
    commentSendFill!: HTMLElement;
    commentColorSettingBox!: HTMLElement;

    // Fullscreen
    browserFullButton!: HTMLElement;
    webFullButton!: HTMLElement;

    // Context menu
    menu!: HTMLElement;
    menuItem!: NodeListOf<HTMLElement>;

    // Quality

    // Media buttons
    camareButton!: HTMLElement;
    airplayButton!: HTMLElement;
    chromecastButton!: HTMLElement;

    // Subtitles
    subtitleButton!: HTMLElement;
    subtitleButtonInner!: HTMLElement;
    subtitlesButton!: HTMLElement;
    subtitlesBox!: HTMLElement;
    subtitlesItem!: NodeListOf<HTMLElement>;
    subtitle!: HTMLElement;
    subtrack!: HTMLTrackElement;

    // Progress bars and preview
    barPreview!: HTMLElement;
    barWrap!: HTMLElement;

    // Notices
    noticeList!: HTMLElement;

    // Info panel
    infoPanel!: HTMLElement;
    infoPanelClose!: HTMLElement;
    infoPanelCopy!: HTMLElement;
    infoVersion!: HTMLElement;
    infoFPS!: HTMLElement;
    infoUrl!: HTMLElement;
    infoCodecs!: HTMLElement;
    infoBitrate!: HTMLElement;
    infoConnection!: HTMLElement;
    infoResolution!: HTMLElement;
    infoDuration!: HTMLElement;
    infoFrames!: HTMLElement;
    infoBuffer!: HTMLElement;
    infoPlayback!: HTMLElement;
    infoTracks!: HTMLElement;
    infoDanmakuAmount!: HTMLElement;

    setButtonLabel(button: HTMLElement, label: string): void {
        button.setAttribute('aria-label', label);
        button.dataset.balloon = label;
        const text = button.querySelector('.neoplayer-shortcut-tip span');
        if (text) text.textContent = label;
    }

    constructor(options: TemplateConstructorOptions) {
        this.container = options.container;
        this.options = options.options;
        this.index = options.index;
        this.tran = options.tran;
        this.init();
    }

    private init(): void {
        this.container.innerHTML = renderPlayer({
            options: this.options,
            index: this.index,
            tran: this.tran,
            icons: Icons,
            mobile: utils.isMobile,
            video: {
                current: true,
                pic: this.options.video.pic,
                screenshot: this.options.screenshot,
                airplay: utils.isSafari && !utils.isChrome ? this.options.airplay : false,
                chromecast: this.options.chromecast,
                preload: this.options.preload,
                url: this.options.video.url,
                subtitle: this.options.subtitle,
            },
        });

        for (const button of this.container.querySelectorAll<HTMLElement>('button[aria-keyshortcuts]')) {
            const tip = document.createElement('span');
            tip.className = 'neoplayer-shortcut-tip';
            tip.setAttribute('aria-hidden', 'true');
            const label = document.createElement('span');
            label.textContent = button.dataset.balloon ?? '';
            const key = document.createElement('kbd');
            key.textContent = button.getAttribute('aria-keyshortcuts');
            tip.append(label, key);
            button.append(tip);
        }

        // Typed helper: query and cast in one call
        const q = <T extends HTMLElement = HTMLElement>(sel: string): T => this.container.querySelector<T>(sel) as T;

        this.volumeBar = q('.neoplayer-volume-bar-inner');
        this.volumeBarWrap = q('.neoplayer-volume-bar');
        this.volumeBarWrapWrap = q('.neoplayer-volume-bar-wrap');
        this.volumeButton = q('.neoplayer-volume');
        this.volumeButtonIcon = q('.neoplayer-volume-icon');
        this.volumeIcon = q('.neoplayer-volume-icon .neoplayer-icon-content');
        this.playedBar = q('.neoplayer-played');
        this.loadedBar = q('.neoplayer-loaded');
        this.playedBarWrap = q('.neoplayer-bar-wrap');
        this.playedBarTime = q('.neoplayer-bar-time');
        this.danmaku = q('.neoplayer-danmaku');
        this.danmakuLoading = q('.neoplayer-danloading');
        this.video = q<HTMLVideoElement>('.neoplayer-video-current');
        this.bezel = q('.neoplayer-bezel-icon');
        this.playButton = q('.neoplayer-play-icon');
        this.playIcon = q('.neoplayer-play-icon .neoplayer-icon-content');
        this.mobilePlayButton = q('.neoplayer-mobile-play');
        this.videoWrap = q('.neoplayer-video-wrap');
        this.controllerMask = q('.neoplayer-controller-mask');
        this.ptime = q('.neoplayer-ptime');
        this.settingButton = q('.neoplayer-setting-icon');
        this.settingBox = q('.neoplayer-setting-box');
        this.mask = q('.neoplayer-mask');
        this.loop = q('.neoplayer-setting-loop');
        this.showDanmaku = q('.neoplayer-setting-showdan');
        this.showDanmakuToggle = q<HTMLInputElement>('.neoplayer-showdan-setting-input');
        this.unlimitDanmaku = q('.neoplayer-setting-danunlimit');
        this.unlimitDanmakuToggle = q<HTMLInputElement>('.neoplayer-danunlimit-setting-input');
        this.speedCurrent = q('.neoplayer-setting-speed-current');
        this.speedItem = this.container.querySelectorAll<HTMLElement>('.neoplayer-setting-speed-item');
        this.danmakuOpacityBar = q('.neoplayer-danmaku-bar-inner');
        this.danmakuOpacityBarWrap = q('.neoplayer-danmaku-bar');
        this.danmakuOpacityBarWrapWrap = q('.neoplayer-danmaku-bar-wrap');
        this.danmakuOpacityBox = q('.neoplayer-setting-danmaku');
        this.dtime = q('.neoplayer-dtime');
        this.speedIndicator = q('.neoplayer-speed-indicator');
        this.speedSliderTrack = q('.neoplayer-speed-slider-track');
        this.speedSliderFilled = q('.neoplayer-speed-slider-filled');
        this.speedSliderThumb = q('.neoplayer-speed-slider-thumb');
        this.speedSliderTicks = this.container.querySelectorAll<HTMLElement>('.neoplayer-speed-slider-tick');
        this.speedSliderBtnMinus = q('.neoplayer-speed-slider-btn-minus');
        this.speedSliderBtnPlus = q('.neoplayer-speed-slider-btn-plus');
        this.controller = q('.neoplayer-controller');
        this.commentInput = q<HTMLInputElement>('.neoplayer-comment-input');
        this.commentButton = q('.neoplayer-comment-icon');
        this.commentSettingBox = q('.neoplayer-comment-setting-box');
        this.commentSettingButton = q('.neoplayer-comment-setting-icon');
        this.commentSettingFill = q('.neoplayer-comment-setting-icon path');
        this.commentSendButton = q('.neoplayer-send-icon');
        this.commentSendFill = q('.neoplayer-send-icon path');
        this.commentColorSettingBox = q('.neoplayer-comment-setting-color');
        this.browserFullButton = q('.neoplayer-full-icon');
        this.webFullButton = q('.neoplayer-full-in-icon');
        this.menu = q('.neoplayer-menu');
        this.menuItem = this.container.querySelectorAll<HTMLElement>('.neoplayer-menu-item');
        this.camareButton = q('.neoplayer-camera-icon');
        this.airplayButton = q('.neoplayer-airplay-icon');
        this.chromecastButton = q('.neoplayer-chromecast-icon');
        this.subtitleButton = q('.neoplayer-subtitle-icon');
        this.subtitleButtonInner = q('.neoplayer-subtitle-icon .neoplayer-icon-content');
        this.subtitlesButton = q('.neoplayer-subtitles-icon');
        this.subtitlesBox = q('.neoplayer-subtitles-box');
        this.subtitlesItem = this.container.querySelectorAll<HTMLElement>('.neoplayer-subtitles-item');
        this.subtitle = q('.neoplayer-subtitle');
        this.subtrack = q<HTMLTrackElement>('.neoplayer-subtrack');
        this.barPreview = q('.neoplayer-bar-preview');
        this.barWrap = q('.neoplayer-bar-wrap');
        this.noticeList = q('.neoplayer-notice-list');
        this.infoPanel = q('.neoplayer-info-panel');
        this.infoPanelClose = q('.neoplayer-info-panel-close');
        this.infoPanelCopy = q('.neoplayer-info-panel-copy');
        this.infoVersion = q('.neoplayer-info-panel-item-version .neoplayer-info-panel-item-data');
        this.infoFPS = q('.neoplayer-info-panel-item-fps .neoplayer-info-panel-item-data');
        this.infoUrl = q('.neoplayer-info-panel-item-url .neoplayer-info-panel-item-data');
        this.infoCodecs = q('.neoplayer-info-panel-item-codecs .neoplayer-info-panel-item-data');
        this.infoBitrate = q('.neoplayer-info-panel-item-bitrate .neoplayer-info-panel-item-data');
        this.infoConnection = q('.neoplayer-info-panel-item-connection .neoplayer-info-panel-item-data');
        this.infoResolution = q('.neoplayer-info-panel-item-resolution .neoplayer-info-panel-item-data');
        this.infoDuration = q('.neoplayer-info-panel-item-duration .neoplayer-info-panel-item-data');
        this.infoFrames = q('.neoplayer-info-panel-item-frames .neoplayer-info-panel-item-data');
        this.infoBuffer = q('.neoplayer-info-panel-item-buffer .neoplayer-info-panel-item-data');
        this.infoPlayback = q('.neoplayer-info-panel-item-playback .neoplayer-info-panel-item-data');
        this.infoTracks = q('.neoplayer-info-panel-item-tracks .neoplayer-info-panel-item-data');
        this.infoDanmakuAmount = q('.neoplayer-info-panel-item-danmaku-amount .neoplayer-info-panel-item-data');
    }

    /** Create a notice element */
    static NewNotice(text: string, opacity: number, id?: string): HTMLElement {
        const notice = document.createElement('div');
        notice.classList.add('neoplayer-notice');
        notice.style.opacity = String(opacity);
        notice.textContent = text;
        if (id) notice.id = `neoplayer-notice-${id}`;
        return notice;
    }
}

export default PlayerElements;
