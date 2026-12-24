import type { Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import InstallCommand from './components/InstallCommand.vue';
import LinkArrow from './components/LinkArrow.vue';
import NeoPlayer from './components/NeoPlayer.vue';
import './style.css';

export default {
    extends: DefaultTheme,
    enhanceApp({ app }) {
        app.component('NeoPlayer', NeoPlayer);
        app.component('InstallCommand', InstallCommand);
        app.component('LinkArrow', LinkArrow);
    },
} satisfies Theme;
