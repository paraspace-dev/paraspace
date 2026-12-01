<script setup>
import { inject } from 'vue'
import { preferenceKey, managers } from './package-manager'

const { manager, select } = inject(preferenceKey)
</script>

<template>
  <div class="package-example">
    <div class="manager-options" role="group" aria-label="Package manager">
      <button v-for="name in managers" :key="name" type="button"
        :aria-pressed="manager === name" @click="select(name)">{{ name }}</button>
    </div>
    <slot :name="manager" />
  </div>
</template>

<style scoped>
.manager-options {
  display: flex;
  gap: 1rem;
  font: .8rem var(--vp-font-family-mono);
  color: var(--vp-c-text-2);
}
.manager-options button { padding: .25rem 0; }
.manager-options button[aria-pressed="true"] {
  color: var(--vp-c-text-1);
  box-shadow: inset 0 -2px var(--vp-c-brand-1);
}
.package-example { margin: 1rem 0; }
.package-example :deep(div[class*="language-"]) { margin-top: .25rem; }
</style>
