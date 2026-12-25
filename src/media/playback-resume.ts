import utils from '../core/utils';
import type { NeoPlayerInstance } from '../types';
import { showNotice } from '../ui/notifications';

// Only store positions for titles explicitly identified by the host.
export default class PlaybackResume {
    private key?: string;
    private ready = false;
    private lastSave = 0;

    constructor(private player: NeoPlayerInstance) {
        player.on('loadedmetadata', () => this.restore());
        player.on('durationchange', () => this.restore());
        player.on('timeupdate', () => {
            if (Date.now() - this.lastSave >= 5000) this.save();
        });
        player.on('pause', this.save);
        player.on('ended', this.save);
        window.addEventListener('pagehide', this.save);
    }

    reset(id?: string): void {
        this.save();
        this.key = id && !this.player.options.live ? `neoplayer:resume:${id}` : undefined;
        this.ready = false;
    }

    private restore(): void {
        const { video } = this.player;
        if (!this.key || this.ready || video.readyState < 1 || !Number.isFinite(video.duration) || video.duration <= 0) return;
        this.ready = true;
        this.lastSave = Date.now();
        if (video.currentTime > 0) return;
        let position: number;
        try {
            position = Number(localStorage.getItem(this.key));
        } catch {
            return;
        }
        if (position >= 5 && position < video.duration - 5) {
            this.player.seek(position, true);
            showNotice(this.player, `Resumed at ${utils.secondToTime(position)}`, 1600, 1, 'resume', 'check');
        }
    }

    private save = (): void => {
        const { video } = this.player;
        if (!this.key || !this.ready || this.player.switchingQuality || !Number.isFinite(video.duration)) return;
        this.lastSave = Date.now();
        try {
            if (video.ended || video.currentTime < 5 || video.duration - video.currentTime <= 5) {
                localStorage.removeItem(this.key);
            } else {
                localStorage.setItem(this.key, String(video.currentTime));
            }
        } catch {
            // Storage may be blocked or full. Playback should continue.
        }
    };

    destroy(): void {
        this.reset();
        window.removeEventListener('pagehide', this.save);
    }
}
