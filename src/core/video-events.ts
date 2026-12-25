import type NeoPlayer from './player';
import utils from './utils';

export function bindPlayerEvents(player: NeoPlayer): void {
    // Duration
    player.on('durationchange', () => {
        const { video } = player;
        if (Number.isFinite(video.duration)) {
            player.controller.updateTime();
            player.template.dtime.innerHTML = utils.secondToTime(video.duration);
        }
    });

    // MSE can evict a range without firing a progress event.
    const refreshBuffer = () => {
        if (!player.moveBar) player.bar.updateBuffered(player.video);
    };
    for (const event of ['progress', 'durationchange', 'seeking', 'seeked', 'waiting', 'canplay', 'timeupdate'] as const) {
        player.on(event, refreshBuffer);
    }
    player.on('emptied', () => {
        player.bar.set('played', 0, 'width');
        player.bar.set('loaded', 0, 'width');
    });

    // Error
    player.on('error', () => {
        if (!player.video.error) return;
        if (player.tran && player.type !== 'webtorrent') {
            player.notice(player.tran('video-failed'));
        }
    });

    // Ended
    player.on('ended', () => {
        player.bar.set('played', 1, 'width');
        if (!player.setting.loop) {
            player.pause();
        } else {
            player.seek(0, true);
            player.play();
        }
        if (player.danmaku) player.danmaku.danIndex = 0;
    });

    player.on('play', () => {
        if (player.paused) player.play(true);
    });

    player.on('pause', () => {
        if (!player.paused) player.pause(true);
    });

    // Preserve playback rate when browser resets it (e.g. 3-finger tap on macOS)
    player.on('ratechange', () => {
        if (player._savedPlaybackRate && player.video.playbackRate !== player._savedPlaybackRate) {
            const target = player._savedPlaybackRate;
            setTimeout(() => {
                if (player._savedPlaybackRate === target && player.video.playbackRate !== target) {
                    player.video.playbackRate = target;
                }
            }, 0);
        }
    });

    player.on('timeupdate', () => {
        if (!player.moveBar) {
            player.bar.set('played', player.video.currentTime / player.video.duration, 'width');
            player.controller.updateTime();
        }
    });
}

const bindings = new WeakMap<NeoPlayer, AbortController>();

export function unbindVideoEvents(player: NeoPlayer): void {
    bindings.get(player)?.abort();
    bindings.delete(player);
}

export function bindVideoEvents(player: NeoPlayer, video: HTMLVideoElement): void {
    unbindVideoEvents(player);
    player.template.video = video;
    const track = video.querySelector<HTMLTrackElement>('.neoplayer-subtrack');
    if (track) player.template.subtrack = track;
    player.bar.updateBuffered(video);
    const controller = new AbortController();
    bindings.set(player, controller);
    for (const eventName of player.events.videoEvents) {
        video.addEventListener(eventName, (event) => player.events.trigger(eventName, event), { signal: controller.signal });
    }
}
