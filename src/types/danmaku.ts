import type { NeoPlayerInstance } from './player';

export type DanmakuType = 0 | 1 | 2 | 'right' | 'top' | 'bottom';

export interface DanmakuItem {
    time: number;
    type: DanmakuType;
    color: number;
    author: string;
    text: string;
}

export interface DanmakuAPIOptions {
    id: string;
    address: string;
    token?: string;
    maximum?: number;
    addition?: string[];
    user?: string;
    speedRate?: number;
}

export interface DanmakuOptions {
    id: string;
    api: string;
    token?: string;
    maximum?: number;
    addition?: string[];
    user?: string;
    unlimited?: boolean;
    speedRate?: number;
    /** CSS value for bottom margin of the danmaku area, e.g. '60px' */
    bottom?: string;
}

export interface ApiSendOptions {
    url: string;
    data: DanmakuItem;
    success?: (data: unknown) => void;
    error?: (msg?: string) => void;
}

export interface ApiReadOptions {
    url: string;
    success?: (data: DanmakuItem[]) => void;
    error?: (msg?: string) => void;
}

export interface ApiBackend {
    send: (options: ApiSendOptions) => void;
    read: (options: ApiReadOptions) => void;
}

export interface DanmakuConstructorOptions {
    player: NeoPlayerInstance;
    container: HTMLElement;
    opacity: number;
    callback: () => void;
    error: (msg?: string) => void;
    apiBackend: ApiBackend;
    borderColor: string;
    height: number;
    time: () => number;
    unlimited: number;
    api: DanmakuAPIOptions;
    events: import('../core/events').default;
    tran: (key: string) => string;
}
