import type NeoPlayer from '../core/player';
import type { HlsLib } from '../types';

interface HlsError {
    fatal?: boolean;
    type?: string;
    details?: string;
    response?: { code?: number };
}

// hls.js handles nonfatal retries and buffer gaps. Only intervene once it stops.
export function bindHlsRecovery(player: NeoPlayer, video: HTMLVideoElement, lib: HlsLib, hls: InstanceType<HlsLib>, fail: () => void): () => void {
    const url = video.src;
    const delays = [1000, 2000, 4000];
    let retries = 0;
    let mediaRetries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;
    let waitingForNetwork = false;
    let reloadManifest = false;
    let lastPosition = video.currentTime;
    let played = 0;

    const active = () => !disposed && player.video === video && player.plugins.hls === hls;
    const retry = () => {
        timer = undefined;
        if (!active()) return;
        waitingForNetwork = !navigator.onLine;
        if (waitingForNetwork) {
            window.addEventListener('online', retry, { once: true });
            return;
        }
        retries++;
        if (reloadManifest) hls.loadSource(url);
        else hls.startLoad(video.currentTime || -1);
    };

    // A seek or a single decoded frame doesn't prove that playback has recovered.
    const progress = () => {
        const delta = video.currentTime - lastPosition;
        lastPosition = video.currentTime;
        if (!active() || video.seeking || video.paused || delta <= 0 || delta > 2) return;
        played += delta;
        if (played >= 10) {
            retries = mediaRetries = 0;
            played = 0;
        }
    };
    video.addEventListener('timeupdate', progress);

    const dispose = () => {
        disposed = true;
        clearTimeout(timer);
        window.removeEventListener('online', retry);
        video.removeEventListener('timeupdate', progress);
    };

    hls.on(lib.Events?.ERROR ?? 'hlsError', (_event: string, error: HlsError) => {
        if (!active() || !error.fatal) return;
        played = 0;
        if (error.type === (lib.ErrorTypes?.NETWORK_ERROR ?? 'networkError')) {
            const status = error.response?.code;
            const permanent = status && status >= 400 && status < 500 && ![408, 425, 429].includes(status);
            if (!permanent && retries < delays.length) {
                if (timer !== undefined || waitingForNetwork) return;
                reloadManifest = error.details === 'manifestLoadError' || error.details === 'manifestLoadTimeOut';
                timer = setTimeout(retry, delays[retries]);
                return;
            }
        } else if (error.type === (lib.ErrorTypes?.MEDIA_ERROR ?? 'mediaError') && mediaRetries < 1) {
            mediaRetries++;
            hls.recoverMediaError();
            return;
        }
        dispose();
        fail();
    });
    return dispose;
}
