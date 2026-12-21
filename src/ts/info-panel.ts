/* global NEOPLAYER_VERSION GIT_HASH */
import { NeoPlayerInstance } from './types';
import Template from './template';
import utils from './utils';

interface WebkitVideoElement extends HTMLVideoElement {
    webkitDroppedFrameCount?: number;
    webkitDecodedFrameCount?: number;
    webkitVideoDecodedByteCount?: number;
    webkitAudioDecodedByteCount?: number;
    audioTracks?: { length: number; [index: number]: { enabled?: boolean; label?: string; language?: string } };
}

interface HlsLevel {
    bitrate?: number;
    videoCodec?: string;
    audioCodec?: string;
    codecs?: string;
    attrs?: Record<string, string>;
}

interface HlsPlugin {
    levels?: HlsLevel[];
    currentLevel?: number;
    loadLevel?: number;
    audioTrack?: number;
    audioTracks?: Array<{ audioCodec?: string; codec?: string }>;
    bandwidthEstimate?: number;
    bufferController?: {
        tracks?: {
            video?: { codec?: string; levelCodec?: string };
            audio?: { codec?: string; levelCodec?: string };
            audiovideo?: { codec?: string; levelCodec?: string };
        };
    };
}

interface DashPlugin {
    getQualityFor?: (type: string) => number;
    getBitrateInfoListFor?: (type: string) => Array<{ bitrate?: number }>;
    getCurrentTrackFor?: (type: string) => { codec?: string } | null;
    getAverageThroughput?: (type: string) => number;
}

interface FlvPlugin {
    mediaInfo?: {
        videoCodec?: string;
        audioCodec?: string;
        videoDataRate?: number;
        audioDataRate?: number;
        fps?: number;
        mimeType?: string;
    };
    statisticsInfo?: {
        speed?: number;
    };
}

class InfoPanel {
    private container: HTMLElement;
    private template: Template;
    private video: HTMLVideoElement;
    private player: NeoPlayerInstance;
    private lastDecodedBytes = 0;
    private lastBitrateTime = 0;
    private lastBitrateBps = 0;
    private lastTotalFrames = 0;
    private lastFpsTime = 0;
    private lastVideoFps = 0;

    constructor(player: NeoPlayerInstance) {
        this.container = player.template.infoPanel;
        this.template = player.template;
        this.video = player.video;
        this.player = player;

        this.template.infoPanelClose.addEventListener('click', () => {
            this.hide();
        });

        this.template.infoPanelCopy.addEventListener('click', () => {
            this.copyStats();
        });
    }

    get visible(): boolean {
        return !this.container.classList.contains('neoplayer-info-panel-hide');
    }

    show(): void {
        this.player.hotkey.hideHelp();
        this.update();
        this.player.timer.enable('info');
        this.container.classList.remove('neoplayer-info-panel-hide');
    }

    hide(): void {
        this.player.timer.disable('info');
        this.container.classList.add('neoplayer-info-panel-hide');
    }

    triggle(): void {
        if (!this.visible) {
            this.show();
        } else {
            this.hide();
        }
    }

    update(): void {
        const video = this.video;
        const url = this.player.options.video.url;
        const dpr = window.devicePixelRatio > 1 ? `@${window.devicePixelRatio.toFixed(1).replace(/\.0$/, '')}x` : '';

        this.template.infoVersion.textContent = `v${NEOPLAYER_VERSION}`;
        this.template.infoVersion.title = `v${NEOPLAYER_VERSION} ${GIT_HASH}`;
        this.template.infoUrl.textContent = url;
        this.template.infoUrl.title = url;
        this.template.infoResolution.textContent = `${video.clientWidth}x${video.clientHeight}${dpr} / ${video.videoWidth}x${video.videoHeight}`;
        this.template.infoFPS.textContent = this.formatVideoFPS();
        this.template.infoCodecs.textContent = this.formatCodecs(url);
        this.template.infoBitrate.textContent = this.formatBitrate();
        this.template.infoConnection.textContent = this.formatConnection();
        this.template.infoDuration.textContent = this.formatTimeDuration(video.currentTime, video.duration);
        this.template.infoFrames.textContent = this.formatFrameStats();
        this.template.infoBuffer.textContent = this.formatBufferHealth();

        const vol = video.muted ? 'Muted' : `${Math.round(video.volume * 100)}%`;
        const state = video.paused ? ' (Paused)' : '';
        this.template.infoPlayback.textContent = `${video.playbackRate}x | Vol ${vol}${state}`;
        this.template.infoTracks.textContent = this.formatTracks();

        if (this.player.options.danmaku) {
            this.template.infoDanmakuAmount.textContent = String(this.player.danmaku?.dan.length ?? 0);
        }
    }

    fps(_value: number): void {
        // Video FPS is updated via formatVideoFPS() on the 1s info tick.
    }

    private copyStats(): void {
        const items = this.container.querySelectorAll('.neoplayer-info-panel-item');
        const lines: string[] = [];
        items.forEach((item) => {
            const title = item.querySelector('.neoplayer-info-panel-item-title')?.textContent?.trim();
            const value = item.querySelector('.neoplayer-info-panel-item-data');
            const data = value === this.template.infoVersion ? this.template.infoVersion.title : value?.textContent?.trim();
            if (title && data) {
                lines.push(`${title}: ${data}`);
            }
        });
        const text = lines.join('\n');

        const flashCopied = (): void => {
            this.template.infoPanelCopy.textContent = 'Copied';
            setTimeout(() => {
                this.template.infoPanelCopy.textContent = 'Copy';
            }, 1500);
        };

        if (navigator.clipboard?.writeText) {
            navigator.clipboard
                .writeText(text)
                .then(flashCopied)
                .catch(() => {});
        }
    }

    private formatVideoFPS(): string {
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

    private formatTracks(): string {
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

    private formatCodecs(url: string): string {
        const hls = this.player.plugins.hls as HlsPlugin | undefined;
        if (hls?.levels && hls.levels.length > 0) {
            const idx = hls.currentLevel !== undefined && hls.currentLevel >= 0 ? hls.currentLevel : (hls.loadLevel ?? 0);
            const level = hls.levels[idx];
            if (level) {
                const audioTrackCodec = hls.audioTracks?.[hls.audioTrack ?? 0]?.audioCodec || hls.audioTracks?.[hls.audioTrack ?? 0]?.codec;
                const parts = [level.videoCodec, level.audioCodec || audioTrackCodec].filter(Boolean);
                if (parts.length > 0) return parts.join(' / ');
                if (level.codecs) return level.codecs;
                if (level.attrs?.CODECS) return level.attrs.CODECS;
            }
        }

        const hlsCodecs = this.player.plugins.hlsCodecs as { video?: string; audio?: string } | undefined;
        if (hlsCodecs) {
            const parts = [hlsCodecs.video, hlsCodecs.audio].filter(Boolean);
            if (parts.length > 0) return parts.join(' / ');
        }

        const bufTracks = hls?.bufferController?.tracks;
        if (bufTracks) {
            const vCodec = bufTracks.video?.levelCodec || bufTracks.video?.codec || bufTracks.audiovideo?.levelCodec || bufTracks.audiovideo?.codec;
            const aCodec = bufTracks.audio?.levelCodec || bufTracks.audio?.codec;
            const parts = [vCodec, aCodec].filter(Boolean);
            if (parts.length > 0) return parts.join(' / ');
        }

        const dash = this.player.plugins.dash as DashPlugin | undefined;
        if (dash?.getCurrentTrackFor) {
            const vCodec = dash.getCurrentTrackFor('video')?.codec;
            const aCodec = dash.getCurrentTrackFor('audio')?.codec;
            const parts = [vCodec, aCodec].filter(Boolean);
            if (parts.length > 0) return parts.join(' / ');
        }

        const flv = this.player.plugins.flvjs as FlvPlugin | undefined;
        if (flv?.mediaInfo) {
            const parts = [flv.mediaInfo.videoCodec, flv.mediaInfo.audioCodec].filter(Boolean);
            if (parts.length > 0) return parts.join(' / ');
            if (flv.mediaInfo.mimeType) return flv.mediaInfo.mimeType;
        }

        const isBlob = Boolean(this.video.currentSrc?.startsWith('blob:'));
        const effectiveSrc = this.video.currentSrc && !isBlob ? this.video.currentSrc : url;
        const cleanUrl = effectiveSrc.split(/[?#]/)[0].toLowerCase();
        const ext = cleanUrl.includes('.') ? cleanUrl.split('.').pop() : '';
        const mimeMap: Record<string, string> = {
            mp4: 'MP4 (video/mp4)',
            m4v: 'MP4 (video/mp4)',
            webm: 'WebM (video/webm)',
            ogv: 'Ogg (video/ogg)',
            ogg: 'Ogg (video/ogg)',
            mov: 'MOV (video/quicktime)',
            m3u8: isBlob ? 'HLS (MSE)' : 'HLS (application/vnd.apple.mpegurl)',
            mpd: isBlob ? 'DASH (MSE)' : 'DASH (application/dash+xml)',
            flv: isBlob ? 'FLV (MSE)' : 'FLV (video/x-flv)',
        };
        if (ext && mimeMap[ext]) {
            return isBlob ? mimeMap[ext] : `${mimeMap[ext]} · native`;
        }
        if (this.player.type === 'hls') {
            return 'HLS (MSE)';
        }
        return 'Native (browser-managed)';
    }

    private formatBitrate(): string {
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

    private formatConnection(): string {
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

    private formatBps(bps: number): string {
        if (bps >= 1_000_000) {
            return `${(bps / 1_000_000).toFixed(2)} Mbps`;
        }
        return `${Math.round(bps / 1000)} kbps`;
    }

    private formatTimeDuration(currentTime: number, duration: number): string {
        const cur = utils.secondToTime(currentTime);
        if (duration === Infinity) {
            return `${cur} / Live`;
        }
        if (Number.isFinite(duration) && duration > 0) {
            return `${cur} / ${utils.secondToTime(duration)} (${duration.toFixed(1)}s)`;
        }
        return `${cur} / 00:00`;
    }

    private formatFrameStats(): string {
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

    private formatBufferHealth(): string {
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

export default InfoPanel;
