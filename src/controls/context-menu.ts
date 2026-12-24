import type { NeoPlayerInstance } from '../types';

class ContextMenu {
    private player: NeoPlayerInstance;
    shown: boolean;
    private contextmenuHandler: (e: MouseEvent) => void;

    constructor(player: NeoPlayerInstance) {
        this.player = player;
        this.shown = false;

        Array.prototype.slice.call(this.player.template.menuItem).forEach((item: HTMLElement, index: number) => {
            if (this.player.options.contextmenu?.[index]?.click) {
                item.addEventListener('click', () => {
                    this.player.options.contextmenu?.[index]?.click?.(this.player);
                    this.hide();
                });
            }
        });

        this.contextmenuHandler = (e: MouseEvent) => {
            if (this.shown) {
                this.hide();
                return;
            }

            e.preventDefault();

            const clientRect = this.player.container.getBoundingClientRect();
            this.show(e.clientX - clientRect.left, e.clientY - clientRect.top);

            this.player.template.mask.addEventListener('click', () => {
                this.hide();
            });
        };

        this.player.container.addEventListener('contextmenu', this.contextmenuHandler);
    }

    show(x: number, y: number): void {
        const { menu } = this.player.template;
        menu.classList.add('neoplayer-menu-show');

        const { clientWidth, clientHeight } = this.player.container;
        const left = x + menu.offsetWidth > clientWidth ? x - menu.offsetWidth : x;
        const top = y + menu.offsetHeight > clientHeight ? y - menu.offsetHeight : y;
        menu.style.left = `${Math.max(0, Math.min(left, clientWidth - menu.offsetWidth))}px`;
        menu.style.top = `${Math.max(0, Math.min(top, clientHeight - menu.offsetHeight))}px`;

        this.player.template.mask.classList.add('neoplayer-mask-show');
        this.shown = true;
        this.player.events.trigger('contextmenu_show');
    }

    hide(): void {
        this.player.template.mask.classList.remove('neoplayer-mask-show');
        this.player.template.menu.classList.remove('neoplayer-menu-show');
        this.shown = false;
        this.player.events.trigger('contextmenu_hide');
    }

    destroy(): void {
        this.player.container.removeEventListener('contextmenu', this.contextmenuHandler);
    }
}

export default ContextMenu;
