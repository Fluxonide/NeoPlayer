import type NeoPlayer from '../core/player';

// Observe the shared controls once, even when switching quality replaces the video.
export function bindSubtitleLayout(player: NeoPlayer): void {
    const { container, template } = player;
    const { controller, subtitle, barPreview } = template;
    container.style.setProperty('--neoplayer-caption-offset', player.options.subtitle?.bottom ?? '40px');
    if (typeof ResizeObserver === 'undefined') {
        player.on('destroy', () => container.style.removeProperty('--neoplayer-caption-offset'));
        return;
    }

    const tools = controller.querySelector<HTMLElement>('.neoplayer-tools');
    const observer = new ResizeObserver(() => {
        // Use layout offsets so the toolbar's slide animation cannot move the captions.
        const clearance = (element: HTMLElement | null) => {
            if (!element?.offsetHeight) return 0;
            let top = 0;
            for (let node: HTMLElement | null = element; node && node !== container; node = node.offsetParent as HTMLElement | null) {
                top += node.offsetTop;
            }
            const bottom = container.clientHeight - top + 8;
            return bottom + subtitle.offsetHeight <= container.clientHeight ? bottom : 0;
        };
        container.style.setProperty('--neoplayer-caption-height', `${subtitle.offsetHeight}px`);
        container.style.setProperty('--neoplayer-tools-clearance', `${clearance(tools)}px`);
        container.style.setProperty('--neoplayer-preview-clearance', `${clearance(barPreview)}px`);
    });
    for (const element of [container, controller, subtitle, tools, barPreview]) {
        if (element) observer.observe(element);
    }
    player.on('destroy', () => {
        observer.disconnect();
        for (const name of ['caption-height', 'caption-offset', 'tools-clearance', 'preview-clearance']) {
            container.style.removeProperty(`--neoplayer-${name}`);
        }
    });
}
