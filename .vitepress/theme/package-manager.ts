import { onMounted, onUnmounted, provide, ref } from 'vue'

export const preferenceKey = Symbol('package manager')
export const managers = ['npm', 'pnpm', 'bun'] as const
type Manager = typeof managers[number]
const storageKey = 'paraspace.packageManager'

export function providePackageManager() {
  const manager = ref<Manager>('npm')
  function restore() {
    try {
      const saved = localStorage.getItem(storageKey)
      manager.value = managers.find(name => name === saved) ?? 'npm'
    } catch { /* Keep the in-memory selection when storage is unavailable. */ }
  }
  function sync(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) restore()
  }
  onMounted(() => {
    restore()
    window.addEventListener('storage', sync)
  })
  onUnmounted(() => window.removeEventListener('storage', sync))
  provide(preferenceKey, {
    manager,
    select(name: Manager) {
      manager.value = name
      try { localStorage.setItem(storageKey, name) } catch { /* Storage is optional. */ }
    },
  })
}
