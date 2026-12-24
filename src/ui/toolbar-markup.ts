import type { SubtitleUrlItem } from '../types';
import { renderSettings } from './settings-markup';
import type { PlayerMarkupData } from './player-markup';
import { escAttr, escText } from './markup-helpers';

export function renderToolbar(data: PlayerMarkupData, theme: string): string {
    const { options, index, tran, icons } = data;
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

    const commentBoxHtml = options.danmaku
        ? `
    <div class="neoplayer-icons neoplayer-comment-box">
        <button class="neoplayer-icon neoplayer-comment-setting-icon" aria-label="${escAttr(tran('setting'))}" data-balloon="${escAttr(tran('setting'))}" data-balloon-pos="up">
            <span class="neoplayer-icon-content">${icons.palette}</span>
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

    const liveBadge = options.live ? `<span class="neoplayer-live-badge"><span class="neoplayer-live-dot" style="background:var(--neoplayer-accent, ${theme});"></span>${escText(tran('live'))}</span>` : '';

    return `    ${commentBoxHtml}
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
                    <div class="neoplayer-volume-bar-inner" style="background:var(--neoplayer-accent, ${theme});">
                        <span class="neoplayer-thumb" style="background:var(--neoplayer-accent, ${theme})"></span>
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
${renderSettings(data)}
        <div class="neoplayer-full">
            <button class="neoplayer-icon neoplayer-full-in-icon" ${shortcut('T')} aria-label="${escAttr(tran('web-fullscreen'))}" data-balloon="${escAttr(tran('web-fullscreen'))}" data-balloon-pos="up">
                <span class="neoplayer-icon-content">${icons.fullWeb}</span>
            </button>
            <button class="neoplayer-icon neoplayer-full-icon" ${shortcut('F')} aria-label="${escAttr(tran('fullscreen'))}" data-balloon="${escAttr(tran('fullscreen'))}" data-balloon-pos="up">
                <span class="neoplayer-icon-content">${icons.full}</span>
            </button>
        </div>
    </div>`;
}
