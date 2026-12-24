import type { NeoPlayerInstance } from '../types';

export default class Screenshots {
    private videoNames = new WeakMap<HTMLVideoElement, string>();

    constructor(private player: NeoPlayerInstance) {}

    // Remember the filename before an HLS adapter replaces the URL with a blob.
    rememberVideoName(video: HTMLVideoElement): void {
        this.videoNames.delete(video);
        if (!video.src || /^(blob|data):/i.test(video.src)) return;
        try {
            const path = new URL(video.src).pathname;
            const file = decodeURIComponent(path.slice(path.lastIndexOf('/') + 1));
            const name = file
                .replace(/\.[a-z0-9]{2,5}$/i, '')
                .replace(/[<>:"/\\|?*]/g, '_')
                .trim();
            if (!name || !file.includes('.') || /^(?:index|master|playlist|manifest|stream|chunklist)(?:[-_.].*)?$/i.test(name)) return;
            this.videoNames.set(video, name);
        } catch {
            // Malformed URLs use the default screenshot prefix.
        }
    }

    /** Take a screenshot of the current video frame and download it */
    takeScreenshot(): void {
        const video = this.player.video;
        if (video.readyState < 2 || !video.videoWidth) return;

        const totalMs = Math.round(video.currentTime * 1000);
        const hours = Math.floor(totalMs / 3600000);
        const minutes = Math.floor(totalMs / 60000) % 60;
        const seconds = Math.floor(totalMs / 1000) % 60;
        const time = [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join('-');
        const milliseconds = String(totalMs % 1000).padStart(3, '0');
        // The host may resolve a download's title after playback starts.
        const title = this.player.options.video.name
            ?.trim()
            .replace(/\.(mp4|m4v|mov|mkv|webm|avi|flv|wmv|ogg|ogv|ts|m3u8|mpd)$/i, '')
            .replace(/[<>:"/\\|?*]/g, '_')
            .trim();
        const prefix = title || this.videoNames.get(video) || 'NeoPlayer';
        // Leave room for the timestamp and extension within a 255-byte filename.
        const encoder = new TextEncoder();
        let name = '';
        let bytes = 0;
        for (const char of prefix) {
            bytes += encoder.encode(char).length;
            if (bytes > 235) break;
            name += char;
        }
        const filename = `${name}_${time}-${milliseconds}.png`;

        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext('2d');
        if (!context) return;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
            if (!blob) return;
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            this.player.events.trigger('screenshot', link.href);
            URL.revokeObjectURL(link.href);
            this.player.notice(`${this.player.tran('screenshot')} · ${time.replace(/-/g, ':')}`, 1200, undefined, 'screenshot');
        });
    }
}
