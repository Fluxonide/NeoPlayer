export type UserKey = 'opacity' | 'volume' | 'unlimited' | 'danmaku' | 'subtitle';

export interface UserStorageMap {
    opacity: string;
    volume: string;
    unlimited: string;
    danmaku: string;
    subtitle: string;
}

export interface UserDefaults {
    opacity: number;
    volume: number;
    unlimited: number;
    danmaku: number;
    subtitle: number;
}
