import { computed, ref, watch } from 'vue'
import {
  ArrowRight,
  Checked,
  Connection,
  DataBoard,
  Document,
  Filter,
  FolderOpened,
  Grid,
  Lock,
  Setting,
  User
} from '@element-plus/icons-vue'

import lang from '../../../i18n/i18n'
import { useGlobalStatusStore } from '../../../stores/useGlobalStatusStore'

// 安全模块的子项顺序与后端权限保持一致；密保问题必须保留，普通用户依赖它与恢复码组合重置密码。
const SECURITY_SECTIONS = [
  { id: 'profile', label: '个人资料', section: 'profile' },
  { id: 'security-policy', label: '安全策略', section: 'security-policy' },
  { id: 'password', label: '修改密码', section: 'password' },
  { id: 'recovery', label: '安全码', section: 'recovery' },
  { id: 'question', label: '密保问题', section: 'question' },
  { id: 'external-email', label: '外部安全邮箱', section: 'external-email' },
  { id: 'totp', label: '手机动态码', section: 'totp' },
  { id: 'webauthn', label: '安全密钥', section: 'webauthn' }
]

// 一级分类与二级子项的单一来源，抽屉导航和内容区共用，避免两处菜单定义漂移。
export const SETTINGS_GROUPS = [
  {
    id: 'security',
    key: 'security',
    label: '安全',
    hint: '账号与登录保护',
    icon: Lock,
    capability: 'password.change_own',
    children: SECURITY_SECTIONS
  },
  {
    id: 'third-party',
    key: 'third-party',
    label: '邮件客户端',
    hint: '当前账号协议授权',
    icon: Connection,
    capability: 'user.read',
    children: []
  },
  {
    id: 'system-notification',
    key: 'system-notification',
    label: '系统通知发信',
    hint: '逐账号授权，仅发信',
    icon: Connection,
    capability: 'user.read',
    children: []
  },
  {
    id: 'config',
    key: 'config',
    label: '配置管理',
    hint: '服务与运行配置',
    icon: Setting,
    capability: 'config.read',
    children: [
      { id: 'base', label: '基础配置', section: 'base' },
      { id: 'mail', label: '邮件服务配置', section: 'mail' },
      { id: 'relay', label: 'SMTP 中继配置', section: 'relay' },
      { id: 'ssl', label: 'SSL 配置', section: 'ssl' },
      { id: 'migration', label: '数据库迁移', section: 'migration' },
      { id: 'backups', label: '备份与回滚', section: 'backups' },
      { id: 'restart', label: '服务重启与维护', section: 'restart' }
    ]
  },
  {
    id: 'group',
    key: 'group',
    label: lang.group_settings,
    hint: '邮箱分组管理',
    icon: FolderOpened,
    capability: 'user.read',
    children: []
  },
  {
    id: 'rule',
    key: 'rule',
    label: lang.rule_setting,
    hint: '邮件处理规则',
    icon: Filter,
    capability: 'user.read',
    children: []
  },
  {
    id: 'users',
    key: 'users',
    label: lang.user_management,
    hint: '账号与权限管理',
    icon: User,
    capability: 'user.manage',
    children: []
  },
  {
    id: 'plugins',
    key: 'plugins',
    label: lang.plugin_settings,
    hint: '扩展功能管理',
    icon: Grid,
    capability: 'plugin.read',
    children: []
  },
  {
    id: 'sender-filter',
    key: 'sender-filter',
    label: '发件人黑白名单',
    hint: '发件人信任与拦截',
    icon: Checked,
    capability: 'user.read',
    children: []
  },
  {
    id: 'logs',
    key: 'logs',
    label: '日志',
    hint: '操作、收发信与运行记录',
    icon: Document,
    capability: 'audit.read',
    children: [
      { id: 'operation', label: '操作记录', section: 'operation' },
      { id: 'mail-log', label: '收发信记录', section: 'mail' },
      { id: 'runtime', label: '运行日志', section: 'runtime' }
    ]
  },
  {
    id: 'workspace-widgets',
    key: 'workspace-widgets',
    label: '工作台小组件',
    hint: '主界面看板偏好',
    icon: DataBoard,
    children: []
  }
]

// 首次进入只展开当前分类，其余保持折叠，避免导航栏过长。
export function usePage(emit) {
  const globalStatus = useGlobalStatusStore()
  const expanded = ref({})

  const visible = group => {
    if (globalStatus.userInfos?.securitySetupRequired && group.key !== 'security') return false
    if (!group.capability) return true
    return globalStatus.hasCapability(group.capability) ||
      (group.key === 'plugins' && globalStatus.hasCapability('plugin.read_global'))
  }

  const menuTree = computed(() => {
    const active = globalStatus.settingsActiveTab
    return SETTINGS_GROUPS.filter(visible).map(group => {
      const open = expanded.value[group.id] ?? group.key === active
      return { ...group, expanded: open }
    })
  })

  const isCurrentActive = group => globalStatus.settingsActiveTab === group.key
  const isSubActive = (group, sub) => isCurrentActive(group)
    && globalStatus.settingsActiveSubSection === sub.id

  const toggleGroup = groupId => {
    const group = menuTree.value.find(item => item.id === groupId)
    expanded.value = { ...expanded.value, [groupId]: !group?.expanded }
  }

  const handleGroupClick = group => {
    if (!group.capability || visible(group)) {
      if (group.children?.length) {
        expanded.value = { ...expanded.value, [group.id]: true }
        const target = group.children.find(sub => sub.id === globalStatus.settingsActiveSubSection)
          || group.children[0]
        emit('navigate', { group: group.key, sub: target.id, section: target.section })
        return
      }
      emit('navigate', { group: group.key, sub: '', section: '' })
    }
  }

  const handleSubClick = (group, sub) => {
    expanded.value = { ...expanded.value, [group.id]: true }
    emit('navigate', { group: group.key, sub: sub.id, section: sub.section })
  }

  // 外部（安全引导弹窗）切换分类时同步展开对应分组，导航与内容保持一致。
  watch(() => globalStatus.settingsActiveTab, key => {
    const group = SETTINGS_GROUPS.find(item => item.key === key)
    if (!group || expanded.value[group.id]) return
    expanded.value = { ...expanded.value, [group.id]: true }
  })

  return {
    menuTree,
    toggleGroup,
    isCurrentActive,
    isSubActive,
    handleGroupClick,
    handleSubClick,
    ArrowRight
  }
}
