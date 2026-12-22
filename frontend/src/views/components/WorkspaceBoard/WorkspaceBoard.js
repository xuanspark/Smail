import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import { http } from '@/utils/axios'
import { useGlobalStatusStore } from '@/stores/useGlobalStatusStore'
import { ensureWidgetPreference } from '../WorkspaceWidgets/WorkspaceWidgets.js'

// 未做账号级配额时，进度条用这一基准表现已用量级，不作为限制依据。
const STORAGE_DISPLAY_BASELINE = 10 * 1024 * 1024 * 1024

export function formatBytes(value) {
  const bytes = Number(value)
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let size = bytes
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024
    unit += 1
  }
  const digits = size >= 100 || unit === 0 ? 0 : 1
  return `${size.toFixed(digits)} ${units[unit]}`
}

export function usePage() {
  const globalStatus = useGlobalStatusStore()
  ensureWidgetPreference(globalStatus)

  const loading = ref(false)
  const error = ref('')
  const stats = ref(null)

  const load = async () => {
    if (loading.value) return
    loading.value = true
    error.value = ''
    try {
      const response = await http.get('/api/v1/workspace/stats')
      if (response?.errorNo !== 0 || !response.data) {
        throw new Error(response?.errorMsg || '读取工作台统计失败')
      }
      stats.value = response.data
    } catch (cause) {
      error.value = cause?.message || '读取工作台统计失败'
      stats.value = null
    } finally {
      loading.value = false
    }
  }

  const storage = computed(() => stats.value?.storage || { usedBytes: 0, mailCount: 0 })
  const traffic = computed(() => stats.value?.traffic || { received: 0, sent: 0 })
  const security = computed(() => stats.value?.security || { blacklisted: 0, authFailed: 0 })

  // 进度条长度只用于可视化，不对外声明配额比例。
  const storagePercent = computed(() => {
    const used = Number(storage.value.usedBytes) || 0
    return Math.min(100, Math.round((used / STORAGE_DISPLAY_BASELINE) * 100))
  })

  const enabled = id => globalStatus.workspaceWidgets?.[id] !== false
  const visible = computed(() => ({
    storage: enabled('storage'),
    traffic: enabled('traffic'),
    security: enabled('security')
  }))
  const visibleCount = computed(() => Object.values(visible.value).filter(Boolean).length)

  // 页面停留期间定期刷新，避免看到过期数字。
  let timer = null
  onMounted(() => {
    load()
    timer = setInterval(load, 5 * 60 * 1000)
  })
  onBeforeUnmount(() => {
    if (timer) clearInterval(timer)
    timer = null
  })

  return {
    loading,
    error,
    stats,
    storage,
    traffic,
    security,
    storagePercent,
    visible,
    visibleCount,
    load,
    formatBytes
  }
}
