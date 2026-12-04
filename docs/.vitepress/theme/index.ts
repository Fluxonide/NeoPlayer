import type { Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import NeoPlayer from './components/NeoPlayer.vue';
import ThemeToggle from './components/ThemeToggle.vue';
import './style.css';

export default {
    extends: DefaultTheme,
    enhanceApp({ app }) {
        app.component('NeoPlayer', NeoPlayer);
        app.component('ThemeToggle', ThemeToggle);
    },
} satisfies Theme;
