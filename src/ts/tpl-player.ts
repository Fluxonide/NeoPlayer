import { NeoPlayerOptions, SubtitleUrlItem } from './types';
import { IconsMap } from './icons';
import { tplVideo } from './tpl-video';

export interface PlayerTplData {
    options: NeoPlayerOptions;
    index: number;
    tran: (key: string) => string;
    icons: IconsMap;
    mobile: boolean;
    video: Parameters<typeof tplVideo>[0];
}

function escText(s: unknown): string {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function escAttr(s: unknown): string {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

export function tplPlayer(data: PlayerTplData): string {
    const { options, index, tran, icons } = data;
    const theme = escAttr(options.theme ?? '#b7daff');
    const speeds = options.playbackSpeed ?? [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

    const speedTicks = speeds.map((v) => `<div class="neoplayer-speed-slider-tick${v === 1 ? ' neoplayer-speed-slider-tick-active' : ''}" data-speed="${v}"></div>`).join('');

    const speedMenuItems = speeds.map((v) => `<button type="button" class="neoplayer-setting-speed-item${v === 1 ? ' neoplayer-setting-speed-item-active' : ''}" data-speed="${v}">${v}x</button>`).join('');

    const shortcut = (key: string) => (options.hotkey ? `aria-keyshortcuts="${key}"` : '');

    const screenshotHtml = options.screenshot
        ? `
        <button type="button" aria-label="${escAttr(tran('screenshot'))}" class="neoplayer-icon neoplayer-camera-icon" ${shortcut('P')} data-balloon="${escAttr(tran('screenshot'))}" data-balloon-pos="up">
            <span class="neoplayer-icon-content">${icons.camera}</span>
        </button>`
        : '';

    const airplayHtml = options.airplay
        ? `
        <div class="neoplayer-icon neoplayer-airplay-icon" data-balloon="${escAttr(tran('airplay'))}" data-balloon-pos="up">
            <span class="neoplayer-icon-content">${icons.airplay}</span>
        </div>`
        : '';

    const chromecastHtml = options.chromecast
        ? `
        <div class="neoplayer-icon neoplayer-chromecast-icon" data-balloon="${escAttr(tran('chromecast'))}" data-balloon-pos="up">
            <span class="neoplayer-icon-content">${icons.chromecast}</span>
        </div>`
        : '';

    let subtitleHtml = '';
    if (options.subtitle) {
        if (typeof options.subtitle.url === 'string') {
            subtitleHtml = `
            <div class="neoplayer-subtitle-btn">
                <button class="neoplayer-icon neoplayer-subtitle-icon" aria-label="${escAttr(tran('hide-subs'))}" data-balloon="${escAttr(tran('hide-subs'))}" data-balloon-pos="up">
                    <span class="neoplayer-icon-content">${icons.subtitle}</span>
                </button>
            </div>`;
        } else {
            const items = (options.subtitle.url as SubtitleUrlItem[])
                .map((sub) => {
                    const label = sub.lang ? (sub.name ? `${escText(sub.name)} (${escText(tran(sub.lang))})` : escText(tran(sub.lang))) : escText(sub.name ?? '');
                    return `<div class="neoplayer-subtitles-item" data-subtitle="${escAttr(sub.subtitle ?? '')}"><span class="neoplayer-label">${label}</span></div>`;
                })
                .join('');
            subtitleHtml = `
            <div class="neoplayer-subtitles">
                <button class="neoplayer-icon neoplayer-subtitles-icon" aria-label="${escAttr(tran('subtitle'))}" data-balloon="${escAttr(tran('subtitle'))}" data-balloon-pos="up">
                    <span class="neoplayer-icon-content">${icons.subtitle}</span>
                </button>
                <div class="neoplayer-subtitles-box">
                    <div class="neoplayer-subtitles-panel">${items}</div>
                </div>
            </div>`;
        }
    }

    const logoHtml = (options as NeoPlayerOptions & { logo?: string }).logo ? `<div class="neoplayer-logo"><img src="${escAttr((options as NeoPlayerOptions & { logo?: string }).logo)}"></div>` : '';

    const commentBoxHtml = options.danmaku
        ? `
    <div class="neoplayer-icons neoplayer-comment-box">
        <button class="neoplayer-icon neoplayer-comment-setting-icon" aria-label="${escAttr(tran('setting'))}" data-balloon="${escAttr(tran('setting'))}" data-balloon-pos="up">
            <span class="neoplayer-icon-content">${icons.pallette}</span>
        </button>
        <div class="neoplayer-comment-setting-box">
            <div class="neoplayer-comment-setting-color">
                <div class="neoplayer-comment-setting-title">${escText(tran('set-danmaku-color'))}</div>
                <label><input type="radio" name="neoplayer-danmaku-color-${index}" value="#fff" checked><span style="background:#fff"></span></label>
                <label><input type="radio" name="neoplayer-danmaku-color-${index}" value="#e54256"><span style="background:#e54256"></span></label>
                <label><input type="radio" name="neoplayer-danmaku-color-${index}" value="#ffe133"><span style="background:#ffe133"></span></label>
                <label><input type="radio" name="neoplayer-danmaku-color-${index}" value="#64DD17"><span style="background:#64DD17"></span></label>
                <label><input type="radio" name="neoplayer-danmaku-color-${index}" value="#39ccff"><span style="background:#39ccff"></span></label>
                <label><input type="radio" name="neoplayer-danmaku-color-${index}" value="#D500F9"><span style="background:#D500F9"></span></label>
            </div>
            <div class="neoplayer-comment-setting-type">
                <div class="neoplayer-comment-setting-title">${escText(tran('set-danmaku-type'))}</div>
                <label><input type="radio" name="neoplayer-danmaku-type-${index}" value="1"><span>${escText(tran('top'))}</span></label>
                <label><input type="radio" name="neoplayer-danmaku-type-${index}" value="0" checked><span>${escText(tran('rolling'))}</span></label>
                <label><input type="radio" name="neoplayer-danmaku-type-${index}" value="2"><span>${escText(tran('bottom'))}</span></label>
            </div>
        </div>
        <input class="neoplayer-comment-input" type="text" placeholder="${escAttr(tran('input-danmaku-enter'))}" maxlength="30">
        <button class="neoplayer-icon neoplayer-send-icon" data-balloon="${escAttr(tran('send'))}" data-balloon-pos="up">
            <span class="neoplayer-icon-content">${icons.send}</span>
        </button>
    </div>`
        : '';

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

    const infoDanmakuHtml = options.danmaku
        ? `
    <div class="neoplayer-info-panel-item neoplayer-info-panel-item-danmaku-amount">
        <span class="neoplayer-info-panel-item-title">Danmaku amount</span>
        <span class="neoplayer-info-panel-item-data"></span>
    </div>`
        : '';

    const menuIcons = {
        info: '<circle cx="12" cy="12" r="9"/><path d="M11 11h1v5m-1 0h2M12 8v.1"/>',
        keyboard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M9 15h6"/>',
        author: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 6 0 0 1 16 0v1"/>',
        player: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M10 9l5 3-5 3z"/>',
        arrow: '<path d="M6 18 18 6M7 6h11v11"/>',
        action: '<path d="m9 6 6 6-6 6"/>',
    };
    const menuIcon = (name: keyof typeof menuIcons) =>
        `<svg class="neoplayer-icon-neobrutalist" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${menuIcons[name]}</svg>`;
    const menuHtml = (options.contextmenu ?? [])
        .map((item) => {
            const label = item.key ? escText(tran(item.key)) : escText(item.text ?? '');
            const hint = item.shortcut ? `<kbd>${escText(item.shortcut)}</kbd>` : item.link ? menuIcon('arrow') : '';
            const content = `${menuIcon(item.icon ?? 'action')}<span>${label}</span>${hint}`;
            const control = item.link ? `<a target="_blank" rel="noopener" href="${escAttr(item.link)}">${content}</a>` : `<button type="button">${content}</button>`;
            return `<div class="neoplayer-menu-item">${control}</div>`;
        })
        .join('');

    const skipButton = (seconds: number) =>
        options.live
            ? ''
            : `
        <button type="button" class="neoplayer-icon neoplayer-skip" data-seconds="${seconds}" ${shortcut(seconds < 0 ? 'A' : 'D')}
            aria-label="${seconds < 0 ? 'Back' : 'Forward'} ${Math.abs(seconds)} seconds" data-balloon="${seconds < 0 ? '−' : '+'}${Math.abs(seconds)}s" data-balloon-pos="up">
            <svg class="neoplayer-icon-neobrutalist" viewBox="0 0 28 28" aria-hidden="true" fill="none">
                <path d="M7 6h11l6 6v6l-6 6H9l-5-5v-6M10 2 6 6l4 4"
                    transform="${seconds > 0 ? 'translate(28 0) scale(-1 1)' : ''}" stroke="currentColor" stroke-width="2.4"/>
                <text x="14" y="19" fill="currentColor" text-anchor="middle" font-family="monospace" font-size="12" font-weight="bold">${Math.abs(seconds)}</text>
            </svg>
        </button>`;

    const liveBadge = options.live ? `<span class="neoplayer-live-badge"><span class="neoplayer-live-dot" style="background:var(--neoplayer-theme, ${theme});"></span>${escText(tran('live'))}</span>` : '';

    return `<div class="neoplayer-mask"></div>
<div class="neoplayer-video-wrap">
    ${tplVideo(data.video)}
    ${logoHtml}
    <div class="neoplayer-danmaku"${options.danmaku?.bottom ? ` style="margin-bottom:${escAttr(options.danmaku.bottom)}"` : ''}>
        <div class="neoplayer-danmaku-item neoplayer-danmaku-item--demo"></div>
    </div>
    <div class="neoplayer-subtitle"></div>
    <div class="neoplayer-bezel">
        <span class="neoplayer-bezel-icon"></span>
        ${options.danmaku ? `<span class="neoplayer-danloading">${escText(tran('danmaku-loading'))}</span>` : ''}
        <span class="diplayer-loading-icon">${icons.loading}</span>
    </div>
</div>
<div class="neoplayer-controller-mask"></div>
<div class="neoplayer-controller">
    ${commentBoxHtml}
    <div class="neoplayer-icons neoplayer-icons-left">
        ${skipButton(-5)}
        <button type="button" class="neoplayer-icon neoplayer-play-icon" ${shortcut('K')} data-balloon="Play" data-balloon-pos="up" aria-label="Play">
            <span class="neoplayer-icon-content">${icons.play}</span>
        </button>
        ${skipButton(5)}
        <div class="neoplayer-volume">
            <button type="button" class="neoplayer-icon neoplayer-volume-icon" ${shortcut('M')} data-balloon="Mute" data-balloon-pos="up" aria-label="Mute">
                <span class="neoplayer-icon-content">${icons.volumeDown}</span>
            </button>
            <div class="neoplayer-volume-bar-wrap" data-balloon-pos="up">
                <div class="neoplayer-volume-bar">
                    <div class="neoplayer-volume-bar-inner" style="background:var(--neoplayer-theme, ${theme});">
                        <span class="neoplayer-thumb" style="background:var(--neoplayer-theme, ${theme})"></span>
                    </div>
                </div>
            </div>
        </div>
        <button type="button" class="neoplayer-time" title="Show remaining time" aria-pressed="false">
            <span class="neoplayer-ptime">0:00</span> /
            <span class="neoplayer-dtime">0:00</span>
        </button>
        ${liveBadge}
    </div>
    <div class="neoplayer-icons neoplayer-icons-right">
        <div class="neoplayer-speed-wrap">
            <button type="button" aria-expanded="false" class="neoplayer-speed-indicator" aria-label="${escAttr(tran('speed'))}" data-balloon="${escAttr(tran('speed'))}" data-balloon-pos="up">1x</button>
        </div>
        <div class="neoplayer-tools">${screenshotHtml}${airplayHtml}${chromecastHtml}</div>
        <div class="neoplayer-comment">
            <button class="neoplayer-icon neoplayer-comment-icon" data-balloon="${escAttr(tran('send-danmaku'))}" data-balloon-pos="up">
                <span class="neoplayer-icon-content">${icons.comment}</span>
            </button>
        </div>
        ${subtitleHtml}
        <div class="neoplayer-setting">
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
                            <button type="button" class="neoplayer-speed-slider-btn neoplayer-speed-slider-btn-minus" aria-label="Decrease speed">−</button>
                            <div class="neoplayer-speed-slider-inner">
                                <div class="neoplayer-speed-slider-track">
                                    <div class="neoplayer-speed-slider-filled"></div>
                                    <div class="neoplayer-speed-slider-thumb"></div>
                                    ${speedTicks}
                                </div>
                            </div>
                            <button type="button" class="neoplayer-speed-slider-btn neoplayer-speed-slider-btn-plus" aria-label="Increase speed">+</button>
                        </div>
                    </div>
                    <div class="neoplayer-setting-speed-list">${speedMenuItems}</div>
                </div>
                <details class="neoplayer-chapters" hidden><summary>Chapters</summary><div></div></details>
                <button type="button" class="neoplayer-setting-row neoplayer-quality-choice" disabled>Quality<strong></strong></button>
                <div class="neoplayer-quality-page" hidden>
                    <button type="button" class="neoplayer-setting-row neoplayer-quality-back" aria-label="Back to settings">‹ Back to settings</button>
                    <div class="neoplayer-quality-options"></div>
                </div>
                <div class="neoplayer-setting-row" hidden><span>Type</span><strong class="neoplayer-format"></strong></div>
                <button type="button" class="neoplayer-setting-row neoplayer-pip" hidden>Picture in picture<span>Open</span></button>
                <button type="button" class="neoplayer-setting-row neoplayer-setting-loop">${escText(tran('loop'))}<span></span></button>
                ${danmakuSettingsHtml}
            </div>
        </div>
        <div class="neoplayer-full">
            <button class="neoplayer-icon neoplayer-full-in-icon" ${shortcut('T')} aria-label="${escAttr(tran('web-fullscreen'))}" data-balloon="${escAttr(tran('web-fullscreen'))}" data-balloon-pos="up">
                <span class="neoplayer-icon-content">${icons.fullWeb}</span>
            </button>
            <button class="neoplayer-icon neoplayer-full-icon" ${shortcut('F')} aria-label="${escAttr(tran('fullscreen'))}" data-balloon="${escAttr(tran('fullscreen'))}" data-balloon-pos="up">
                <span class="neoplayer-icon-content">${icons.full}</span>
            </button>
        </div>
    </div>
    <div class="neoplayer-bar-wrap">
        <div class="neoplayer-bar-time hidden">00:00</div>
        <div class="neoplayer-bar-preview"></div>
        <div class="neoplayer-bar">
            <div class="neoplayer-loaded" style="width:0;"></div>
            <div class="neoplayer-played" style="width:0;background:var(--neoplayer-theme, ${theme})">
                <span class="neoplayer-thumb" style="background:var(--neoplayer-theme, ${theme})"></span>
            </div>
        </div>
    </div>
</div>
<div class="neoplayer-panel neoplayer-info-panel neoplayer-info-panel-hide" role="dialog" aria-label="${escAttr(tran('video-info'))}">
    <div class="neoplayer-panel-header">
        <span>${escText(tran('video-info'))}</span>
        <button type="button" class="neoplayer-info-panel-copy" title="Copy stats">Copy</button>
        <button type="button" class="neoplayer-panel-close neoplayer-info-panel-close" aria-label="Close video info">×</button>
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
<div class="neoplayer-menu">${menuHtml}</div>
<div class="neoplayer-notice-list" role="status" aria-atomic="true"></div>
<button type="button" aria-label="Play" class="neoplayer-mobile-play">${icons.play}</button>`;
}
