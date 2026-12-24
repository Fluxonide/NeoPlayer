import Screenshots from '../media/screenshots';
import type { NeoPlayerInstance } from '../types';
import { closePlayerMenus, rememberFocus } from '../ui/panel-focus';
import { symbol } from '../ui/symbols';

const seekOffsets = new Map([
    ['arrowleft', -5],
    ['arrowright', 5],
    ['a', -5],
    ['d', 5],
    ['j', -10],
    ['l', 10],
]);

class KeyboardShortcuts {
    private restoreFocus?: () => void;
    private player: NeoPlayerInstance;
    private help?: HTMLDialogElement;
    private holdTimer?: number;
    private previousRate?: number;
    private pauseAfterBoost = false;
    private frameDuration = 1 / 30;
    private frameRequest?: { video: HTMLVideoElement; id: number };
    private readonly screenshots: Screenshots;
    private doHotKeyHandler: (e: KeyboardEvent) => void;
    private cancelFullScreenHandler: (e: KeyboardEvent) => void;

    constructor(player: NeoPlayerInstance) {
        this.player = player;
        this.screenshots = new Screenshots(player);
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
                this.hideHelp();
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
        if (!this.help?.open) return;
        this.help.close();
        this.restoreFocus?.();
        this.restoreFocus = undefined;
    }

    toggleHelp(): void {
        if (this.help?.open) {
            this.hideHelp();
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
            dialog.innerHTML = `<div class="neoplayer-panel-header"><span>Keyboard shortcuts</span><button type="button" class="neoplayer-panel-close" aria-label="Close shortcuts">${symbol('close')}</button></div>
                <dl>${rows.map(([action, keys]) => `<div><dt>${action}</dt><dd><kbd>${keys}</kbd></dd></div>`).join('')}</dl>`;
            dialog.querySelector('button')?.addEventListener('click', () => this.hideHelp());
            this.player.container.append(dialog);
            this.help = dialog;
        }
        closePlayerMenus(this.player);
        this.player.infoPanel.hide();
        this.restoreFocus = rememberFocus(this.player, this.help);
        this.help.show();
    }

    rememberVideoName(video: HTMLVideoElement): void {
        this.screenshots.rememberVideoName(video);
    }

    takeScreenshot(): void {
        this.screenshots.takeScreenshot();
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
                        player.bezel.cancelFeedback();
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
        const owner = e.target instanceof Element ? e.target.closest('.neoplayer') : null;
        if (owner && owner !== this.player.container) return;
        if (closePlayerMenus(this.player)) {
            e.preventDefault();
            return;
        }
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

export default KeyboardShortcuts;
