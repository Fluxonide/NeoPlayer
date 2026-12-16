import type { HlsLib } from './types';

export default class AutoThumbnails {
    private frames = new Map<number, HTMLCanvasElement>();
    private decoder?: HTMLVideoElement;
    private hls?: InstanceType<HlsLib>;
    private target?: number;
    private pending?: number;
    private idleTimer?: number;
    private loadTimer?: number;

    constructor(
        private preview: HTMLElement,
        private source: string,
        private isHls: boolean,
        private hlsOptions?: Record<string, unknown>
    ) {}

    get visible(): boolean {
        return this.target !== undefined;
    }

    move(x: number, width: number, time: number, duration: number): void {
        if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(time)) return;
        clearTimeout(this.idleTimer);
        this.preview.style.left = `${Math.max(80, Math.min(width - 80, x))}px`;
        const target = Math.min(Math.floor(time), Math.max(0, duration - 0.1));
        if (target === this.target) return;
        this.target = target;
        const frame = this.frames.get(target);
        if (frame) this.display(frame);
        else if (!this.decoder) this.openDecoder(target);
        else this.seek();
    }

    private openDecoder(startPosition: number): void {
        const video = document.createElement('video');
        this.decoder = video;
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';
        video.onloadedmetadata = () => this.seek();
        video.onseeked = video.onloadeddata = video.oncanplay = () => this.capture(video);
        video.onerror = () => this.release();
        this.loadTimer = window.setTimeout(() => this.release(), 15000);

        const { Hls } = window as Window & { Hls?: HlsLib };
        if (this.isHls && Hls?.isSupported()) {
            const hls = new Hls({
                ...this.hlsOptions,
                autoStartLoad: true,
                startPosition,
                startLevel: 0,
                maxBufferLength: 2,
                maxMaxBufferLength: 4,
                backBufferLength: 0,
            });
            this.hls = hls;
            hls.on(Hls.Events?.ERROR ?? 'hlsError', (_, error) => {
                if (error.fatal && this.decoder === video) this.release();
            });
            hls.loadSource(this.source);
            hls.attachMedia(video);
        } else {
            video.src = this.source;
        }
    }

    private seek(): void {
        if (!this.decoder?.readyState || this.pending !== undefined || this.target === undefined || this.frames.has(this.target)) return;
        clearTimeout(this.loadTimer);
        this.loadTimer = window.setTimeout(() => this.release(), 15000);
        this.pending = this.target;
        this.decoder.currentTime = this.pending;
    }

    private capture(video: HTMLVideoElement): void {
        if (video !== this.decoder || video.seeking || video.readyState < 2 || !video.videoWidth || this.pending === undefined) return;
        if (Math.abs(video.currentTime - this.pending) > 0.5) return;
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 180;
        const context = canvas.getContext('2d');
        if (!context) return;
        const scale = Math.min(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
        const width = video.videoWidth * scale;
        const height = video.videoHeight * scale;
        context.drawImage(video, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
        clearTimeout(this.loadTimer);
        const oldest = this.frames.keys().next().value;
        if (this.frames.size >= 40 && oldest !== undefined) this.frames.delete(oldest);
        this.frames.set(this.pending, canvas);
        this.pending = undefined;

        // Finish one seek at a time, then catch up to the latest pointer position.
        if (this.target === undefined) return;
        this.display(this.frames.get(this.target) ?? canvas);
        this.seek();
    }

    private display(frame: HTMLCanvasElement): void {
        this.preview.replaceChildren(frame);
        this.preview.classList.add('neoplayer-auto-thumbnail');
    }

    hide(): void {
        this.target = undefined;
        this.preview.classList.remove('neoplayer-auto-thumbnail');
        clearTimeout(this.idleTimer);
        this.idleTimer = window.setTimeout(() => this.release(), 5000);
    }

    private release(): void {
        clearTimeout(this.loadTimer);
        this.pending = undefined;
        const video = this.decoder;
        this.decoder = undefined;
        this.hls?.destroy();
        this.hls = undefined;
        if (video) {
            video.onloadedmetadata = video.onseeked = video.onloadeddata = video.oncanplay = video.onerror = null;
            video.removeAttribute('src');
            video.load();
        }
    }

    destroy(): void {
        clearTimeout(this.idleTimer);
        this.release();
        this.frames.clear();
        this.preview.classList.remove('neoplayer-auto-thumbnail');
        this.preview.replaceChildren();
    }
}
