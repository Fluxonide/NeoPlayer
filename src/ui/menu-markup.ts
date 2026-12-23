import type { PlayerMarkupData } from './player-markup';
import { escAttr, escText } from './markup-helpers';

export function renderMenu({ options, tran }: PlayerMarkupData): string {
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
    return (options.contextmenu ?? [])
        .map((item) => {
            const label = item.key ? escText(tran(item.key)) : escText(item.text ?? '');
            const hint = item.shortcut ? `<kbd>${escText(item.shortcut)}</kbd>` : item.link ? menuIcon('arrow') : '';
            const content = `${menuIcon(item.icon ?? 'action')}<span>${label}</span>${hint}`;
            const control = item.link ? `<a target="_blank" rel="noopener" href="${escAttr(item.link)}">${content}</a>` : `<button type="button">${content}</button>`;
            return `<div class="neoplayer-menu-item">${control}</div>`;
        })
        .join('');
}
