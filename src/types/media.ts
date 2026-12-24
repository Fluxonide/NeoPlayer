import type { NeoPlayerInstance } from './player';

export interface VideoQualityOption {
    height?: number;
    name: string;
    url: string;
    type?: string;
}

export interface SubtitleUrlItem {
    subtitle: string;
    lang?: string;
    name?: string;
}

export interface SubtitleOptions {
    url: string | SubtitleUrlItem[];
    type?: string;
    fontSize?: string;
    bottom?: string;
    color?: string;
    index?: number;
    defaultSubtitle?: string | number;
}

export interface VideoOptions {
    /** Stable, non-sensitive identifier for saving the playback position locally. */
    resumeId?: string;
    /** Frames per second for paused frame stepping. */
    fps?: number;
    /** Chapter start times in seconds. */
    chapters?: { time: number; title: string }[];
    url: string;
    /** Optional screenshot filename prefix, with or without a media extension. */
    name?: string;
    pic?: string;
    type?: string;
    quality?: VideoQualityOption[];
    defaultQuality?: number;
    thumbnails?: string;
    customType?: Record<string, (video: HTMLVideoElement, player: NeoPlayerInstance) => void>;
}

export interface HlsError {
    fatal?: boolean;
    type?: string;
    details?: string;
    response?: { code?: number };
}

export type HlsLib = {
    isSupported(): boolean;
    Events?: Record<string, string>;
    ErrorTypes?: Record<string, string>;
    ErrorDetails?: Record<string, string>;
    new (
        opts: unknown
    ): {
        loadSource(src: string): void;
        attachMedia(v: HTMLVideoElement): void;
        destroy(): void;
        startLoad(position?: number): void;
        recoverMediaError(): void;
        on(event: string, cb: (e: string, data: HlsError) => void): void;
    };
};

export interface PluginOptions {
    hls?: Record<string, unknown>;
    flv?: {
        mediaDataSource?: Record<string, unknown>;
        config?: Record<string, unknown>;
    };
    dash?: Record<string, unknown>;
    webtorrent?: Record<string, unknown>;
}
