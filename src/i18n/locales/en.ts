export type TranslationKey =
    | 'danmaku-loading'
    | 'top'
    | 'bottom'
    | 'rolling'
    | 'input-danmaku-enter'
    | 'about-author'
    | 'neoplayer-feedback'
    | 'about-neoplayer'
    | 'loop'
    | 'speed'
    | 'opacity-danmaku'
    | 'normal'
    | 'please-input-danmaku'
    | 'set-danmaku-color'
    | 'set-danmaku-type'
    | 'show-danmaku'
    | 'video-failed'
    | 'danmaku-failed'
    | 'danmaku-send-failed'
    | 'switching-quality'
    | 'quality-failed'
    | 'ff'
    | 'rew'
    | 'unlimited-danmaku'
    | 'send-danmaku'
    | 'setting'
    | 'fullscreen'
    | 'web-fullscreen'
    | 'exit-fullscreen'
    | 'exit-web-fullscreen'
    | 'send'
    | 'screenshot'
    | 'airplay'
    | 'chromecast'
    | 'subtitle'
    | 'off'
    | 'show-subs'
    | 'hide-subs'
    | 'volume'
    | 'live'
    | 'video-info';

const standard: Record<TranslationKey, string> = {
    'danmaku-loading': 'Danmaku is loading',
    top: 'Top',
    bottom: 'Bottom',
    rolling: 'Rolling',
    'input-danmaku-enter': 'Input danmaku, hit Enter',
    'about-author': 'About author',
    'neoplayer-feedback': 'NeoPlayer feedback',
    'about-neoplayer': 'About NeoPlayer',
    loop: 'Loop',
    speed: 'Speed',
    'opacity-danmaku': 'Opacity for danmaku',
    normal: 'Normal',
    'please-input-danmaku': 'Please input danmaku content!',
    'set-danmaku-color': 'Set danmaku color',
    'set-danmaku-type': 'Set danmaku type',
    'show-danmaku': 'Show danmaku',
    'video-failed': 'Couldn’t load the video',
    'danmaku-failed': 'Danmaku load failed',
    'danmaku-send-failed': 'Danmaku send failed',
    'switching-quality': 'Switching to %q…',
    'quality-failed': 'Quality switch failed',
    ff: 'FF %s s',
    rew: 'REW %s s',
    'unlimited-danmaku': 'Unlimited danmaku',
    'send-danmaku': 'Send danmaku',
    setting: 'Settings',
    fullscreen: 'Full screen',
    'web-fullscreen': 'Web full screen',
    'exit-fullscreen': 'Exit full screen',
    'exit-web-fullscreen': 'Exit web full screen',
    send: 'Send',
    screenshot: 'Screenshot',
    airplay: 'AirPlay',
    chromecast: 'ChromeCast',
    subtitle: 'Subtitle',
    off: 'Off',
    'show-subs': 'Show subtitle',
    'hide-subs': 'Hide subtitle',
    volume: 'Volume',
    live: 'Live',
    'video-info': 'Video info',
};

export default standard;
