// Decorative symbols inherit the surrounding control's color and accessible label.
const paths = {
    spinner: 'M12 3a9 9 0 1 1-9 9',
    warning: 'M12 3 2 21h20L12 3zM12 9v5m0 2v2',
    check: 'M4 12l5 5L20 6',
    close: 'M5 5l14 14M19 5 5 19',
    back: 'M15 5l-7 7 7 7',
    next: 'M9 5l7 7-7 7',
    plus: 'M3 12h18M12 3v18',
    minus: 'M3 12h18',
    fastForward: 'M2 5v14l10-7zM12 5v14l10-7z',
};

export function symbol(name: keyof typeof paths): string {
    const paint = name === 'fastForward' ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="3"';
    return `<svg class="neoplayer-symbol" aria-hidden="true" viewBox="0 0 24 24" ${paint}><path d="${paths[name]}"/></svg>`;
}
