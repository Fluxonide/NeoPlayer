import type { NeoPlayerOptions } from './options';

export type BarType = 'volume' | 'played' | 'loaded' | 'danmaku';
export type BarDirection = 'width' | 'height';

export type FullScreenType = 'browser' | 'web';

export interface ScrollPosition {
    left: number;
    top: number;
}

export interface ThumbnailsOptions {
    container: HTMLElement;
    barWidth: number;
    url: string;
    events: import('../core/events').default;
}

export interface TemplateConstructorOptions {
    container: HTMLElement;
    options: NeoPlayerOptions;
    index: number;
    tran: (key: string) => string;
}
