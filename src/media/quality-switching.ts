import type NeoPlayer from '../core/player';
import { bindVideoEvents, unbindVideoEvents } from '../core/video-events';
import { showNotice } from '../ui/notifications';
import { renderVideo } from '../ui/video-markup';
import { releaseSource } from './media-source';
import { saveQuality } from './quality';

interface PendingSwitch {
    target: number;
    cancel: (failed: boolean) => void;
}

const pending = new WeakMap<NeoPlayer, PendingSwitch>();

export function updateQualityTarget(player: NeoPlayer, time: number): void {
    const change = pending.get(player);
    if (change) change.target = time;
}

export function cancelQualitySwitch(player: NeoPlayer): void {
    pending.get(player)?.cancel(false);
}

export function failQualitySwitch(player: NeoPlayer): void {
    pending.get(player)?.cancel(true);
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
    const resume = () => {
        if (player.paused) return;
        // Calling play() at the end would restart a shorter encode.
        if (player.video.currentTime >= player.video.duration && !player.setting.loop) player.pause();
        else player.play();
    };
    const cancel = (failed: boolean) => {
        finish();
        unbindVideoEvents(player);
        if (!failed) player.template.noticeList.querySelector('#neoplayer-notice-switch-quality')?.remove();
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
            previous.muted = videoEle.muted;
            previous.volume = videoEle.volume;
            previous.playbackRate = player._savedPlaybackRate;
            if (change.target !== previous.currentTime) player.seek(change.target, true);
            player.controller.refreshTimeline();
            resume();
            player.setting.updateQuality();
            showNotice(player, player.tran('quality-failed'), 2500, 1, 'switch-quality', 'warning');
        }
    };
    const change = { target: previous.currentTime, cancel };
    pending.set(player, change);
    player.prevVideo = previous;
    player.video = videoEle;
    player.initVideo(player.video, player.quality.type ?? player.options.video.type ?? 'auto');
    if (controller.signal.aborted) return;
    player.seek(change.target, true);
    showNotice(
        player,
        player.tran('switching-quality').replace('%q', () => choice.name),
        -1,
        1,
        'switch-quality',
        'spinner'
    );

    let retriedAlignment = false;
    videoEle.addEventListener(
        'canplay',
        () => {
            if (player.video === videoEle && player.prevVideo) {
                // Encodes may end at different times or round seeks to a nearby frame.
                const target = Number.isFinite(videoEle.duration) ? Math.min(change.target, videoEle.duration) : change.target;
                if (!retriedAlignment && Math.abs(videoEle.currentTime - target) > 0.05) {
                    retriedAlignment = true;
                    player.seek(target, true);
                    return;
                }
                finish();
                releaseSource(previous);
                previous.remove();
                player.video.classList.add('neoplayer-video-current');
                videoEle.playbackRate = player._savedPlaybackRate;
                resume();
                showNotice(player, choice.name, 1200, 1, 'switch-quality', 'check');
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
