import { saveQuality } from './quality';
import utils from './utils';
import { NeoPlayerInstance } from './types';

interface HlsQuality {
    levels?: { height?: number; bitrate?: number }[];
    autoLevelEnabled: boolean;
    currentLevel: number;
    nextLevel: number;
    manualLevel?: number;
}

class Setting {
    private player: NeoPlayerInstance;
    private readonly qualityChoice: HTMLButtonElement;
    private readonly qualityPage: HTMLElement;
    private qualityScroll = 0;
    private pageAnimation?: Animation;
    loop: boolean;
    showDanmaku: number;
    unlimitDanmaku: number;
    private speedValues: number[];
    currentSpeed: number;

    constructor(player: NeoPlayerInstance) {
        this.player = player;
        const box = player.template.settingBox;
        this.qualityChoice = box.querySelector('.neoplayer-quality-choice')!;
        this.qualityPage = box.querySelector('.neoplayer-quality-page')!;
        this.qualityChoice.addEventListener('click', () => this.openQuality());
        this.qualityPage.querySelector('button')!.addEventListener('click', () => this.backToSettings());
        box.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            if (!this.qualityPage.hidden) this.backToSettings();
            else {
                this.hide();
                this.player.controller.setAutoHide();
            }
        });
        player.template.videoWrap.addEventListener('resize', () => this.updateQuality(), true);
        player.on('quality_end', () => this.updateQuality());
        player.on('emptied', () => this.updateQuality());
        this.loop = false;
        this.showDanmaku = 0;
        this.unlimitDanmaku = 0;
        this.speedValues = player.options.playbackSpeed ?? [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
        this.currentSpeed = 1;

        this._initMask();
        this._initLoop();
        this._initShowDanmaku();
        this._initUnlimitDanmaku();
        this._initSpeedMenu();
        this._initSpeedSlider();
        this._initDanmakuOpacity();
    }

    // -----------------------------------------------------------------------
    // Initialisation helpers
    // -----------------------------------------------------------------------

    private _initMask(): void {
        this.player.template.mask.addEventListener('click', () => {
            this.hide();
        });
        this.player.template.settingButton.addEventListener('click', () => {
            this.toggle();
        });
    }

    private _initLoop(): void {
        this.loop = this.player.options.loop ?? false;
        const { loop, settingBox } = this.player.template;
        const updateLoop = () => {
            loop.setAttribute('aria-pressed', String(this.loop));
            loop.querySelector('span')!.textContent = this.loop ? 'On' : 'Off';
        };
        updateLoop();
        loop.addEventListener('click', () => {
            this.loop = !this.loop;
            updateLoop();
        });

        const pip = settingBox.querySelector<HTMLButtonElement>('.neoplayer-pip')!;
        pip.addEventListener('click', async () => {
            try {
                if (document.pictureInPictureElement === this.player.video) await document.exitPictureInPicture();
                else await this.player.video.requestPictureInPicture();
                this.hide();
            } catch {
                this.player.notice('Picture in picture unavailable');
            }
        });
        this.player.on('loadedmetadata', () => this.updateMediaInfo());
    }

    private qualityOptions() {
        const { options, qualityIndex, plugins } = this.player;
        const sources = options.video.quality;
        if (sources && sources.length > 1) {
            return sources.map(({ name }, index) => ({
                label: name,
                active: index === qualityIndex,
                select: () => this.player.switchQuality(index),
            }));
        }
        const hls = plugins.hls as HlsQuality | undefined;
        if (!hls?.levels || hls.levels.length < 2) return [];
        const selected = hls.autoLevelEnabled ? -1 : (hls.manualLevel ?? hls.currentLevel);
        const levels = hls.levels
            .map((level, index) => ({
                index,
                height: level.height || 0,
                label: level.height ? `${level.height}p` : level.bitrate ? `${Math.round(level.bitrate / 1000)} kbps` : `Level ${index + 1}`,
            }))
            .sort((a, b) => b.height - a.height);
        return [{ index: -1, label: 'Auto' }, ...levels].map(({ index, label }) => ({
            label,
            active: index === selected,
            select: () => {
                if (index !== selected) hls.nextLevel = index;
                if (options.rememberQuality) saveQuality(index === -1 ? null : hls.levels![index]);
            },
        }));
    }

    updateQuality(): void {
        const { video, switchingQuality } = this.player;
        const choices = this.qualityOptions();
        const selected = choices.find((choice) => choice.active)?.label;
        const height = video.videoHeight;
        const resolution = height ? `${height}p` : '—';
        const badge = height >= 4320 ? '8K' : height >= 2160 ? '4K' : height >= 1440 ? 'QHD' : height >= 1080 ? 'FHD' : height >= 720 ? 'HD' : '';
        this.player.template.settingButton.dataset.quality = badge;
        this.qualityChoice.disabled = !choices.length || switchingQuality;
        this.qualityChoice.title = height ? `${video.videoWidth} × ${height}` : '';
        this.qualityChoice.querySelector('strong')!.textContent = selected === 'Auto' && height ? `Auto (${resolution})` : selected || resolution;
    }

    private openQuality(): void {
        const box = this.player.template.settingBox;
        const list = this.qualityPage.querySelector('.neoplayer-quality-options')!;
        list.replaceChildren();
        for (const choice of this.qualityOptions()) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'neoplayer-setting-row';
            button.setAttribute('aria-pressed', String(choice.active));
            button.textContent = choice.label;
            button.addEventListener('click', () => {
                choice.select();
                this.backToSettings();
            });
            list.append(button);
        }
        this.qualityScroll = box.scrollTop;
        this.setQualityPage(true);
        box.scrollTop = 0;
        this.qualityPage.querySelector('button')!.focus({ preventScroll: true });
    }

    private setQualityPage(open: boolean): void {
        const box = this.player.template.settingBox;
        const from = box.offsetHeight;
        this.pageAnimation?.cancel();
        this.qualityPage.hidden = !open;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const to = box.offsetHeight;
        if (from === to) return;
        // Clip the incoming page only while the box resizes. Finish or cancel restores normal scrolling.
        this.pageAnimation = box.animate(
            [
                { height: `${from}px`, overflowY: 'hidden' },
                { height: `${to}px`, overflowY: 'hidden' },
            ],
            { duration: 170, easing: 'cubic-bezier(.2,.8,.25,1)' }
        );
    }

    private backToSettings(): void {
        this.setQualityPage(false);
        this.updateQuality();
        this.player.template.settingBox.scrollTop = this.qualityScroll;
        this.qualityChoice.focus({ preventScroll: true });
    }

    private updateMediaInfo(): void {
        const { video, template, options } = this.player;
        const box = template.settingBox;
        this.updateQuality();
        const format = box.querySelector('.neoplayer-format')!;
        const ext = options.video.url?.split(/[?#]/)[0].match(/\.(mp4|webm|m3u8|mpd|ogg|mov|flv|mkv)$/i)?.[1];
        const type = options.video.type;
        format.textContent = (type && !['auto', 'normal'].includes(type) ? type : ext)?.toUpperCase() || '';
        format.parentElement!.hidden = !format.textContent;
        const pip = box.querySelector<HTMLButtonElement>('.neoplayer-pip')!;
        pip.hidden = !document.pictureInPictureEnabled || video.disablePictureInPicture || !video.videoWidth;
        pip.querySelector('span')!.textContent = document.pictureInPictureElement === video ? 'Close' : 'Open';
    }

    private _initShowDanmaku(): void {
        this.showDanmaku = this.player.user.get('danmaku');
        if (!this.showDanmaku) {
            this.player.danmaku?.hide();
        }
        // These elements are only rendered when danmaku is configured
        if (!this.player.template.showDanmaku || !this.player.template.showDanmakuToggle) return;
        this.player.template.showDanmakuToggle.checked = !!this.showDanmaku;
        this.player.template.showDanmaku.addEventListener('click', () => {
            this.player.template.showDanmakuToggle!.checked = !this.player.template.showDanmakuToggle!.checked;
            if (this.player.template.showDanmakuToggle!.checked) {
                this.showDanmaku = 1;
                this.player.danmaku?.show();
            } else {
                this.showDanmaku = 0;
                this.player.danmaku?.hide();
            }
            this.player.user.set('danmaku', this.showDanmaku);
            this.hide();
        });
    }

    private _initUnlimitDanmaku(): void {
        this.unlimitDanmaku = this.player.user.get('unlimited');
        // These elements are only rendered when danmaku is configured
        if (!this.player.template.unlimitDanmaku || !this.player.template.unlimitDanmakuToggle) return;
        this.player.template.unlimitDanmakuToggle.checked = !!this.unlimitDanmaku;
        this.player.template.unlimitDanmaku.addEventListener('click', () => {
            this.player.template.unlimitDanmakuToggle!.checked = !this.player.template.unlimitDanmakuToggle!.checked;
            if (this.player.template.unlimitDanmakuToggle!.checked) {
                this.unlimitDanmaku = 1;
                this.player.danmaku?.unlimit(true);
            } else {
                this.unlimitDanmaku = 0;
                this.player.danmaku?.unlimit(false);
            }
            this.player.user.set('unlimited', this.unlimitDanmaku);
            this.hide();
        });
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
                this.toggle(true);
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
                this.currentSpeed = speed;

                const snapped = this.getSpeedProgress(speed);
                this.player.template.speedSliderThumb.style.left = `${snapped * 100}%`;
                this.player.template.speedSliderFilled.style.width = `${snapped * 100}%`;
                this._highlightActivePreset(speed);

                this.player.video.playbackRate = speed;
                this.player._savedPlaybackRate = speed;
                if (this.player.template.speedIndicator) {
                    this.player.template.speedIndicator.innerText = `${speed}x`;
                }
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

    private _initDanmakuOpacity(): void {
        if (!this.player.danmaku) return;

        const dWidth = 130;

        this.player.on('danmaku_opacity', (percentage) => {
            this.player.bar.set('danmaku', percentage as number, 'width');
            this.player.user.set('opacity', percentage as number);
        });

        this.player.danmaku.opacity(this.player.user.get('opacity'));

        const danmakuMove = (e: Event): void => {
            const me = e as MouseEvent & { changedTouches?: TouchList };
            const clientX = me.clientX ?? me.changedTouches?.[0]?.clientX ?? 0;
            let percentage = (clientX - utils.getBoundingClientRectViewLeft(this.player.template.danmakuOpacityBarWrap)) / dWidth;
            percentage = Math.max(0, Math.min(1, percentage));
            this.player.danmaku!.opacity(percentage);
        };

        const danmakuUp = (): void => {
            document.removeEventListener(utils.nameMap.dragEnd, danmakuUp);
            document.removeEventListener(utils.nameMap.dragMove, danmakuMove);
            this.player.template.danmakuOpacityBox.classList.remove('neoplayer-setting-danmaku-active');
        };

        this.player.template.danmakuOpacityBarWrapWrap.addEventListener('click', (e: Event) => {
            const me = e as MouseEvent & { changedTouches?: TouchList };
            const clientX = me.clientX ?? me.changedTouches?.[0]?.clientX ?? 0;
            let percentage = (clientX - utils.getBoundingClientRectViewLeft(this.player.template.danmakuOpacityBarWrap)) / dWidth;
            percentage = Math.max(0, Math.min(1, percentage));
            this.player.danmaku!.opacity(percentage);
        });

        this.player.template.danmakuOpacityBarWrapWrap.addEventListener(utils.nameMap.dragStart, () => {
            document.addEventListener(utils.nameMap.dragMove, danmakuMove);
            document.addEventListener(utils.nameMap.dragEnd, danmakuUp);
            this.player.template.danmakuOpacityBox.classList.add('neoplayer-setting-danmaku-active');
        });
    }

    // -----------------------------------------------------------------------
    // Public API
    // -----------------------------------------------------------------------

    hide(): void {
        this.pageAnimation?.cancel();
        this.player.template.settingBox.classList.remove('neoplayer-setting-box-open');
        this.player.template.mask.classList.remove('neoplayer-mask-show');
        this.player.template.speedIndicator?.setAttribute('aria-expanded', 'false');
        this.player.template.settingButton.setAttribute('aria-expanded', 'false');
        this.player.controller.disableAutoHide = false;
    }

    private openPanel(): void {
        const height = Math.max(80, this.player.container.clientHeight - 100);
        this.player.template.settingBox.style.setProperty('--neoplayer-menu-height', `${height}px`);
        this.player.template.settingBox.classList.add('neoplayer-setting-box-open');
    }

    private toggle(speedOnly = false): void {
        const classes = this.player.template.settingBox.classList;
        if (classes.contains('neoplayer-setting-box-open') && classes.contains('neoplayer-speed-only') === speedOnly) this.hide();
        else this.show(speedOnly);
    }

    show(speedOnly = false): void {
        if (this.player.contextmenu.shown) this.player.contextmenu.hide();
        if (this.player.template.subtitlesBox?.classList.contains('neoplayer-subtitles-box-open')) this.player.subtitles?.hide();
        if (this.player.template.controller.classList.contains('neoplayer-controller-comment')) this.player.comment?.hide();
        const { settingBox, speedIndicator, settingButton } = this.player.template;
        this.pageAnimation?.cancel();
        this.qualityPage.hidden = true;
        settingBox.classList.toggle('neoplayer-speed-only', speedOnly);
        if (!speedOnly) this.updateMediaInfo();
        settingBox.scrollTop = 0;
        this.openPanel();
        this.player.template.mask.classList.add('neoplayer-mask-show');
        speedIndicator?.setAttribute('aria-expanded', String(speedOnly));
        settingButton.setAttribute('aria-expanded', String(!speedOnly));
        this.player.controller.disableAutoHide = true;
    }

    /** Called externally when speed changes (e.g. from hotkey) to sync slider */
    updateSpeedPanelActive(speed: number): void {
        this.currentSpeed = speed;
        this._updateSliderToSpeed(speed);
    }

    // -----------------------------------------------------------------------
    // Private speed helpers
    // -----------------------------------------------------------------------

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
            this.player.template.speedCurrent.innerText = `${rounded}x`;
        }
    }
}

export default Setting;
