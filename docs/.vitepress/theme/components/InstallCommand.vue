<template>
    <div class="install-command">
        <code>{{ command }}</code>
        <button type="button" aria-live="polite" @click="copy">{{ label }}</button>
    </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';

const command = 'npm install neoplayer';
const label = ref('Copy');
let timer: ReturnType<typeof setTimeout>;

async function copy() {
    try {
        await navigator.clipboard.writeText(command);
        label.value = 'Copied';
    } catch {
        label.value = 'Select text to copy';
    }
    clearTimeout(timer);
    timer = setTimeout(() => (label.value = 'Copy'), 2500);
}

onBeforeUnmount(() => clearTimeout(timer));
</script>
