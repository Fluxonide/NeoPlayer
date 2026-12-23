import utils from './utils';
import { NeoPlayerInstance, UserKey, UserStorageMap, UserDefaults } from '../types';

class Preferences {
    private readonly storageName: UserStorageMap;
    private readonly default: UserDefaults;
    private data: Record<UserKey, number>;

    constructor(player: NeoPlayerInstance) {
        this.storageName = {
            opacity: 'neoplayer-danmaku-opacity',
            volume: 'neoplayer-volume',
            unlimited: 'neoplayer-danmaku-unlimited',
            danmaku: 'neoplayer-danmaku-show',
            subtitle: 'neoplayer-subtitle-show',
        };

        this.default = {
            opacity: 0.7,
            volume: Object.prototype.hasOwnProperty.call(player.options, 'volume') ? (player.options.volume ?? 0.7) : 0.7,
            unlimited: (player.options.danmaku?.unlimited ? 1 : 0) || 0,
            danmaku: 1,
            subtitle: 1,
        };

        this.data = {} as Record<UserKey, number>;
        this.init();
    }

    private init(): void {
        (Object.keys(this.storageName) as UserKey[]).forEach((item) => {
            const name = this.storageName[item];
            const stored = utils.storage.get(name);
            this.data[item] = parseFloat(stored !== null ? stored : String(this.default[item]));
        });
    }

    get(key: UserKey): number {
        return this.data[key];
    }

    set(key: UserKey, value: number): void {
        this.data[key] = value;
        utils.storage.set(this.storageName[key], value);
    }
}

export default Preferences;
