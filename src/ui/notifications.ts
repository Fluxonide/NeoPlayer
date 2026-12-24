import { symbol } from './symbols';
import type NeoPlayer from '../core/player';
import PlayerElements from './player-elements';

export function showNotice(player: NeoPlayer, text: string, time: number, opacity: number, id?: string): void {
    const list = player.template.noticeList;
    for (const [key, timer] of Object.entries(player.noticeList)) {
        if (timer !== null) clearTimeout(timer);
        delete player.noticeList[key];
    }
    const notice = PlayerElements.NewNotice(text, opacity, id);
    if (id === 'screenshot') notice.insertAdjacentHTML('afterbegin', symbol('check'));
    list.replaceChildren(notice);
    player.events.trigger('notice_show', notice);
    if (time <= 0) return;

    const key = id ?? '';
    player.noticeList[key] = setTimeout(() => {
        notice.addEventListener('animationend', () => notice.remove(), { once: true });
        notice.classList.add('remove-notice');
        player.events.trigger('notice_hide');
        delete player.noticeList[key];
    }, time);
}
