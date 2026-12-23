import type { NeoPlayerInstance } from '../types';

const DOUBLE_TAP_DELAY = 300;
const DOUBLE_TAP_SEEK_SECONDS = 5;

export default class TouchGestures {
    private pendingTap?: { offset: number; time: number; timer: number };

    constructor(private player: NeoPlayerInstance) {}

    clearPendingTap = (): void => {
        clearTimeout(this.pendingTap?.timer);
        this.pendingTap = undefined;
    };

    handleMobileTap = (event: MouseEvent): void => {
        const { container, fullScreen, options, video } = this.player;
        const isTouchTap = 'pointerType' in event ? event.pointerType === 'touch' : event.detail > 0;
        const isFullscreen = fullScreen.isFullScreen('browser') === container || fullScreen.isFullScreen('web');

        if (!isTouchTap || !isFullscreen || options.live || !Number.isFinite(video.duration) || video.duration <= 0) {
            this.clearPendingTap();
            this.player.controller.toggle();
            return;
        }

        const { left, width } = container.getBoundingClientRect();
        const offset = event.clientX < left + width / 2 ? -DOUBLE_TAP_SEEK_SECONDS : DOUBLE_TAP_SEEK_SECONDS;
        const previousTap = this.pendingTap;
        this.clearPendingTap();

        if (previousTap) {
            if (previousTap.offset === offset && event.timeStamp - previousTap.time <= DOUBLE_TAP_DELAY) {
                this.player.controller.seekBy(offset);
                return;
            }
            this.player.controller.toggle();
        }

        const timer = window.setTimeout(() => {
            this.pendingTap = undefined;
            this.player.controller.toggle();
        }, DOUBLE_TAP_DELAY);
        this.pendingTap = { offset, time: event.timeStamp, timer };
    };
}
