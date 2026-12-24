import { closePlayerMenus, rememberFocus } from './panel-focus';
/* global NEOPLAYER_VERSION GIT_HASH */

import { detectCodecs } from '../media/codec-detection';
import MediaStats from '../media/media-stats';
import type { NeoPlayerInstance } from '../types';
import type PlayerElements from './player-elements';

class InfoPanel {
    private restoreFocus?: () => void;
    private container: HTMLElement;
    private template: PlayerElements;
    private player: NeoPlayerInstance;
    private stats: MediaStats;

    constructor(player: NeoPlayerInstance) {
        this.container = player.template.infoPanel;
        this.template = player.template;
        this.stats = new MediaStats(player);
        this.player = player;

        this.template.infoPanelClose.addEventListener('click', () => {
            this.hide();
        });

        this.template.infoPanelCopy.addEventListener('click', () => {
            this.copyStats();
        });
    }

    get visible(): boolean {
        return !this.container.classList.contains('neoplayer-info-panel-hide');
    }

    show(): void {
        if (this.visible) return;
        closePlayerMenus(this.player);
        this.player.hotkey.hideHelp();
        this.restoreFocus = rememberFocus(this.player, this.container);
        this.update();
        this.player.timer.enable('info');
        this.container.classList.remove('neoplayer-info-panel-hide');
        this.template.infoPanelClose.focus({ preventScroll: true });
    }

    hide(): void {
        if (!this.visible) return;
        this.player.timer.disable('info');
        this.container.classList.add('neoplayer-info-panel-hide');
        this.restoreFocus?.();
        this.restoreFocus = undefined;
    }

    /** @deprecated Use toggle(). */
    triggle(): void {
        this.toggle();
    }

    toggle(): void {
        if (!this.visible) {
            this.show();
        } else {
            this.hide();
        }
    }

    update(): void {
        const video = this.player.video;
        const url = this.player.options.video.url;
        const dpr = window.devicePixelRatio > 1 ? `@${window.devicePixelRatio.toFixed(1).replace(/\.0$/, '')}x` : '';

        this.template.infoVersion.textContent = `v${NEOPLAYER_VERSION}`;
        this.template.infoVersion.title = `v${NEOPLAYER_VERSION} ${GIT_HASH}`;
        this.template.infoUrl.textContent = url;
        this.template.infoUrl.title = url;
        this.template.infoResolution.textContent = `${video.clientWidth}x${video.clientHeight}${dpr} / ${video.videoWidth}x${video.videoHeight}`;
        this.template.infoFPS.textContent = this.stats.formatVideoFPS();
        this.template.infoCodecs.textContent = detectCodecs(this.player, url);
        this.template.infoBitrate.textContent = this.stats.formatBitrate();
        this.template.infoConnection.textContent = this.stats.formatConnection();
        this.template.infoDuration.textContent = this.stats.formatTimeDuration(video.currentTime, video.duration);
        this.template.infoFrames.textContent = this.stats.formatFrameStats();
        this.template.infoBuffer.textContent = this.stats.formatBufferHealth();

        const vol = video.muted ? 'Muted' : `${Math.round(video.volume * 100)}%`;
        const state = video.paused ? ' (Paused)' : '';
        this.template.infoPlayback.textContent = `${video.playbackRate}x | Vol ${vol}${state}`;
        this.template.infoTracks.textContent = this.stats.formatTracks();

        if (this.player.options.danmaku) {
            this.template.infoDanmakuAmount.textContent = String(this.player.danmaku?.dan.length ?? 0);
        }
    }

    fps(_value: number): void {
        // Video FPS is updated via formatVideoFPS() on the 1s info tick.
    }

    private copyStats(): void {
        const items = this.container.querySelectorAll('.neoplayer-info-panel-item');
        const lines: string[] = [];
        items.forEach((item) => {
            const title = item.querySelector('.neoplayer-info-panel-item-title')?.textContent?.trim();
            const value = item.querySelector('.neoplayer-info-panel-item-data');
            const data = value === this.template.infoVersion ? this.template.infoVersion.title : value?.textContent?.trim();
            if (title && data) {
                lines.push(`${title}: ${data}`);
            }
        });
        const text = lines.join('\n');

        const flashCopied = (): void => {
            this.template.infoPanelCopy.textContent = 'Copied';
            setTimeout(() => {
                this.template.infoPanelCopy.textContent = 'Copy';
            }, 1500);
        };

        if (navigator.clipboard?.writeText) {
            navigator.clipboard
                .writeText(text)
                .then(flashCopied)
                .catch(() => {});
        }
    }
}

export default InfoPanel;
