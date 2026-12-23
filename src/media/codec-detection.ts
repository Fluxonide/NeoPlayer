import type { NeoPlayerInstance } from '../types';
import type { HlsPlugin, DashPlugin, FlvPlugin } from './plugin-stats';

export function detectCodecs(player: NeoPlayerInstance, url: string): string {
    const hls = player.plugins.hls as HlsPlugin | undefined;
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

    const hlsCodecs = player.plugins.hlsCodecs as { video?: string; audio?: string } | undefined;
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

    const dash = player.plugins.dash as DashPlugin | undefined;
    if (dash?.getCurrentTrackFor) {
        const vCodec = dash.getCurrentTrackFor('video')?.codec;
        const aCodec = dash.getCurrentTrackFor('audio')?.codec;
        const parts = [vCodec, aCodec].filter(Boolean);
        if (parts.length > 0) return parts.join(' / ');
    }

    const flv = player.plugins.flvjs as FlvPlugin | undefined;
    if (flv?.mediaInfo) {
        const parts = [flv.mediaInfo.videoCodec, flv.mediaInfo.audioCodec].filter(Boolean);
        if (parts.length > 0) return parts.join(' / ');
        if (flv.mediaInfo.mimeType) return flv.mediaInfo.mimeType;
    }

    const isBlob = Boolean(player.video.currentSrc?.startsWith('blob:'));
    const effectiveSrc = player.video.currentSrc && !isBlob ? player.video.currentSrc : url;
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
    if (player.type === 'hls') {
        return 'HLS (MSE)';
    }
    return 'Native (browser-managed)';
}
