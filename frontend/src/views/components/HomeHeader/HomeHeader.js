import {EpMenu} from "vue-icons-plus/ep";

import {computed, nextTick, ref, onMounted, onUnmounted, defineAsyncComponent} from 'vue'
import SettingsPageStatus from '../SettingsPageStatus/SettingsPageStatus.vue'

import lang from '../../../i18n/i18n';

import {useGlobalStatusStore} from "@/stores/useGlobalStatusStore";

import BrandLogo from '../BrandLogo/BrandLogo.vue';

import { SETTINGS_GROUPS } from '../SettingsNav/SettingsNav.js'

// 分类首次打开时才下载页面，失败时保留可读提示，不能显示空白面板。
const lazySettings = loader => defineAsyncComponent({
  loader,
  loadingComponent: SettingsPageStatus,
  errorComponent: SettingsPageStatus,
  delay: 150,
  timeout: 30000
})
const SecuritySettings = lazySettings(() => import('../SecuritySettings/SecuritySettings.vue'))
const ThirdPartyAuthorization = lazySettings(() => import('../ThirdPartyAuthorization/ThirdPartyAuthorization.vue'))
const SystemNotification = lazySettings(() => import('../SystemNotification/SystemNotification.vue'))
const ConfigSettings = lazySettings(() => import('../ConfigSettings/ConfigSettings.vue'))
const GroupSettings = lazySettings(() => import('../GroupSettings/GroupSettings.vue'))
const RuleSettings = lazySettings(() => import('../RuleSettings/RuleSettings.vue'))
const UserManagement = lazySettings(() => import('../UserManagement/UserManagement.vue'))
const PluginSettings = lazySettings(() => import('../PluginSettings/PluginSettings.vue'))
const SenderFilterManagement = lazySettings(() => import('../SenderFilterManagement/SenderFilterManagement.vue'))
const LogSettings = lazySettings(() => import('../LogSettings/LogSettings.vue'))
const WorkspaceWidgets = lazySettings(() => import('../WorkspaceWidgets/WorkspaceWidgets.vue'))

// 一级分类到页面组件的映射；未列出的分类不渲染内容。
const PAGE_COMPONENTS = {
  security: SecuritySettings,
  'third-party': ThirdPartyAuthorization,
  'system-notification': SystemNotification,
  config: ConfigSettings,
  group: GroupSettings,
  rule: RuleSettings,
  users: UserManagement,
  plugins: PluginSettings,
  'sender-filter': SenderFilterManagement,
  logs: LogSettings,
  'workspace-widgets': WorkspaceWidgets
}

export function usePage() {
  const globalStatus = useGlobalStatusStore();

  const userInfos = globalStatus.userInfos;

  const isMobile = ref(window.innerWidth <= 768);
  const isFullscreen = ref(false);

  const handleResize = () => {
    isMobile.value = window.innerWidth <= 768;
    if (!isMobile.value) return;
    isFullscreen.value = false;
  };

  const toggleFullscreen = () => {
    if (isMobile.value) return;
    isFullscreen.value = !isFullscreen.value;
  };

  onMounted(() => {
    window.addEventListener('resize', handleResize);
  });

  onUnmounted(() => {
    window.removeEventListener('resize', handleResize);
  });

  const visibleGroup = group => {
    if (globalStatus.userInfos?.securitySetupRequired && group.key !== 'security') return false
    if (!group.capability) return true
    return globalStatus.hasCapability(group.capability) ||
      (group.key === 'plugins' && globalStatus.hasCapability('plugin.read_global'))
  }

  const settingsMenu = computed(() => SETTINGS_GROUPS
    .filter(visibleGroup)
    .filter(group => Boolean(PAGE_COMPONENTS[group.key]))
    .map(group => ({
      key: group.key,
      label: group.label,
      hint: group.hint,
      children: group.children || [],
      component: PAGE_COMPONENTS[group.key]
    })))

  const activeSettings = computed(() => settingsMenu.value
    .find(item => item.key === globalStatus.settingsActiveTab))

  // 面包屑第二段显示当前二级分类名称，单一分类不显示。
  const activeSubLabel = computed(() => {
    const group = activeSettings.value
    if (!group?.children?.length) return ''
    return group.children.find(sub => sub.id === globalStatus.settingsActiveSubSection)?.label || ''
  })

  const settingsPages = new Map()
  const setSettingsPage = (key, instance) => {
    if (instance) settingsPages.set(key, instance)
    else settingsPages.delete(key)
  }
  let checkingLeave = false
  const beforeSettingsLeave = async () => {
    if (checkingLeave) return false
    checkingLeave = true
    try {
      return await (settingsPages.get(globalStatus.settingsActiveTab)?.beforeLeave?.() ?? true)
    } finally {
      checkingLeave = false
    }
  }
  const closeSettings = async done => {
    if (await beforeSettingsLeave()) done()
  }

  const handleSettingsNavigate = async ({ group, sub, section }) => {
    if (group === globalStatus.settingsActiveTab && !sub) return
    if (!await beforeSettingsLeave()) return
    globalStatus.settingsActiveTab = group
    globalStatus.settingsActiveSubSection = sub || ''
    // 安全模块的选中项由 securityActiveSection 驱动，需要单独同步。
    if (group === 'security' && section) {
      globalStatus.securityActiveSection = section
    }
    await nextTick()
    const pageInstance = settingsPages.get(group)
    const target = section || sub
    if (pageInstance && target) {
      if (typeof pageInstance.selectSection === 'function') {
        pageInstance.selectSection(target)
      } else if (typeof pageInstance.handleSubNavigate === 'function') {
        pageInstance.handleSubNavigate(target)
      }
    }
  }

  return {
    EpMenu,
    ref,
    onMounted,
    onUnmounted,
    SecuritySettings,
    ThirdPartyAuthorization,
    ConfigSettings,
    lang,
    GroupSettings,
    RuleSettings,
    UserManagement,
    PluginSettings,
    useGlobalStatusStore,
    BrandLogo,
    globalStatus,
    userInfos,
    isMobile,
    isFullscreen,
    handleResize,
    toggleFullscreen,
    settingsMenu,
    activeSettings,
    activeSubLabel,
    setSettingsPage,
    beforeSettingsLeave,
    closeSettings,
    handleSettingsNavigate
  }
}

export {
  EpMenu,
  BrandLogo,
  SecuritySettings,
  ThirdPartyAuthorization,
  ConfigSettings,
  GroupSettings,
  RuleSettings,
  UserManagement,
  PluginSettings,
  SenderFilterManagement
}
