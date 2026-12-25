import utils from '../core/utils';
import { saveQuality } from '../media/quality';
import type { NeoPlayerInstance } from '../types';
import { requiredElement } from '../ui/markup-helpers';
import { showNotice } from '../ui/notifications';
import { closePlayerMenus, rememberFocus } from '../ui/panel-focus';
import { symbol } from '../ui/symbols';
import SpeedControls from './speed-controls';

interface HlsQuality {
    levels?: { height?: number; bitrate?: number }[];
    autoLevelEnabled: boolean;
    currentLevel: number;
    nextLevel: number;
    manualLevel?: number;
}

class Settings {
    private restoreFocus?: () => void;
    private player: NeoPlayerInstance;
    private readonly qualityChoice: HTMLButtonElement;
    private readonly qualityPage: HTMLElement;
    private qualityScroll = 0;
    private pageAnimation?: Animation;
    loop: boolean;
    showDanmaku: number;
    unlimitDanmaku: number;
    private readonly speedControls: SpeedControls;

    constructor(player: NeoPlayerInstance) {
        this.player = player;
        const box = player.template.settingBox;
        this.qualityChoice = requiredElement(box, '.neoplayer-quality-choice');
        this.qualityPage = requiredElement(box, '.neoplayer-quality-page');
        this.qualityChoice.addEventListener('click', () => this.openQuality());
        requiredElement(this.qualityPage, 'button').addEventListener('click', () => this.backToSettings());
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

        if (utils.isMobile && typeof ResizeObserver !== 'undefined') {
            const observer = new ResizeObserver(() => this.updateMenuHeight());
            observer.observe(player.container);
            observer.observe(player.template.controller);
            player.on('destroy', () => observer.disconnect());
        }
        this._initMask();
        this._initLoop();
        this._initShowDanmaku();
        this._initUnlimitDanmaku();
        this.speedControls = new SpeedControls(player, () => this.toggle(true));
        this._initDanmakuOpacity();
    }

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
            requiredElement(loop, 'span').textContent = this.loop ? 'On' : 'Off';
        };
        updateLoop();
        loop.addEventListener('click', () => {
            this.loop = !this.loop;
            updateLoop();
        });

        const pip = requiredElement<HTMLButtonElement>(settingBox, '.neoplayer-pip');
        pip.addEventListener('click', async () => {
            try {
                if (document.pictureInPictureElement === this.player.video) await document.exitPictureInPicture();
                else await this.player.video.requestPictureInPicture();
                this.hide();
            } catch {
                showNotice(this.player, 'Picture-in-picture unavailable', 2500, 1, 'pip', 'warning');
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
        const available = hls.levels;
        const levels = available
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
                if (index !== selected) {
                    hls.nextLevel = index;
                    // HLS can keep playing buffered frames after a manual selection.
                    showNotice(this.player, `Quality · ${label}`, 1200, 1, 'switch-quality', 'check');
                }
                if (options.rememberQuality) saveQuality(index === -1 ? null : available[index]);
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
        requiredElement(this.qualityChoice, 'strong').textContent = selected === 'Auto' && height ? `Auto (${resolution})` : selected || resolution;
    }

    private openQuality(): void {
        const box = this.player.template.settingBox;
        const list = requiredElement(this.qualityPage, '.neoplayer-quality-options');
        list.replaceChildren();
        for (const choice of this.qualityOptions()) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'neoplayer-setting-row';
            button.setAttribute('aria-pressed', String(choice.active));
            button.textContent = choice.label;
            if (choice.active) button.insertAdjacentHTML('beforeend', symbol('check'));
            button.addEventListener('click', () => {
                choice.select();
                this.backToSettings();
            });
            list.append(button);
        }
        this.qualityScroll = box.scrollTop;
        this.setQualityPage(true);
        box.scrollTop = 0;
        requiredElement(this.qualityPage, 'button').focus({ preventScroll: true });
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
        const format = requiredElement(box, '.neoplayer-format');
        const ext = options.video.url?.split(/[?#]/)[0].match(/\.(mp4|webm|m3u8|mpd|ogg|mov|flv|mkv)$/i)?.[1];
        const type = options.video.type;
        format.textContent = (type && !['auto', 'normal'].includes(type) ? type : ext)?.toUpperCase() || '';
        if (format.parentElement) format.parentElement.hidden = !format.textContent;
        const pip = requiredElement<HTMLButtonElement>(box, '.neoplayer-pip');
        pip.hidden = !document.pictureInPictureEnabled || video.disablePictureInPicture || !video.videoWidth;
        requiredElement(pip, 'span').textContent = document.pictureInPictureElement === video ? 'Close' : 'Open';
    }

    private _initShowDanmaku(): void {
        this.showDanmaku = this.player.user.get('danmaku');
        if (!this.showDanmaku) {
            this.player.danmaku?.hide();
        }
        // These elements are only rendered when danmaku is configured
        if (!this.player.template.showDanmaku || !this.player.template.showDanmakuToggle) return;
        const { showDanmakuToggle } = this.player.template;
        showDanmakuToggle.checked = !!this.showDanmaku;
        this.player.template.showDanmaku.addEventListener('click', () => {
            showDanmakuToggle.checked = !showDanmakuToggle.checked;
            if (showDanmakuToggle.checked) {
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
        const { unlimitDanmakuToggle } = this.player.template;
        unlimitDanmakuToggle.checked = !!this.unlimitDanmaku;
        this.player.template.unlimitDanmaku.addEventListener('click', () => {
            unlimitDanmakuToggle.checked = !unlimitDanmakuToggle.checked;
            if (unlimitDanmakuToggle.checked) {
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
            this.player.danmaku?.opacity(percentage);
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
            this.player.danmaku?.opacity(percentage);
        });

        this.player.template.danmakuOpacityBarWrapWrap.addEventListener(utils.nameMap.dragStart, () => {
            document.addEventListener(utils.nameMap.dragMove, danmakuMove);
            document.addEventListener(utils.nameMap.dragEnd, danmakuUp);
            this.player.template.danmakuOpacityBox.classList.add('neoplayer-setting-danmaku-active');
        });
    }

    hide(): void {
        if (!this.player.template.settingBox.classList.contains('neoplayer-setting-box-open')) return;
        this.pageAnimation?.cancel();
        this.player.template.settingBox.classList.remove('neoplayer-setting-box-open');
        this.player.template.mask.classList.remove('neoplayer-mask-show');
        this.player.template.speedIndicator?.setAttribute('aria-expanded', 'false');
        this.player.template.settingButton.setAttribute('aria-expanded', 'false');
        this.player.controller.disableAutoHide = false;
        this.restoreFocus?.();
        this.restoreFocus = undefined;
        this.player.template.settingBox.inert = true;
    }

    private updateMenuHeight(): void {
        const { controller } = this.player.template;
        const height = utils.isMobile ? controller.offsetTop - 20 : this.player.container.clientHeight - 107;
        controller.style.setProperty('--neoplayer-menu-height', `${Math.max(utils.isMobile ? 44 : 80, height)}px`);
    }

    private openPanel(): void {
        this.updateMenuHeight();
        this.player.template.settingBox.classList.add('neoplayer-setting-box-open');
    }

    private toggle(speedOnly = false): void {
        const classes = this.player.template.settingBox.classList;
        if (classes.contains('neoplayer-setting-box-open') && classes.contains('neoplayer-speed-only') === speedOnly) this.hide();
        else this.show(speedOnly);
    }

    show(speedOnly = false): void {
        if (!this.player.template.settingBox.classList.contains('neoplayer-setting-box-open')) closePlayerMenus(this.player);
        const { settingBox, speedIndicator, settingButton } = this.player.template;
        this.pageAnimation?.cancel();
        this.qualityPage.hidden = true;
        settingBox.classList.toggle('neoplayer-speed-only', speedOnly);
        if (!speedOnly) this.updateMediaInfo();
        settingBox.scrollTop = 0;
        settingBox.inert = false;
        this.openPanel();
        this.player.template.mask.classList.add('neoplayer-mask-show');
        speedIndicator?.setAttribute('aria-expanded', String(speedOnly));
        settingButton.setAttribute('aria-expanded', String(!speedOnly));
        this.player.controller.disableAutoHide = true;
        this.restoreFocus = rememberFocus(this.player, settingBox, speedOnly ? speedIndicator : settingButton);
        settingBox.querySelector<HTMLElement>('.neoplayer-speed-slider-btn')?.focus({ preventScroll: true });
    }

    get currentSpeed(): number {
        return this.speedControls.currentSpeed;
    }

    set currentSpeed(speed: number) {
        this.speedControls.currentSpeed = speed;
    }

    updateSpeedPanelActive(speed: number): void {
        this.speedControls.updateSpeedPanelActive(speed);
    }

    getSpeedProgress(speed: number): number {
        return this.speedControls.getSpeedProgress(speed);
    }
}

export default Settings;
