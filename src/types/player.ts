import type { DanmakuOptions } from './danmaku';
import type { VideoQualityOption, VideoOptions } from './media';
import type { NeoPlayerOptions } from './options';
import type { AllEventName, EventCallback } from './events';

export interface NeoPlayerInstance {
    options: NeoPlayerOptions;
    video: HTMLVideoElement;
    prevVideo: HTMLVideoElement | null;
    container: HTMLElement;
    paused: boolean;
    focus: boolean;
    moveBar: boolean;
    type: string;
    qualityIndex: number;
    prevIndex: number;
    quality: VideoQualityOption | undefined;
    switchingQuality: boolean;
    arrow: boolean;
    noticeList: Record<string, ReturnType<typeof setTimeout> | null>;
    _savedPlaybackRate: number;
    plugins: Record<string, unknown>;
    docClickFun: (() => void) | null;
    containerClickFun: (() => void) | null;

    // Sub-modules
    tran: (key: string) => string;
    events: import('../core/events').default;
    user: import('../core/preferences').default;
    template: import('../ui/player-elements').default;
    bar: import('../controls/progress-bars').default;
    bezel: import('../ui/playback-feedback').default;
    fullScreen: import('../media/fullscreen').default;
    controller: import('../controls/playback-controls').default;
    danmaku?: import('../danmaku/renderer').default;
    comment?: import('../danmaku/comment-input').default;
    setting: import('../controls/settings').default;
    hotkey: import('../controls/keyboard-shortcuts').default;
    contextmenu: import('../controls/context-menu').default;
    infoPanel: import('../ui/info-panel').default;
    timer: import('../core/playback-monitor').default;
    subtitle?: import('../captions/subtitle-renderer').default;
    subtitles?: import('../captions/subtitle-menu').default;

    // Methods
    play(fromNative?: boolean): void;
    pause(fromNative?: boolean): void;
    toggle(): void;
    seek(time: number, nonotice?: boolean): void;
    volume(percentage?: number, nostorage?: boolean, nonotice?: boolean): number;
    speed(rate: number, showFeedback?: boolean): void;
    toggleMute(): void;
    switchVolumeIcon(showFeedback?: boolean): void;
    notice(text: string, time?: number, opacity?: number, id?: string): void;
    resize(): void;
    destroy(): void;
    on(name: AllEventName, callback: EventCallback): void;
    initVideo(video: HTMLVideoElement, type: string): void;
    initMSE(video: HTMLVideoElement, type: string): void;
    switchQuality(index: number | string): void;
    switchVideo(video: VideoOptions, danmakuAPI?: DanmakuOptions): void;
}
