// Globals injected by Vite define
declare const NEOPLAYER_VERSION: string;
declare const GIT_HASH: string;

// SVG files are imported as raw inline strings via Vite ?raw
declare module '*.svg?raw' {
    const content: string;
    export default content;
}

// CSS side-effect imports
declare module '*.css' {}
