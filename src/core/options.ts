/* global NEOPLAYER_VERSION */
import { preferredQuality } from '../media/quality';
import defaultApiBackend from '../danmaku/api-client';
import { NeoPlayerInstance, NeoPlayerOptions } from '../types';

export default function handleOption(options: Partial<NeoPlayerOptions> & { video: NeoPlayerOptions['video'] }): NeoPlayerOptions {
    const defaultOption: NeoPlayerOptions = {
        container: (options.element ?? document.getElementsByClassName('neoplayer')[0]) as HTMLElement,
        live: false,
        autoplay: false,
        theme: '#b7daff',
        loop: false,
        lang: (navigator.language || ((navigator as Navigator & { browserLanguage?: string }).browserLanguage ?? 'en')).toLowerCase(),
        screenshot: false,
        rememberQuality: true,
        airplay: true,
        chromecast: false,
        hotkey: true,
        globalHotkey: true,
        preload: 'metadata',
        volume: 1,
        playbackSpeed: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
        apiBackend: defaultApiBackend,
        video: {} as NeoPlayerOptions['video'],
        contextmenu: [],
        mutex: true,
        pluginOptions: { hls: {}, flv: {}, dash: {}, webtorrent: {} },
        preventClickToggle: false,
    };

    // Merge defaults into options (only for keys not already set)
    (Object.keys(defaultOption) as (keyof NeoPlayerOptions)[]).forEach((key) => {
        if (!Object.prototype.hasOwnProperty.call(options, key)) {
            (options as Record<string, unknown>)[key] = defaultOption[key];
        }
    });

    const merged = { ...options } as NeoPlayerOptions;

    // Video defaults
    if (merged.video) {
        if (!merged.video.type) merged.video.type = 'auto';
    }

    // Danmaku defaults
    if (merged.danmaku && typeof merged.danmaku === 'object') {
        if (!merged.danmaku.user) merged.danmaku.user = 'Fluxonide';
    }

    // Subtitle defaults
    if (merged.subtitle) {
        if (!merged.subtitle.type) merged.subtitle.type = 'webvtt';
        if (!merged.subtitle.fontSize) merged.subtitle.fontSize = '20px';
        if (!merged.subtitle.bottom) merged.subtitle.bottom = '40px';
        if (!merged.subtitle.color) merged.subtitle.color = '#fff';
    }

    if (merged.rememberQuality && merged.video.quality && merged.video.quality.length > 1) {
        const index = preferredQuality(merged.video.quality);
        if (index >= 0) merged.video = { ...merged.video, defaultQuality: index };
    }
    if (merged.video.quality && merged.video.defaultQuality !== undefined) {
        merged.video.url = merged.video.quality[merged.video.defaultQuality].url;
    }

    // Lang to lowercase
    if (merged.lang) {
        merged.lang = merged.lang.toLowerCase();
    }

    // Append built-in context menu items
    merged.contextmenu = (merged.contextmenu ?? []).concat([
        {
            icon: 'info' as const,
            key: 'video-info',
            click: (player) => {
                player.infoPanel.toggle();
            },
        },
        ...(merged.hotkey
            ? [
                  {
                      icon: 'keyboard' as const,
                      text: 'Keyboard shortcuts',
                      shortcut: '?',
                      click: (player: NeoPlayerInstance) => player.hotkey.toggleHelp(),
                  },
              ]
            : []),
        {
            icon: 'author' as const,
            key: 'about-author',
            link: 'https://github.com/Fluxonide',
        },
        {
            icon: 'player' as const,
            text: `NeoPlayer v${NEOPLAYER_VERSION}`,
            link: 'https://github.com/Fluxonide/NeoPlayer',
        },
    ]);

    return merged;
}
