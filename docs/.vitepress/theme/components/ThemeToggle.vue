<template>
    <button
        class="theme-toggle"
        type="button"
        :aria-label="dark ? 'Switch to light mode' : 'Switch to dark mode'"
        :title="dark ? 'Light mode' : 'Dark mode'"
        @click="toggle"
    >
        {{ dark ? '☀' : '☾' }}
    </button>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';

const dark = ref(false);

onMounted(() => {
    dark.value = localStorage.getItem('neoplayer-theme') === 'dark';
    document.documentElement.setAttribute('data-theme', dark.value ? 'dark' : 'light');
});

function toggle() {
    dark.value = !dark.value;
    const theme = dark.value ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('neoplayer-theme', theme);
}
</script>
