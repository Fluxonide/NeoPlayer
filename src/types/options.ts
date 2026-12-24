import type { ApiBackend, DanmakuOptions } from './danmaku';
import type { PluginOptions, SubtitleOptions, VideoOptions } from './media';
import type { NeoPlayerInstance } from './player';

export interface ContextMenuItem {
    icon?: 'info' | 'keyboard' | 'author' | 'player';
    shortcut?: string;
    text?: string;
    key?: string;
    link?: string;
    click?: (player: NeoPlayerInstance) => void;
}

export interface HighlightItem {
    text: string;
    time: number;
}

export interface NeoPlayerOptions {
    container: HTMLElement;
    live?: boolean;
    autoplay?: boolean;
    theme?: string;
    loop?: boolean;
    lang?: string;
    screenshot?: boolean;
    rememberQuality?: boolean;
    airplay?: boolean;
    chromecast?: boolean;
    autoThumbnails?: boolean;
    hotkey?: boolean;
    globalHotkey?: boolean;
    preload?: 'none' | 'metadata' | 'auto';
    volume?: number;
    playbackSpeed?: number[];
    apiBackend?: ApiBackend;
    video: VideoOptions;
    subtitle?: SubtitleOptions;
    danmaku?: DanmakuOptions;
    contextmenu?: ContextMenuItem[];
    highlight?: HighlightItem[];
    mutex?: boolean;
    pluginOptions?: PluginOptions;
    preventClickToggle?: boolean;
    /** @deprecated use container */
    element?: HTMLElement;
}
