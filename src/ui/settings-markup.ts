import { symbol } from './symbols';
import type { PlayerMarkupData } from './player-markup';
import { escAttr, escText } from './markup-helpers';

export function renderSettings({ options, tran, icons, index }: PlayerMarkupData): string {
    const speeds = options.playbackSpeed ?? [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

    const speedTicks = speeds.map((v) => `<div class="neoplayer-speed-slider-tick${v === 1 ? ' neoplayer-speed-slider-tick-active' : ''}" data-speed="${v}"></div>`).join('');

    const speedMenuItems = speeds.map((v) => `<button type="button" class="neoplayer-setting-speed-item${v === 1 ? ' neoplayer-setting-speed-item-active' : ''}" data-speed="${v}">${v}x</button>`).join('');

    const danmakuSettingsHtml = options.danmaku
        ? `
                    <div class="neoplayer-setting-item neoplayer-setting-showdan">
                        <span class="neoplayer-label">${escText(tran('show-danmaku'))}</span>
                        <div class="neoplayer-toggle">
                            <input class="neoplayer-showdan-setting-input" type="checkbox" name="neoplayer-toggle-dan">
                            <label for="neoplayer-toggle-dan"></label>
                        </div>
                    </div>
                    <div class="neoplayer-setting-item neoplayer-setting-danunlimit">
                        <span class="neoplayer-label">${escText(tran('unlimited-danmaku'))}</span>
                        <div class="neoplayer-toggle">
                            <input class="neoplayer-danunlimit-setting-input" type="checkbox" name="neoplayer-toggle-danunlimit">
                            <label for="neoplayer-toggle-danunlimit"></label>
                        </div>
                    </div>
                    <div class="neoplayer-setting-item neoplayer-setting-danmaku">
                        <span class="neoplayer-label">${escText(tran('opacity-danmaku'))}</span>
                        <div class="neoplayer-danmaku-bar-wrap">
                            <div class="neoplayer-danmaku-bar">
                                <div class="neoplayer-danmaku-bar-inner">
                                    <span class="neoplayer-thumb"></span>
                                </div>
                            </div>
                        </div>
                    </div>`
        : '';

    return `        <div class="neoplayer-setting">
            <button type="button" aria-expanded="false" class="neoplayer-icon neoplayer-setting-icon" aria-label="${escAttr(tran('setting'))}" data-balloon="${escAttr(tran('setting'))}" data-balloon-pos="up">
                <span class="neoplayer-icon-content">${icons.setting}</span>
            </button>
            <div class="neoplayer-setting-box">
                <div class="neoplayer-setting-speed-panel neoplayer-setting-speed">
                    <div class="neoplayer-setting-speed-header">
                        <span>${escText(tran('speed'))}</span>
                        <span class="neoplayer-setting-speed-current">1x</span>
                    </div>
                    <div class="neoplayer-setting-speed-custom">
                        <div class="neoplayer-speed-slider-wrap">
                            <button type="button" class="neoplayer-speed-slider-btn neoplayer-speed-slider-btn-minus" aria-label="Decrease speed">${symbol('minus')}</button>
                            <div class="neoplayer-speed-slider-inner">
                                <div class="neoplayer-speed-slider-track">
                                    <div class="neoplayer-speed-slider-filled"></div>
                                    <div class="neoplayer-speed-slider-thumb"></div>
                                    ${speedTicks}
                                </div>
                            </div>
                            <button type="button" class="neoplayer-speed-slider-btn neoplayer-speed-slider-btn-plus" aria-label="Increase speed">${symbol('plus')}</button>
                        </div>
                    </div>
                    <div class="neoplayer-setting-speed-list">${speedMenuItems}</div>
                </div>
                <details class="neoplayer-chapters" hidden><summary>Chapters</summary><div></div></details>
                <button type="button" class="neoplayer-setting-row neoplayer-quality-choice" disabled>Quality<strong></strong>${symbol('next')}</button>
                <div class="neoplayer-quality-page" hidden>
                    <button type="button" class="neoplayer-setting-row neoplayer-quality-back" aria-label="Back to settings">${symbol('back')} Back to settings</button>
                    <div class="neoplayer-quality-options"></div>
                </div>
                <div class="neoplayer-setting-row" hidden><span>Type</span><strong class="neoplayer-format"></strong></div>
                <button type="button" class="neoplayer-setting-row neoplayer-pip" hidden>Picture in picture<span>Open</span></button>
                <button type="button" class="neoplayer-setting-row neoplayer-setting-loop">${escText(tran('loop'))}<span></span></button>
                ${danmakuSettingsHtml}
            </div>
        </div>`;
}
