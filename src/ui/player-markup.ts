import { symbol } from './symbols';
import { renderToolbar } from './toolbar-markup';
import { renderMenu } from './menu-markup';
import { escAttr, escText } from './markup-helpers';
import { NeoPlayerOptions } from '../types';
import { IconsMap } from './icons';
import { renderVideo } from './video-markup';

export interface PlayerMarkupData {
    options: NeoPlayerOptions;
    index: number;
    tran: (key: string) => string;
    icons: IconsMap;
    mobile: boolean;
    video: Parameters<typeof renderVideo>[0];
}

export function renderPlayer(data: PlayerMarkupData): string {
    const { options, tran, icons } = data;
    const theme = escAttr(options.theme ?? '#b7daff');
    const logoHtml = (options as NeoPlayerOptions & { logo?: string }).logo ? `<div class="neoplayer-logo"><img src="${escAttr((options as NeoPlayerOptions & { logo?: string }).logo)}"></div>` : '';

    const infoDanmakuHtml = options.danmaku
        ? `
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-danmaku-amount">
        <span class="neoplayer-info-panel-item-title">Danmaku amount</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>`
        : '';

    return `<div class="neoplayer-mask"></div>
<div class="neoplayer-video-wrap">
    ${renderVideo(data.video)}
    ${logoHtml}
    <div class="neoplayer-danmaku"${options.danmaku?.bottom ? ` style="margin-bottom:${escAttr(options.danmaku.bottom)}"` : ''}>
        <div class="neoplayer-danmaku-item neoplayer-danmaku-item--demo"></div>
    </div>
    <div class="neoplayer-subtitle"></div>
    <div class="neoplayer-bezel">
        <span class="neoplayer-boost-label" aria-hidden="true">${symbol('fastForward')} 2×</span>
        <span class="neoplayer-bezel-icon"></span>
        ${options.danmaku ? `<span class="neoplayer-danloading">${escText(tran('danmaku-loading'))}</span>` : ''}
        <span class="diplayer-loading-icon">${icons.loading}</span>
    </div>
</div>
<div class="neoplayer-controller-mask"></div>
<div class="neoplayer-controller">
${renderToolbar(data, theme)}
    <div class="neoplayer-bar-wrap">
        <div class="neoplayer-bar-time hidden">00:00</div>
        <div class="neoplayer-bar-preview"></div>
        <div class="neoplayer-bar">
            <div class="neoplayer-loaded" style="width:0;"></div>
            <div class="neoplayer-played" style="width:0;background:var(--neoplayer-accent, ${theme})">
                <span class="neoplayer-thumb" style="background:var(--neoplayer-accent, ${theme})"></span>
            </div>
        </div>
    </div>
</div>
<div class="neoplayer-panel neoplayer-info-panel neoplayer-info-panel-hide" role="dialog" aria-label="${escAttr(tran('video-info'))}">
    <div class="neoplayer-panel-header">
        <span>${escText(tran('video-info'))}</span>
        <button type="button" class="neoplayer-info-panel-copy" title="Copy stats">Copy</button>
        <button type="button" class="neoplayer-panel-close neoplayer-info-panel-close" aria-label="Close video info">${symbol('close')}</button>
    </div>
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-version">
        <span class="neoplayer-info-panel-item-title">Player version</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-url">
        <span class="neoplayer-info-panel-item-title">Video URL</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-resolution">
        <span class="neoplayer-info-panel-item-title">Viewport / Res</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-fps">
        <span class="neoplayer-info-panel-item-title">Video FPS</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-codecs">
        <span class="neoplayer-info-panel-item-title">Codecs</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-bitrate">
        <span class="neoplayer-info-panel-item-title">Bitrate</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-connection">
        <span class="neoplayer-info-panel-item-title">Connection</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-duration">
        <span class="neoplayer-info-panel-item-title">Time / Duration</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-frames">
        <span class="neoplayer-info-panel-item-title">Dropped frames</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-buffer">
        <span class="neoplayer-info-panel-item-title">Buffer health</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-playback">
        <span class="neoplayer-info-panel-item-title">Playback</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-tracks">
        <span class="neoplayer-info-panel-item-title">Tracks</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>
    ${infoDanmakuHtml}
</div>
<div class="neoplayer-menu">${renderMenu(data)}</div>
<div class="neoplayer-notice-list" role="status" aria-atomic="true"></div>
<button type="button" aria-label="Play" class="neoplayer-mobile-play">${icons.play}</button>`;
}
