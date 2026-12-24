import type NeoPlayer from '../core/player';
import { saveQuality } from './quality';
import { bindVideoEvents } from '../core/video-events';
import { renderVideo } from '../ui/video-markup';

export function switchQuality(player: NeoPlayer, index: number | string): void {
    const idx = typeof index === 'string' ? parseInt(index, 10) : index;
    const choice = player.options.video.quality?.[idx];
    if (!choice || player.switchingQuality) return;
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

    player.prevVideo = player.video;
    player.video = videoEle;
    player.initVideo(player.video, player.quality.type ?? player.options.video.type ?? 'auto');
    player.seek(player.prevVideo.currentTime, true);
    player.notice(`${player.tran('switching-quality').replace('%q', player.quality.name)}`, -1, undefined, 'switch-quality');
    player.events.trigger('quality_start', player.quality);

    videoEle.addEventListener('canplay', () => {
        if (player.video === videoEle && player.prevVideo) {
            if (player.video.currentTime !== player.prevVideo.currentTime) {
                player.seek(player.prevVideo.currentTime, true);
                return;
            }
            player.template.videoWrap.removeChild(player.prevVideo);
            player.video.classList.add('neoplayer-video-current');
            if (!paused) player.video.play();
            player.prevVideo = null;
            player.notice(`${player.tran('switched-quality').replace('%q', player.quality!.name)}`, undefined, undefined, 'switch-quality');
            player.switchingQuality = false;
            if (player.options.rememberQuality) saveQuality(choice);
            player.events.trigger('quality_end');
        }
    });

    videoEle.addEventListener('error', () => {
        if (player.video !== videoEle || !player.video.error || !player.prevVideo) return;
        player.template.videoWrap.removeChild(player.video);
        player.video = player.prevVideo;
        bindVideoEvents(player, player.video);
        if (!paused) player.video.play();
        player.qualityIndex = player.prevIndex;
        player.quality = player.options.video.quality![player.qualityIndex];
        player.controller.setPreviewSource(player.quality.url, player.quality.type ?? player.options.video.type ?? 'auto');
        player.prevVideo = null;
        player.switchingQuality = false;
        player.setting.updateQuality();
    });
}
