import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { compileFunction } from 'node:vm'
import { computed, reactive, ref, watch } from './vue.mjs'

const require = createRequire(new URL('../../frontend/package.json', import.meta.url))
const { parse, compileScript, compileStyle } = require('@vue/compiler-sfc')
const root = new URL('../../frontend/src/views/components/', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')
const useSubmenu = compileFunction(
  read('SettingsSubmenu/SettingsSubmenu.js').replaceAll('export ', '') + '\nreturn useSubmenu'
)()

// 一级分类定义在 SettingsNav 中，测试复用同一份源码避免两处菜单漂移。
function loadSettingsGroups() {
  const source = read('SettingsNav/SettingsNav.js')
    .replace(/^import .*$/gm, '')
    .replaceAll('export ', '')
  const icon = () => 'icon'
  const create = compileFunction(`${source}\nreturn { SETTINGS_GROUPS }`,
    ['computed', 'ref', 'watch', 'lang', 'useGlobalStatusStore',
      'ArrowRight', 'Checked', 'Connection', 'DataBoard', 'Document', 'Filter',
      'FolderOpened', 'Grid', 'Lock', 'Setting', 'User'])
  return create(computed, ref, watch,
    { group_settings: '分组', rule_setting: '规则', user_management: '用户管理', plugin_settings: '插件配置' },
    () => ({}), ...Array.from({ length: 11 }, icon)).SETTINGS_GROUPS
}

const SETTINGS_GROUPS = loadSettingsGroups()

test('二级菜单只发送可见且尚未选中的选项，不提前修改父组件状态', () => {
  const props = reactive({
    modelValue: 'question',
    items: [{ value: 'question' }, { value: 'external-email' }]
  })
  const events = []
  const { select } = useSubmenu(props, (...event) => events.push(event))
  select('password')
  select('question')
  select('external-email')
  assert.deepEqual(events, [['select', 'external-email']])
  assert.equal(props.modelValue, 'question')
  props.modelValue = 'external-email'
  select('external-email')
  props.items = [{ value: 'external-email' }]
  select('question')
  assert.equal(events.length, 1)
})

test('一级菜单保留能力过滤和当前分类标题联动', () => {
  const source = read('HomeHeader/HomeHeader.js')
  const createPage = compileFunction(
    source.replace(/^﻿?import .*$/gm, '').replace('export function usePage', 'function usePage')
      .replace(/export \{[\s\S]*?\}\s*$/, '') + '\nreturn usePage()',
    ['computed', 'nextTick', 'ref', 'onMounted', 'onUnmounted', 'window',
      'useGlobalStatusStore', 'lang', 'defineAsyncComponent', 'SETTINGS_GROUPS',
      'EpMenu', 'BrandLogo', 'SettingsPageStatus']
  )
  const capabilities = reactive(new Set(['password.change_own', 'user.read']))
  const store = reactive({
    settingsActiveTab: 'security',
    settingsActiveSubSection: 'profile',
    userInfos: {},
    hasCapability: value => capabilities.has(value)
  })
  const page = createPage(computed, async () => {}, ref, () => {}, () => {}, { innerWidth: 1440 },
    () => store, { security: '安全', plugin_settings: '插件配置' }, () => ({}), SETTINGS_GROUPS,
    { name: 'EpMenu' }, { name: 'BrandLogo' }, { name: 'SettingsPageStatus' })

  assert.deepEqual(page.settingsMenu.value.map(item => item.key),
    ['security', 'third-party', 'system-notification', 'group', 'rule', 'sender-filter', 'workspace-widgets'])
  assert.equal(page.settingsMenu.value.find(item => item.key === 'third-party').label, '邮件客户端')
  assert.equal(page.activeSettings.value.label, '安全')
  assert.equal(page.activeSubLabel.value, '个人资料')

  capabilities.add('config.read')
  capabilities.add('plugin.read_global')
  store.settingsActiveTab = 'config'
  store.settingsActiveSubSection = 'relay'
  assert.equal(page.activeSettings.value.label, '配置管理')
  assert.equal(page.activeSubLabel.value, 'STMP 中继配置')
  assert.equal(page.settingsMenu.value.length, 9)
  assert.equal(page.settingsMenu.value.find(item => item.key === 'plugins').label, '插件配置')
  assert.ok(page.settingsMenu.value.every(item => item.label && item.component))

  capabilities.delete('config.read')
  capabilities.delete('plugin.read_global')
  assert.equal(page.activeSettings.value, undefined)
  assert.equal(page.settingsMenu.value.some(item => item.key === 'plugins'), false)

  capabilities.add('plugin.read')
  assert.equal(page.settingsMenu.value.some(item => item.key === 'plugins'), true)
  capabilities.add('audit.read')
  for (const role of ['user', 'admin']) {
    store.userInfos = { role }
    assert.equal(page.settingsMenu.value.some(item => item.key === 'logs'), true)
  }
  store.userInfos = { role: 'super_admin' }
  assert.equal(page.settingsMenu.value.at(-1).key, 'workspace-widgets')
})

test('安全配置保留密保问题与安全密钥入口', () => {
  const security = SETTINGS_GROUPS.find(group => group.key === 'security')
  assert.deepEqual(security.children.map(item => item.id), [
    'profile', 'security-policy', 'password', 'recovery', 'question', 'external-email', 'totp', 'webauthn'
  ])
})

test('设置导航在安全引导期间只显示安全分类', () => {
  const source = read('SettingsNav/SettingsNav.js').replace(/^import .*$/gm, '')
  const createPage = compileFunction(
    `${source.replace('export function usePage', 'function usePage').replaceAll('export ', '')}\nreturn usePage(() => {})`,
    ['computed', 'ref', 'watch', 'lang', 'useGlobalStatusStore',
      'ArrowRight', 'Checked', 'Connection', 'DataBoard', 'Document', 'Filter',
      'FolderOpened', 'Grid', 'Lock', 'Setting', 'User']
  )
  const store = reactive({
    settingsActiveTab: 'security',
    settingsActiveSubSection: 'recovery',
    userInfos: { securitySetupRequired: true },
    hasCapability: () => true
  })
  const icon = () => ({})
  const page = createPage(computed, ref, watch,
    { group_settings: '分组', rule_setting: '规则', user_management: '用户管理', plugin_settings: '插件配置' },
    () => store, ...Array.from({ length: 11 }, icon))
  assert.deepEqual(page.menuTree.value.map(group => group.key), ['security'])
  assert.equal(page.menuTree.value[0].expanded, true)
  assert.equal(page.isSubActive(page.menuTree.value[0], { id: 'recovery' }), true)
})

test('三级菜单只发送当前分组的可见子项，选中状态仍由父页面确认', () => {
  const props = reactive({ modelValue: 'spam_block', items: [{ value: 'plugins', children: [{ value: 'spam_block' }, { value: 'telegram_push' }] }] })
  const events = []
  const { select } = useSubmenu(props, (...event) => events.push(event))
  select('unknown')
  select('spam_block')
  select('telegram_push')
  assert.deepEqual(events, [['select', 'telegram_push']])
  assert.equal(props.modelValue, 'spam_block')
  props.items = []
  select('telegram_push')
  assert.equal(events.length, 1)
  assert.match(read('SettingsSubmenu/SettingsSubmenu.vue'), /settings-tertiary-list/)
  assert.match(read('SettingsSubmenu/SettingsSubmenu.css'), /\.settings-tertiary-item:focus-visible/)
})

test('菜单模板可编译并保留按钮、当前项语义及原有选区处理器', () => {
  for (const name of ['HomeHeader', 'SettingsNav', 'SettingsSubmenu', 'SecuritySettings', 'ConfigSettings', 'PluginSettings']) {
    const source = read(`${name}/${name}.vue`)
    const { descriptor, errors } = parse(source)
    assert.deepEqual(errors, [])
    assert.doesNotThrow(() => compileScript(descriptor, { id: 'settings-test', inlineTemplate: true }))
  }
  const submenu = read('SettingsSubmenu/SettingsSubmenu.vue')
  assert.match(submenu, /<button[\s\S]*type="button"/)
  assert.match(submenu, /:aria-current="modelValue === item.value \? 'page' : undefined"/)
  for (const name of ['ConfigSettings', 'PluginSettings']) {
    assert.match(read(`${name}/${name}.vue`), /<SettingsSubmenu[\s\S]*@select="selectSection"/)
  }
  const nav = read('SettingsNav/SettingsNav.vue')
  assert.match(nav, /@navigate/)
  assert.match(nav, /aria-expanded/)
  assert.match(nav, /aria-label="系统设置分类"/)
  assert.match(read('HomeHeader/HomeHeader.vue'), /<SettingsNav @navigate="handleSettingsNavigate" \/>/)
})

test('抽屉采用左内容区右分类导航的双栏结构', () => {
  const { code, errors } = compileStyle({
    source: read('HomeHeader/HomeHeader.css'), id: 'data-v-settings-test', scoped: true
  })
  assert.deepEqual(errors, [])
  assert.match(code, /\.settings-drawer-layout/)
  assert.match(code, /\.settings-content-viewport/)
  assert.match(code, /container: settings-content \/ inline-size/)
  // 抽屉通过 Teleport 挂载，命中规则必须是 :global 形式。
  assert.match(code, /\.settings-drawer > \.el-drawer__body\s*\{/)
  const header = read('HomeHeader/HomeHeader.vue')
  assert.match(header, /<div class="settings-content-viewport custom-scrollbar">/)
  assert.match(header, /<SettingsNav @navigate="handleSettingsNavigate" \/>/)
  assert.match(header, /settings-drawer-layout/)
})

test('两级导航分别提供选中、非选中悬停和键盘焦点样式', () => {
  for (const path of [
    'HomeHeader/HomeHeader.css',
    'SettingsNav/SettingsNav.css'
  ]) {
    const source = read(path)
    assert.match(source, /:hover/)
    assert.match(source, /:focus-visible/)
    assert.match(source, /(?:\.is-active|\.active)/)
  }
  for (const name of ['SecuritySettings', 'ConfigSettings', 'SettingsSubmenu']) {
    assert.match(read(`${name}/${name}.css`), /@container settings-content \(max-width: 560px\)/)
  }
})

test('窄屏时抽屉改为上下布局，导航不挤压内容', () => {
  const header = read('HomeHeader/HomeHeader.vue')
  const css = read('HomeHeader/HomeHeader.css')
  assert.match(header, /:size="isMobile \? '100%' : '76%'"/)
  assert.match(css, /\.settings-drawer\.el-drawer[\s\S]*right: 0[\s\S]*inset-block: 0[\s\S]*border-radius: 0;/)
  assert.match(css, /@media \(max-width: 768px\)[\s\S]*\.settings-drawer-layout[\s\S]*flex-direction: column-reverse/)
  assert.match(read('SettingsNav/SettingsNav.css'), /@media \(max-width: 768px\)[\s\S]*max-height: 42vh/)
})
