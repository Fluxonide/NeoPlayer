export interface WebkitVideoElement extends HTMLVideoElement {
    webkitDroppedFrameCount?: number;
    webkitDecodedFrameCount?: number;
    webkitVideoDecodedByteCount?: number;
    webkitAudioDecodedByteCount?: number;
    audioTracks?: { length: number; [index: number]: { enabled?: boolean; label?: string; language?: string } };
}

export interface HlsLevel {
    bitrate?: number;
    videoCodec?: string;
    audioCodec?: string;
    codecs?: string;
    attrs?: Record<string, string>;
}

export interface HlsPlugin {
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

export interface DashPlugin {
    getQualityFor?: (type: string) => number;
    getBitrateInfoListFor?: (type: string) => Array<{ bitrate?: number }>;
    getCurrentTrackFor?: (type: string) => { codec?: string } | null;
    getAverageThroughput?: (type: string) => number;
}

export interface FlvPlugin {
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
