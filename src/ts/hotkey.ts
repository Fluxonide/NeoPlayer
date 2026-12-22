import type { NeoPlayerInstance } from './types';

const seekOffsets = new Map([
    ['arrowleft', -5],
    ['arrowright', 5],
    ['a', -5],
    ['d', 5],
    ['j', -10],
    ['l', 10],
]);

class HotKey {
    private player: NeoPlayerInstance;
    private help?: HTMLDialogElement;
    private holdTimer?: number;
    private previousRate?: number;
    private pauseAfterBoost = false;
    private frameDuration = 1 / 30;
    private frameRequest?: { video: HTMLVideoElement; id: number };
    private videoNames = new WeakMap<HTMLVideoElement, string>();
    private doHotKeyHandler: (e: KeyboardEvent) => void;
    private cancelFullScreenHandler: (e: KeyboardEvent) => void;

    constructor(player: NeoPlayerInstance) {
        this.player = player;
        this.doHotKeyHandler = this.doHotKey.bind(this);
        this.cancelFullScreenHandler = this.cancelFullScreen.bind(this);

        if (this.player.options.hotkey) {
            document.addEventListener('keydown', this.doHotKeyHandler);
            document.addEventListener('keyup', this.releaseSpace);
            window.addEventListener('blur', this.cancelSpace);
            player.on('pause', this.cancelSpace);
            player.on('quality_start', this.cancelSpace);
            player.on('emptied', () => {
                this.cancelSpace();
                this.help?.remove();
                this.help = undefined;
            });
            player.on('loadedmetadata', () => this.measureFrames());
        }
        document.addEventListener('keydown', this.cancelFullScreenHandler);
    }

    private cancelSpace = (): void => {
        window.clearTimeout(this.holdTimer);
        this.holdTimer = undefined;
        const rate = this.previousRate;
        const shouldPause = this.pauseAfterBoost;
        this.pauseAfterBoost = false;
        this.previousRate = undefined;
        if (rate !== undefined && this.player._savedPlaybackRate === 2) this.player.speed(rate, false);
        if (shouldPause && !this.player.video.paused) this.player.pause();
        this.player.container.classList.remove('neoplayer-boosting');
    };

    private releaseSpace = (event: KeyboardEvent): void => {
        if (event.key !== ' ' || this.holdTimer === undefined) return;
        const tap = this.previousRate === undefined;
        this.cancelSpace();
        if (tap) this.player.toggle();
    };

    private measureFrames(): void {
        const { video, options } = this.player;
        this.frameDuration = 1 / 30;
        this.cancelMeasurement();
        if (options.live || !video.requestVideoFrameCallback) return;
        const fps = options.video.fps;
        if (fps && Number.isFinite(fps) && fps > 0) return;
        let previous: VideoFrameCallbackMetadata | undefined;
        let attempts = 12;
        const sample: VideoFrameRequestCallback = (_, frame) => {
            if (this.player.video !== video || !attempts--) return;
            if (previous && frame.presentedFrames === previous.presentedFrames + 1) {
                const delta = frame.mediaTime - previous.mediaTime;
                if (delta >= 1 / 240 && delta <= 0.1) {
                    this.frameDuration = delta;
                    this.frameRequest = undefined;
                    return;
                }
            }
            previous = frame;
            this.frameRequest = { video, id: video.requestVideoFrameCallback(sample) };
        };
        this.frameRequest = { video, id: video.requestVideoFrameCallback(sample) };
    }

    private cancelMeasurement(): void {
        if (this.frameRequest) this.frameRequest.video.cancelVideoFrameCallback(this.frameRequest.id);
        this.frameRequest = undefined;
    }

    hideHelp(): void {
        this.help?.close();
    }

    toggleHelp(): void {
        if (this.help?.open) {
            this.help.close();
            return;
        }
        if (!this.help) {
            const rows = [
                ['Play or pause', 'Space / K'],
                ...(!this.player.options.live
                    ? [
                          ['Hold for 2×', 'Space'],
                          ['Frame step (paused)', ', / .'],
                          ...(this.player.options.video.chapters?.length ? [['Previous / next chapter', '[ / ]']] : []),
                          ['Seek 5 seconds', '← → / A D'],
                          ['Seek 10 seconds', 'J / L'],
                          ['Jump to 0–90%', '0–9'],
                      ]
                    : []),
                ['Adjust volume', '↑ ↓ / E Q'],
                ['Mute', 'M'],
                ['Speed ±0.1×', '+ / −'],
                ['Speed ±0.05×', 'Shift + W / S'],
                ['Normal speed', 'R'],
                ['Fullscreen', 'F'],
                ['Web fullscreen', 'T'],
                ['Save frame', 'P'],
                ['Close shortcuts', 'Esc / ?'],
            ];
            const dialog = document.createElement('dialog');
            dialog.className = 'neoplayer-panel neoplayer-shortcuts';
            dialog.setAttribute('aria-label', 'Keyboard shortcuts');
            dialog.innerHTML = `<div class="neoplayer-panel-header"><span>Keyboard shortcuts</span><button type="button" class="neoplayer-panel-close" aria-label="Close shortcuts">×</button></div>
                <dl>${rows.map(([action, keys]) => `<div><dt>${action}</dt><dd><kbd>${keys}</kbd></dd></div>`).join('')}</dl>`;
            dialog.querySelector('button')!.addEventListener('click', () => dialog.close());
            this.player.container.append(dialog);
            this.help = dialog;
        }
        this.player.infoPanel.hide();
        this.help.show();
    }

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
            this.player.notice(`✓ ${this.player.tran('screenshot')}`, 1200);
        });
    }

    /**
     * Change playback speed by a delta, clamped to [0.25, 2.0]
     */
    changeSpeed(delta: number): void {
        let newRate = this.player.video.playbackRate + delta;
        newRate = Math.max(0.25, Math.min(2.0, newRate));
        newRate = Math.round(newRate * 100) / 100;
        this.player.speed(newRate);
    }

    /** Reset playback speed to 1× */
    resetSpeed(): void {
        this.player.speed(1.0);
    }

    /** Seek to a percentage of the total duration */
    seekToPercent(percent: number): void {
        if (!this.player.moveBar && this.player.video.duration) {
            const time = (percent / 100) * this.player.video.duration;
            this.player.seek(time);
            if (this.player.controller.isShow()) this.player.controller.setAutoHide();
        }
    }

    private doHotKey(e: KeyboardEvent): void {
        if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;

        const target = e.composedPath()[0];
        const inside = target instanceof Element && this.player.container.contains(target);
        if (!inside && !this.player.focus && !this.player.options.globalHotkey) return;
        if (target instanceof HTMLElement && target.isContentEditable) return;
        if (target instanceof Element) {
            if (target.closest('input, textarea, select, [role="textbox"], [role="slider"], [role="combobox"]')) return;
            if (!inside && target.closest('.neoplayer, button, a[href], summary, [role="button"]')) return;
            if (e.key === ' ') {
                const control = target.closest('button, a[href], summary, [role="button"]');
                const { playButton, mobilePlayButton } = this.player.template;
                if (control && control !== playButton && control !== mobilePlayButton) return;
            }
        }

        if (e.key === '?') {
            e.preventDefault();
            if (!e.repeat) this.toggleHelp();
            return;
        }

        const key = e.key.toLowerCase();
        if (e.shiftKey && key !== '+' && key !== 'w' && key !== 's') return;
        const player = this.player;
        const offset = seekOffsets.get(key);
        if (offset !== undefined || /^[0-9]$/.test(key)) {
            if (player.options.live || !Number.isFinite(player.video.duration) || player.video.duration <= 0) return;
            e.preventDefault();
            if (offset !== undefined) {
                player.controller.seekBy(offset);
            } else {
                this.seekToPercent(Number(key) * 10);
            }
            return;
        }

        switch (key) {
            case 'arrowup':
            case 'arrowdown':
            case 'q':
            case 'e':
                player.volume(player.volume() + (key === 'arrowup' || key === 'e' ? 0.1 : -0.1));
                break;
            case 'w':
            case 's':
                if (!e.shiftKey) return;
                this.changeSpeed(key === 'w' ? 0.05 : -0.05);
                break;
            case '+':
            case '=':
            case '-':
                this.changeSpeed(key === '-' ? -0.1 : 0.1);
                break;
            case 'r':
                if (!e.repeat) this.resetSpeed();
                break;
            case ' ':
                if (e.repeat || this.holdTimer !== undefined) break;
                if (player.options.live) {
                    player.toggle();
                } else {
                    this.holdTimer = window.setTimeout(() => {
                        this.pauseAfterBoost = player.paused;
                        this.previousRate = player.video.playbackRate;
                        player.container.classList.add('neoplayer-boosting');
                        player.template.bezel.getAnimations().forEach((animation) => animation.cancel());
                        player.controller.hide();
                        player.speed(2, false);
                        if (this.pauseAfterBoost) player.play();
                    }, 350);
                }
                break;
            case ',':
            case '.': {
                if (!player.paused || player.options.live || !Number.isFinite(player.video.duration)) return;
                const fps = player.options.video.fps;
                const step = fps && Number.isFinite(fps) && fps > 0 ? 1 / fps : this.frameDuration;
                player.seek(player.video.currentTime + (key === '.' ? step : -step), true);
                break;
            }
            case '[':
            case ']':
                if (!player.controller.jumpChapter(key === ']' ? 1 : -1)) return;
                break;
            case 'k':
                if (!e.repeat) player.toggle();
                break;
            case 'f':
            case 't':
                if (!e.repeat) player.fullScreen.toggle(key === 'f' ? 'browser' : 'web');
                break;
            case 'm':
                if (!e.repeat) player.toggleMute();
                break;
            case 'p':
                if (!e.repeat) this.takeScreenshot();
                break;
            default:
                return;
        }
        e.preventDefault();
    }

    private cancelFullScreen(e: KeyboardEvent): void {
        if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || e.repeat) return;
        if (this.help?.open || this.player.infoPanel.visible) {
            e.preventDefault();
            this.hideHelp();
            this.player.infoPanel.hide();
            return;
        }
        if (this.player.fullScreen.isFullScreen('web')) {
            e.preventDefault();
            this.player.fullScreen.cancel('web');
        }
    }

    destroy(): void {
        this.cancelSpace();
        this.cancelMeasurement();
        document.removeEventListener('keyup', this.releaseSpace);
        window.removeEventListener('blur', this.cancelSpace);
        this.help?.remove();
        if (this.player.options.hotkey) {
            document.removeEventListener('keydown', this.doHotKeyHandler);
        }
        document.removeEventListener('keydown', this.cancelFullScreenHandler);
    }
}

export default HotKey;
