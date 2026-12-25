import type NeoPlayer from '../core/player';
import type { HlsLib } from '../types';
import { showNotice } from '../ui/notifications';
import { bindHlsRecovery } from './hls-recovery';
import { preferredQuality } from './quality';
import { failQualitySwitch } from './quality-switching';

function attachHlsListeners(player: NeoPlayer, hlsInst: unknown): void {
    const hls = hlsInst as { levels?: { height?: number; bitrate?: number }[]; loadLevel: number; on?: (event: string, cb: (e: string, data: unknown) => void) => void };
    if (typeof hls?.on !== 'function') return;

    const win = window as typeof window & { Hls?: { Events?: Record<string, string> } };
    const refreshBuffer = () => {
        if (player.plugins.hls === hls && !player.moveBar) player.bar.updateBuffered(player.video);
    };
    hls.on(win.Hls?.Events?.FRAG_BUFFERED ?? 'hlsFragBuffered', refreshBuffer);
    hls.on(win.Hls?.Events?.BUFFER_FLUSHED ?? 'hlsBufferFlushed', refreshBuffer);
    if (player.options.rememberQuality && (player.options.video.quality?.length ?? 0) < 2) {
        hls.on(win.Hls?.Events?.MANIFEST_PARSED ?? 'hlsManifestParsed', () => {
            if (player.plugins.hls !== hls || !hls.levels || hls.levels.length < 2) return;
            const index = preferredQuality(hls.levels);
            if (index >= 0) hls.loadLevel = index;
            player.setting.updateQuality();
        });
    }
    type CodecTrack = { codec?: string; levelCodec?: string; container?: string };
    type CodecPayload = {
        video?: CodecTrack;
        audio?: CodecTrack;
        audiovideo?: CodecTrack;
        tracks?: { video?: CodecTrack; audio?: CodecTrack; audiovideo?: CodecTrack };
    };
    const captureHlsCodecs = (_event: string, raw: unknown): void => {
        if (player.plugins.hls !== hls) return;
        const data = raw as CodecPayload;
        const tracks = data?.tracks ?? data;
        const vCodec = tracks?.video?.levelCodec || tracks?.video?.codec || tracks?.audiovideo?.levelCodec || tracks?.audiovideo?.codec;
        const aCodec = tracks?.audio?.levelCodec || tracks?.audio?.codec;
        if (vCodec || aCodec) {
            player.plugins.hlsCodecs = { video: vCodec, audio: aCodec };
        }
    };

    hls.on(win.Hls?.Events?.BUFFER_CODECS ?? 'hlsBufferCodecs', captureHlsCodecs);
    hls.on(win.Hls?.Events?.BUFFER_CREATED ?? 'hlsBufferCreated', captureHlsCodecs);
}

// A quality switch keeps the previous source alive until the new one can play.
const sourceCleanup = new WeakMap<HTMLVideoElement, () => void>();

export function releaseSource(video: HTMLVideoElement): void {
    const cleanup = sourceCleanup.get(video);
    sourceCleanup.delete(video);
    cleanup?.();
}

export function initializeSource(player: NeoPlayer, video: HTMLVideoElement, type: string): void {
    player.type = type;
    player.hotkey.rememberVideoName(video);
    player.controller.setPreviewSource(video.src, type);

    if (player.options.video.customType?.[type]) {
        if (typeof player.options.video.customType[type] === 'function') {
            player.options.video.customType[type](player.video, player);
            if (player.plugins.hls) {
                attachHlsListeners(player, player.plugins.hls);
            }
        } else {
            console.error(`Illegal customType: ${type}`);
        }
        return;
    }

    if (player.type === 'auto') {
        if (/m3u8(#|\?|$)/i.exec(video.src)) {
            player.type = 'hls';
        } else if (/.flv(#|\?|$)/i.exec(video.src)) {
            player.type = 'flv';
        } else if (/.mpd(#|\?|$)/i.exec(video.src)) {
            player.type = 'dash';
        } else {
            player.type = 'normal';
        }
    }

    type FlvLib = { isSupported(): boolean; createPlayer(ds: unknown, cfg: unknown): { attachMediaElement(v: HTMLVideoElement): void; load(): void; unload(): void; detachMediaElement(): void; destroy(): void } };
    type DashLib = { MediaPlayer(): { create(): { initialize(v: HTMLVideoElement, src: string, autoplay: boolean, startTime: number): void; updateSettings(o: unknown): void; reset(): void } } };
    type WTLib = {
        WEBRTC_SUPPORT: boolean;
        new (opts: unknown): { add(id: string, cb: (t: { files: Array<{ name: string; renderTo(v: HTMLVideoElement, o: unknown): void }> }) => void): void; remove(id: string): void; destroy(): void };
    };

    const sourceError = (message: string) => {
        if (!player.switchingQuality) {
            showNotice(player, message, 3000, 1, 'video-error', 'warning');
            return;
        }
        // Let initVideo finish binding the candidate before restoring the previous video.
        queueMicrotask(() => {
            if (player.video === video) failQualitySwitch(player);
        });
    };

    const win = window as typeof window & { Hls?: HlsLib; flvjs?: FlvLib; dashjs?: DashLib; WebTorrent?: WTLib };

    // Prefer hls.js for selectable levels when the host provides it.
    if (player.type === 'hls' && !win.Hls?.isSupported() && (video.canPlayType('application/x-mpegURL') || video.canPlayType('application/vnd.apple.mpegURL'))) {
        player.type = 'normal';
    }

    switch (player.type) {
        case 'hls':
            if (win.Hls) {
                if (win.Hls.isSupported()) {
                    const defaultHlsConfig = {
                        maxBufferLength: 30,
                        maxMaxBufferLength: 600,
                        maxBufferSize: 60 * 1000 * 1000,
                        maxBufferHole: 0.5,
                        lowLatencyMode: false,
                        backBufferLength: 30,
                        fragLoadingTimeOut: 20000,
                        manifestLoadingTimeOut: 20000,
                        fragLoadingMaxRetry: 6,
                        fragLoadingMaxRetryTimeout: 64000,
                        levelLoadingMaxRetry: 6,
                        levelLoadingMaxRetryTimeout: 64000,
                        nudgeOffset: 0.1,
                        nudgeMaxRetry: 5,
                    };
                    const hls = new win.Hls(Object.assign(defaultHlsConfig, player.options.pluginOptions?.hls ?? {}));
                    player.plugins.hls = hls;
                    attachHlsListeners(player, hls);

                    const disposeRecovery = bindHlsRecovery(player, video, win.Hls, hls, () => {
                        if (player.switchingQuality) failQualitySwitch(player);
                        else {
                            player.pause();
                            releaseSource(video);
                            showNotice(player, player.tran('video-failed'), 3000, 1, 'video-error', 'warning');
                        }
                    });
                    sourceCleanup.set(video, () => {
                        disposeRecovery();
                        hls.destroy();
                        if (player.plugins.hls === hls) {
                            delete player.plugins.hls;
                            delete player.plugins.hlsCodecs;
                        }
                    });
                    hls.loadSource(video.src);
                    if (player.plugins.hls === hls) hls.attachMedia(video);
                } else {
                    sourceError('HLS unsupported');
                }
            } else {
                sourceError('HLS library missing');
            }
            break;

        case 'flv':
            if (win.flvjs) {
                if (win.flvjs.isSupported()) {
                    const flvPlayer = win.flvjs.createPlayer(Object.assign(player.options.pluginOptions?.flv?.mediaDataSource ?? {}, { type: 'flv', url: video.src }), player.options.pluginOptions?.flv?.config);
                    player.plugins.flvjs = flvPlayer;
                    flvPlayer.attachMediaElement(video);
                    flvPlayer.load();
                    sourceCleanup.set(video, () => {
                        flvPlayer.unload();
                        flvPlayer.detachMediaElement();
                        flvPlayer.destroy();
                        if (player.plugins.flvjs === flvPlayer) delete player.plugins.flvjs;
                    });
                } else {
                    sourceError('FLV unsupported');
                }
            } else {
                sourceError('FLV library missing');
            }
            break;

        case 'dash':
            if (win.dashjs) {
                const dashjsPlayer = win.dashjs.MediaPlayer().create();
                dashjsPlayer.initialize(video, video.src, false, 0);
                dashjsPlayer.updateSettings(player.options.pluginOptions?.dash ?? {});
                player.plugins.dash = dashjsPlayer;
                sourceCleanup.set(video, () => {
                    dashjsPlayer.reset();
                    if (player.plugins.dash === dashjsPlayer) delete player.plugins.dash;
                });
            } else {
                sourceError('DASH library missing');
            }
            break;

        case 'webtorrent':
            if (win.WebTorrent) {
                if (win.WebTorrent.WEBRTC_SUPPORT) {
                    player.container.classList.add('neoplayer-loading');
                    const client = new win.WebTorrent(player.options.pluginOptions?.webtorrent ?? {});
                    player.plugins.webtorrent = client;
                    const torrentId = video.src;
                    video.src = '';
                    video.preload = 'metadata';
                    const loaded = () => player.container.classList.remove('neoplayer-loading');
                    video.addEventListener('durationchange', loaded, { once: true });
                    client.add(torrentId, (torrent) => {
                        if (player.plugins.webtorrent !== client) return;
                        const file = torrent.files.find((f) => f.name.endsWith('.mp4'));
                        file?.renderTo(video, {
                            autoplay: player.options.autoplay,
                            controls: false,
                        });
                    });
                    sourceCleanup.set(video, () => {
                        video.removeEventListener('durationchange', loaded);
                        client.remove(torrentId);
                        client.destroy();
                        if (player.plugins.webtorrent === client) delete player.plugins.webtorrent;
                    });
                } else {
                    sourceError('WebTorrent unsupported');
                }
            } else {
                sourceError('WebTorrent library missing');
            }
            break;
    }
}
