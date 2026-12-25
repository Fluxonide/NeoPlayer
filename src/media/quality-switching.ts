import type NeoPlayer from '../core/player';
import { bindVideoEvents, unbindVideoEvents } from '../core/video-events';
import { renderVideo } from '../ui/video-markup';
import { releaseSource } from './media-source';
import { saveQuality } from './quality';

const pending = new WeakMap<NeoPlayer, (failed: boolean) => void>();

export function cancelQualitySwitch(player: NeoPlayer): void {
    pending.get(player)?.(false);
}

export function failQualitySwitch(player: NeoPlayer): void {
    pending.get(player)?.(true);
}

export function switchQuality(player: NeoPlayer, index: number | string): void {
    const idx = typeof index === 'string' ? parseInt(index, 10) : index;
    const choices = player.options.video.quality;
    const choice = choices?.[idx];
    if (!choices || !choice || player.switchingQuality) return;
    if (player.qualityIndex === idx) {
        if (player.options.rememberQuality) saveQuality(choice);
        return;
    }

    player.prevIndex = player.qualityIndex;
    player.qualityIndex = idx;
    player.switchingQuality = true;
    player.quality = choice;

    const paused = player.video.paused;
    player.video.pause();

    const videoHTML = renderVideo({
        current: false,
        pic: null,
        screenshot: player.options.screenshot,
        preload: 'auto',
        url: player.quality.url,
        subtitle: player.options.subtitle,
    });

    const videoEle = new DOMParser().parseFromString(videoHTML, 'text/html').body.firstChild as HTMLVideoElement;

    player.template.videoWrap.insertBefore(videoEle, player.template.videoWrap.getElementsByTagName('div')[0]);

    const previous = player.video;
    const { type, subtitle } = player;
    const plugins = { ...player.plugins };
    const controller = new AbortController();
    const finish = () => {
        controller.abort();
        pending.delete(player);
        player.prevVideo = null;
        player.switchingQuality = false;
    };
    pending.set(player, (failed) => {
        finish();
        unbindVideoEvents(player);
        player.template.noticeList.querySelector('#neoplayer-notice-switch-quality')?.remove();
        releaseSource(videoEle);
        videoEle.remove();
        player.video = previous;
        player.type = type;
        player.subtitle = subtitle;
        Object.assign(player.plugins, plugins);
        player.qualityIndex = player.prevIndex;
        player.quality = choices[player.qualityIndex];
        bindVideoEvents(player, previous);
        if (failed) {
            player.bezel.dismissSkip();
            player.controller.setPreviewSource(player.quality.url, type);
            player.controller.refreshTimeline();
            if (!paused) previous.play();
            player.setting.updateQuality();
        }
    });
    player.prevVideo = previous;
    player.video = videoEle;
    player.initVideo(player.video, player.quality.type ?? player.options.video.type ?? 'auto');
    player.seek(player.prevVideo.currentTime, true);
    player.notice(`${player.tran('switching-quality').replace('%q', player.quality.name)}`, -1, undefined, 'switch-quality');

    let retriedAlignment = false;
    videoEle.addEventListener(
        'canplay',
        () => {
            if (player.video === videoEle && player.prevVideo) {
                // Encodes may end at different times or round seeks to a nearby frame.
                const target = Number.isFinite(videoEle.duration) ? Math.min(previous.currentTime, videoEle.duration) : previous.currentTime;
                if (!retriedAlignment && Math.abs(videoEle.currentTime - target) > 0.05) {
                    retriedAlignment = true;
                    player.seek(target, true);
                    return;
                }
                finish();
                releaseSource(previous);
                previous.remove();
                player.video.classList.add('neoplayer-video-current');
                if (!paused) {
                    // Calling play() at the end would restart a shorter encode.
                    if (videoEle.currentTime >= videoEle.duration && !player.setting.loop) player.pause();
                    else videoEle.play();
                }
                player.notice(`${player.tran('switched-quality').replace('%q', choice.name)}`, undefined, undefined, 'switch-quality');
                if (player.options.rememberQuality) saveQuality(choice);
                player.events.trigger('quality_end');
            }
        },
        { signal: controller.signal }
    );

    videoEle.addEventListener(
        'error',
        () => {
            if (player.video !== videoEle || !player.video.error || !player.prevVideo) return;
            failQualitySwitch(player);
        },
        { signal: controller.signal }
    );
    player.events.trigger('quality_start', player.quality);
}
