import type { NeoPlayerInstance } from '../types';
import utils from '../core/utils';
import type { HlsPlugin, DashPlugin, FlvPlugin, WebkitVideoElement } from './plugin-stats';

export default class MediaStats {
    private lastDecodedBytes = 0;
    private lastBitrateTime = 0;
    private lastBitrateBps = 0;
    private lastTotalFrames = 0;
    private lastFpsTime = 0;
    private lastVideoFps = 0;

    constructor(private player: NeoPlayerInstance) {}

    private get video() {
        return this.player.video;
    }

    formatVideoFPS(): string {
        const hls = this.player.plugins.hls as HlsPlugin | undefined;
        if (hls?.levels && hls.levels.length > 0) {
            const idx = hls.currentLevel !== undefined && hls.currentLevel >= 0 ? hls.currentLevel : (hls.loadLevel ?? 0);
            const rate = hls.levels[idx]?.attrs?.['FRAME-RATE'];
            if (rate) return `${Number(rate).toFixed(2).replace(/\.00$/, '')} fps`;
        }

        const flv = this.player.plugins.flvjs as FlvPlugin | undefined;
        if (flv?.mediaInfo?.fps && flv.mediaInfo.fps > 0) {
            return `${flv.mediaInfo.fps.toFixed(2).replace(/\.00$/, '')} fps`;
        }

        const totalFrames = this.getTotalVideoFrames();
        if (totalFrames !== null) {
            const now = Date.now();
            if (this.lastFpsTime > 0 && now > this.lastFpsTime && totalFrames >= this.lastTotalFrames) {
                const dt = (now - this.lastFpsTime) / 1000;
                const measured = (totalFrames - this.lastTotalFrames) / dt;
                if (measured > 0) {
                    this.lastVideoFps = measured;
                }
            }
            this.lastTotalFrames = totalFrames;
            this.lastFpsTime = now;
            if (this.lastVideoFps > 0) {
                return `${this.lastVideoFps.toFixed(1)} fps (decoded)`;
            }
        }

        return 'N/A';
    }

    private getTotalVideoFrames(): number | null {
        if (typeof this.video.getVideoPlaybackQuality === 'function') {
            return this.video.getVideoPlaybackQuality().totalVideoFrames;
        }
        const wk = this.video as WebkitVideoElement;
        return typeof wk.webkitDecodedFrameCount === 'number' ? wk.webkitDecodedFrameCount : null;
    }

    formatTracks(): string {
        const parts: string[] = [];
        const wk = this.video as WebkitVideoElement;

        if (wk.audioTracks && wk.audioTracks.length > 0) {
            let activeAudio = '';
            for (let i = 0; i < wk.audioTracks.length; i++) {
                const t = wk.audioTracks[i];
                if (t.enabled) {
                    activeAudio = t.label || t.language || `#${i + 1}`;
                    break;
                }
            }
            parts.push(`Audio: ${activeAudio || wk.audioTracks.length}`);
        }

        const textTracks = this.video.textTracks;
        if (textTracks && textTracks.length > 0) {
            let activeSub = 'Off';
            for (let i = 0; i < textTracks.length; i++) {
                const t = textTracks[i];
                if (t.mode === 'showing') {
                    activeSub = t.label || t.language || 'On';
                    break;
                }
            }
            parts.push(`Sub: ${activeSub}`);
        } else {
            parts.push('Sub: None');
        }

        return parts.join(' | ');
    }

    formatBitrate(): string {
        const hls = this.player.plugins.hls as HlsPlugin | undefined;
        if (hls?.levels && hls.levels.length > 0) {
            const idx = hls.currentLevel !== undefined && hls.currentLevel >= 0 ? hls.currentLevel : (hls.loadLevel ?? 0);
            const bitrate = hls.levels[idx]?.bitrate;
            if (bitrate && bitrate > 0) {
                return this.formatBps(bitrate);
            }
        }

        const dash = this.player.plugins.dash as DashPlugin | undefined;
        if (dash?.getQualityFor && dash.getBitrateInfoListFor) {
            const q = dash.getQualityFor('video');
            const list = dash.getBitrateInfoListFor('video');
            const bitrate = list?.[q]?.bitrate;
            if (bitrate && bitrate > 0) {
                return this.formatBps(bitrate);
            }
        }

        const flv = this.player.plugins.flvjs as FlvPlugin | undefined;
        if (flv?.mediaInfo) {
            const totalKbps = (flv.mediaInfo.videoDataRate ?? 0) + (flv.mediaInfo.audioDataRate ?? 0);
            if (totalKbps > 0) {
                return this.formatBps(totalKbps * 1000);
            }
        }

        const wk = this.video as WebkitVideoElement;
        if (typeof wk.webkitVideoDecodedByteCount === 'number') {
            const totalBytes = wk.webkitVideoDecodedByteCount + (wk.webkitAudioDecodedByteCount ?? 0);
            const now = Date.now();
            if (this.lastBitrateTime > 0 && now > this.lastBitrateTime && totalBytes >= this.lastDecodedBytes) {
                const dt = (now - this.lastBitrateTime) / 1000;
                const bps = ((totalBytes - this.lastDecodedBytes) * 8) / dt;
                if (bps > 0) {
                    this.lastBitrateBps = bps;
                }
            }
            this.lastDecodedBytes = totalBytes;
            this.lastBitrateTime = now;
            if (this.lastBitrateBps > 0) {
                return `${this.formatBps(this.lastBitrateBps)} (decoded)`;
            }
        }

        return 'N/A';
    }

    formatConnection(): string {
        const hls = this.player.plugins.hls as HlsPlugin | undefined;
        const dash = this.player.plugins.dash as DashPlugin | undefined;
        const flv = this.player.plugins.flvjs as FlvPlugin | undefined;

        if (hls?.bandwidthEstimate && hls.bandwidthEstimate > 0) {
            return `${this.formatBps(hls.bandwidthEstimate)} est.`;
        }
        if (dash?.getAverageThroughput) {
            const tp = dash.getAverageThroughput('video');
            if (tp > 0) return `${this.formatBps(tp * 1000)} est.`;
        }
        if (flv?.statisticsInfo?.speed && flv.statisticsInfo.speed > 0) {
            return `${flv.statisticsInfo.speed.toFixed(1)} KB/s`;
        }

        return 'N/A';
    }

    formatBps(bps: number): string {
        if (bps >= 1_000_000) {
            return `${(bps / 1_000_000).toFixed(2)} Mbps`;
        }
        return `${Math.round(bps / 1000)} kbps`;
    }

    formatTimeDuration(currentTime: number, duration: number): string {
        const cur = utils.secondToTime(currentTime);
        if (duration === Infinity) {
            return `${cur} / Live`;
        }
        if (Number.isFinite(duration) && duration > 0) {
            return `${cur} / ${utils.secondToTime(duration)} (${duration.toFixed(1)}s)`;
        }
        return `${cur} / 00:00`;
    }

    formatFrameStats(): string {
        if (typeof this.video.getVideoPlaybackQuality === 'function') {
            const quality = this.video.getVideoPlaybackQuality();
            const dropped = quality.droppedVideoFrames;
            const total = quality.totalVideoFrames;
            if (total > 0) {
                const pct = ((dropped / total) * 100).toFixed(1);
                return `${dropped} / ${total} (${pct}%)`;
            }
            return `${dropped} / ${total}`;
        }

        const wk = this.video as WebkitVideoElement;
        if (typeof wk.webkitDroppedFrameCount === 'number' && typeof wk.webkitDecodedFrameCount === 'number') {
            const dropped = wk.webkitDroppedFrameCount;
            const total = wk.webkitDecodedFrameCount;
            const pct = total > 0 ? ((dropped / total) * 100).toFixed(1) : '0.0';
            return `${dropped} / ${total} (${pct}%)`;
        }

        return 'N/A';
    }

    formatBufferHealth(): string {
        const { buffered, currentTime, duration } = this.video;
        let ahead = 0;
        let totalBuffered = 0;

        for (let i = 0; i < buffered.length; i++) {
            const start = buffered.start(i);
            const end = buffered.end(i);
            totalBuffered += end - start;
            if (currentTime >= start - 0.1 && currentTime <= end) {
                ahead = Math.max(0, end - currentTime);
            }
        }

        if (Number.isFinite(duration) && duration > 0) {
            const pct = Math.min(100, (totalBuffered / duration) * 100).toFixed(0);
            return `${ahead.toFixed(1)}s ahead (${pct}% buffered)`;
        }
        return `${ahead.toFixed(1)}s ahead`;
    }
}
