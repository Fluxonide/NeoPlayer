import utils from '../core/utils';
import type { NeoPlayerInstance } from '../types';

export default class SpeedControls {
    private readonly speedValues: number[];
    currentSpeed = 1;

    constructor(
        private player: NeoPlayerInstance,
        private togglePanel: () => void
    ) {
        this.speedValues = player.options.playbackSpeed ?? [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
        this._initSpeedMenu();
        this._initSpeedSlider();
    }

    private _initSpeedMenu(): void {
        for (let i = 0; i < this.player.template.speedItem.length; i++) {
            this.player.template.speedItem[i].addEventListener('click', (e: MouseEvent) => {
                e.stopPropagation();
                const speedStr = (this.player.template.speedItem[i] as HTMLElement & { dataset: DOMStringMap }).dataset.speed ?? '1';
                this.player.speed(parseFloat(speedStr));
            });
        }

        if (this.player.template.speedIndicator) {
            this.player.template.speedIndicator.addEventListener('click', (e: MouseEvent) => {
                e.stopPropagation();
                this.togglePanel();
            });
        }

        this.player.template.speedIndicator?.parentElement?.addEventListener('keydown', (event) => {
            if (event.key === ' ') event.stopPropagation();
        });

        this._positionSpeedTicks();
        this._updateSliderToSpeed(1);
    }

    private _initSpeedSlider(): void {
        // Click on track to set speed at that position
        if (this.player.template.speedSliderTrack) {
            this.player.template.speedSliderTrack.addEventListener('click', (e: MouseEvent) => {
                if (e.target === this.player.template.speedSliderThumb) return;
                const rect = this.player.template.speedSliderTrack.getBoundingClientRect();
                const percentage = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                const speed = this._getSpeedFromPercentage(percentage);
                this.currentSpeed = speed;
                this._updateSliderToSpeed(speed);
                this.player.speed(speed);
            });
        }

        // Drag the thumb
        if (this.player.template.speedSliderThumb) {
            let lastDragSpeed = this.currentSpeed;

            const thumbDragMove = (e: Event): void => {
                const me = e as MouseEvent & { changedTouches?: TouchList };
                const clientX = me.clientX ?? me.changedTouches?.[0]?.clientX ?? 0;
                const rect = this.player.template.speedSliderTrack.getBoundingClientRect();
                let percentage = (clientX - rect.left) / rect.width;
                percentage = Math.max(0, Math.min(1, percentage));
                const speed = this._getSpeedFromPercentage(percentage);

                if (speed === lastDragSpeed) return;
                lastDragSpeed = speed;
                this.player.speed(speed);
            };

            const thumbDragEnd = (): void => {
                document.removeEventListener(utils.nameMap.dragMove, thumbDragMove);
                document.removeEventListener(utils.nameMap.dragEnd, thumbDragEnd);
                this.player.template.speedSliderThumb.classList.remove('neoplayer-speed-slider-thumb-active');
                this.player.speed(this.currentSpeed);
            };

            const thumbDragStart = (e: Event): void => {
                e.preventDefault();
                e.stopPropagation();
                lastDragSpeed = this.currentSpeed;
                this.player.template.speedSliderThumb.classList.add('neoplayer-speed-slider-thumb-active');
                document.addEventListener(utils.nameMap.dragMove, thumbDragMove);
                document.addEventListener(utils.nameMap.dragEnd, thumbDragEnd);
            };

            this.player.template.speedSliderThumb.addEventListener(utils.nameMap.dragStart, thumbDragStart);
        }

        // − / + buttons
        const stepSpeed = (delta: number): void => {
            const next = Math.round((this.currentSpeed + delta) * 20) / 20;
            const min = this.speedValues[0];
            const max = this.speedValues[this.speedValues.length - 1];
            const clamped = Math.min(max, Math.max(min, next));
            this.currentSpeed = clamped;
            this._updateSliderToSpeed(clamped);
            this.player.speed(clamped);
        };

        if (this.player.template.speedSliderBtnMinus) {
            this.player.template.speedSliderBtnMinus.addEventListener('click', (e: MouseEvent) => {
                e.stopPropagation();
                stepSpeed(-0.05);
            });
        }
        if (this.player.template.speedSliderBtnPlus) {
            this.player.template.speedSliderBtnPlus.addEventListener('click', (e: MouseEvent) => {
                e.stopPropagation();
                stepSpeed(0.05);
            });
        }
    }

    /** Called externally when speed changes (e.g. from hotkey) to sync slider */
    updateSpeedPanelActive(speed: number): void {
        this.currentSpeed = speed;
        this._updateSliderToSpeed(speed);
    }

    private _positionSpeedTicks(): void {
        const count = this.speedValues.length;
        for (let i = 0; i < this.player.template.speedSliderTicks.length; i++) {
            const percent = count > 1 ? (i / (count - 1)) * 100 : 50;
            this.player.template.speedSliderTicks[i].style.left = `${percent}%`;
        }
    }

    private _getSpeedFromPercentage(percentage: number): number {
        const count = this.speedValues.length;
        if (count === 0) return 1;
        if (count === 1) return this.speedValues[0];

        const floatIndex = percentage * (count - 1);
        const lowerIndex = Math.floor(floatIndex);
        const upperIndex = Math.ceil(floatIndex);

        if (lowerIndex === upperIndex || upperIndex >= count) {
            return this.speedValues[Math.min(lowerIndex, count - 1)];
        }

        const fraction = floatIndex - lowerIndex;
        const speed = this.speedValues[lowerIndex] + (this.speedValues[upperIndex] - this.speedValues[lowerIndex]) * fraction;
        return Math.round(speed * 20) / 20;
    }

    getSpeedProgress(speed: number): number {
        const count = this.speedValues.length;
        if (count <= 1) return 0.5;
        if (speed <= this.speedValues[0]) return 0;
        if (speed >= this.speedValues[count - 1]) return 1;

        for (let i = 0; i < count - 1; i++) {
            if (speed >= this.speedValues[i] && speed <= this.speedValues[i + 1]) {
                const range = this.speedValues[i + 1] - this.speedValues[i];
                const fraction = range > 0 ? (speed - this.speedValues[i]) / range : 0;
                return (i + fraction) / (count - 1);
            }
        }
        return 0.5;
    }

    private _updateSliderToSpeed(speed: number): void {
        const percentage = this.getSpeedProgress(speed);
        const percent = percentage * 100;
        if (this.player.template.speedSliderThumb) {
            this.player.template.speedSliderThumb.style.left = `${percent}%`;
        }
        if (this.player.template.speedSliderFilled) {
            this.player.template.speedSliderFilled.style.width = `${percent}%`;
        }
        this._highlightActivePreset(speed);
    }

    private _highlightActivePreset(speed: number): void {
        const rounded = Math.round(speed * 20) / 20;

        for (let i = 0; i < this.player.template.speedSliderTicks.length; i++) {
            const tickSpeed = this.speedValues[i];
            this.player.template.speedSliderTicks[i].classList.toggle('neoplayer-speed-slider-tick-filled', tickSpeed <= rounded);
            this.player.template.speedSliderTicks[i].classList.toggle('neoplayer-speed-slider-tick-active', tickSpeed === rounded);
        }

        for (let i = 0; i < this.player.template.speedItem.length; i++) {
            const itemSpeed = parseFloat((this.player.template.speedItem[i] as HTMLElement & { dataset: DOMStringMap }).dataset.speed ?? '1');
            this.player.template.speedItem[i].setAttribute('aria-pressed', String(itemSpeed === rounded));
            this.player.template.speedItem[i].classList.toggle('neoplayer-setting-speed-item-active', itemSpeed === rounded);
        }

        if (this.player.template.speedCurrent) {
            this.player.template.speedCurrent.textContent = `${rounded}x`;
        }
    }
}
