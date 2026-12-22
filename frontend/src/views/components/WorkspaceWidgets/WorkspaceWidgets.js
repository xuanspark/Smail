import { computed } from 'vue'

import { useGlobalStatusStore } from '../../../stores/useGlobalStatusStore'

// 小组件定义是主看板与偏好页的单一来源；id 用于持久化与 DOM 定位。
// 只保留有真实统计口径的卡片，不展示无法核实的指标。
export const WORKSPACE_WIDGETS = [
  {
    id: 'storage',
    title: '存储空间',
    desc: '展示当前邮箱已收邮件体积与邮件数量，用于判断容量使用情况。',
    icon: '💾'
  },
  {
    id: 'traffic',
    title: '邮件吞吐',
    desc: '汇总最近 24 小时的收信与发信数量，便于掌握账号活跃度。',
    icon: '⚡'
  },
  {
    id: 'security',
    title: '安全拦截',
    desc: '展示最近 24 小时认证未通过的收信数与当前黑名单条目。',
    icon: '🛡️'
  }
]

const STORAGE_KEY = 'smail.workspace.widgets'

// 读取本地偏好；存储不可用或内容非法时回退到全部启用。
export function readWidgetPreference() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return Object.fromEntries(WORKSPACE_WIDGETS.map(item => [item.id, parsed[item.id] !== false]))
  } catch {
    return {}
  }
}

export function writeWidgetPreference(value) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    // 本地偏好只影响展示，写入失败不阻止用户操作。
  }
}

// 首次进入时确保 store 中已有偏好对象，主看板与设置页共享同一份状态。
export function ensureWidgetPreference(globalStatus) {
  if (globalStatus.workspaceWidgets === null || typeof globalStatus.workspaceWidgets !== 'object') {
    globalStatus.workspaceWidgets = { ...readWidgetPreference() }
  }
  return globalStatus.workspaceWidgets
}

export function usePage() {
  const globalStatus = useGlobalStatusStore()
  ensureWidgetPreference(globalStatus)

  const enabledMap = computed(() => globalStatus.workspaceWidgets || {})
  const isEnabled = id => enabledMap.value[id] !== false

  const toggle = id => {
    const next = { ...enabledMap.value, [id]: !isEnabled(id) }
    globalStatus.workspaceWidgets = next
    writeWidgetPreference(next)
  }

  const reset = () => {
    const next = Object.fromEntries(WORKSPACE_WIDGETS.map(item => [item.id, true]))
    globalStatus.workspaceWidgets = next
    writeWidgetPreference(next)
  }

  const enabledCount = computed(() => WORKSPACE_WIDGETS.filter(item => isEnabled(item.id)).length)

  return {
    widgets: WORKSPACE_WIDGETS,
    isEnabled,
    toggle,
    reset,
    enabledCount
  }
}
