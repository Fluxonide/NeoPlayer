import type { NeoPlayerInstance } from '../types';
import PlayerElements from './player-elements';
import { symbol } from './symbols';

export function showNotice(player: NeoPlayerInstance, text: string, time: number, opacity: number, id?: string, icon?: 'spinner' | 'check' | 'warning'): void {
    const list = player.template.noticeList;
    for (const [key, timer] of Object.entries(player.noticeList)) {
        if (timer !== null) clearTimeout(timer);
        delete player.noticeList[key];
    }
    const notice = PlayerElements.NewNotice(text, opacity, id);
    if (id === 'screenshot') icon = 'check';
    if (icon) {
        notice.dataset.icon = icon;
        notice.insertAdjacentHTML('afterbegin', symbol(icon));
    }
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
