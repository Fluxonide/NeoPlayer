import type { BarDirection, BarType } from '../types';
import type PlayerElements from '../ui/player-elements';

type BarElements = Record<BarType, HTMLElement>;

class ProgressBars {
    private elements: BarElements;

    constructor(
        template: PlayerElements,
        private readonly skipRail: HTMLElement
    ) {
        this.elements = {
            volume: template.volumeBar,
            played: template.playedBar,
            loaded: template.loadedBar,
            danmaku: template.danmakuOpacityBar,
        };
    }

    /** Show only the playable range at the playhead, never across a gap. */
    updateBuffered(video: HTMLVideoElement, position = video.currentTime): void {
        const duration = video.duration;
        let fraction = 0;
        if (Number.isFinite(duration) && duration > 0 && Number.isFinite(position)) {
            const ranges = video.buffered;
            for (let i = 0; i < ranges.length; i++) {
                if (ranges.start(i) > position) break;
                const end = ranges.end(i);
                if (position < end) {
                    fraction = Math.min(1, end / duration);
                    break;
                }
            }
        }
        this.set('loaded', fraction, 'width');
    }

    /**
     * Update a progress bar
     *
     * @param type - Which bar to update
     * @param percentage - Value between 0 and 1
     * @param direction - 'width' or 'height'
     */
    set(type: BarType, percentage: number, direction: BarDirection): void {
        percentage = Math.max(0, Math.min(1, percentage));
        const value = `${percentage * 100}%`;
        if (type === 'loaded') {
            if (this.elements.loaded.style.width === value) return;
            this.skipRail.style.setProperty('--neoplayer-buffer-end', value);
        }
        this.elements[type].style[direction] = value;
    }

    get(type: BarType): number {
        return parseFloat(this.elements[type].style.width) / 100;
    }
}

export default ProgressBars;
