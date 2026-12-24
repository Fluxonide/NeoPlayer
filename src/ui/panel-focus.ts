import type { NeoPlayerInstance } from '../types';

/** Return to the opener unless the user has already moved focus elsewhere. */
export function rememberFocus(player: NeoPlayerInstance, panel: HTMLElement, opener: Element | null = document.activeElement): () => void {
    const target = opener instanceof HTMLElement && player.container.contains(opener) && !panel.contains(opener) ? opener : null;
    return () => {
        const active = document.activeElement;
        if (active && active !== document.body && !panel.contains(active) && active !== target) return;
        const { playButton, mobilePlayButton } = player.template;
        for (const button of [target, playButton, mobilePlayButton]) {
            if (!button?.isConnected || !button.getClientRects().length || button.closest('[inert]')) continue;
            if (player.template.controller.contains(button) || button === mobilePlayButton) player.controller.setAutoHide();
            button.focus({ preventScroll: true });
            if (document.activeElement === button) return;
        }
    };
}

export function closePlayerMenus(player: NeoPlayerInstance): boolean {
    if (player.contextmenu.shown) player.contextmenu.hide();
    else if (player.template.settingBox.classList.contains('neoplayer-setting-box-open')) player.setting.hide();
    else if (player.template.subtitlesBox?.classList.contains('neoplayer-subtitles-box-open')) player.subtitles?.hide();
    else if (player.template.controller.classList.contains('neoplayer-controller-comment')) player.comment?.hide();
    else return false;
    return true;
}
