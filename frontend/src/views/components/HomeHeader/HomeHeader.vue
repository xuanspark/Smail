<template>
<div class="header-container">
    <div class="header-left">
      <div class="mobile-menu-btn" @click="globalStatus.mobileDrawerVisible = true">
        <el-icon><EpMenu /></el-icon>
      </div>
      <div class="mobile-logo">
        <router-link to="/">
          <BrandLogo variant="compact" surface />
          <h1>Smail</h1>
        </router-link>
      </div>
    </div>

    <div class="header-right">
    </div>

  </div>

  <!-- 设置抽屉：主内容视口在左，系统设置分类导航固定在右 -->
  <el-drawer
    v-model="globalStatus.settingsDrawerVisible"
    :size="isMobile ? '100%' : '76%'"
    :title="lang.settings"
    :class="['settings-drawer', isMobile ? 'settings-drawer-mobile' : 'settings-drawer-desktop']"
    :with-header="true"
    direction="rtl"
    :before-close="closeSettings"
  >
    <template #header="{ titleId }">
      <div class="settings-drawer-heading">
        <h2 :id="titleId">{{ lang.settings }}</h2>
        <span class="settings-location" aria-live="polite">
          <span aria-hidden="true">/</span>
          {{ activeSettings?.label || '未选择分类' }}
          <template v-if="activeSubLabel">
            <span aria-hidden="true">/</span>
            {{ activeSubLabel }}
          </template>
        </span>
        <button
          type="button"
          class="settings-fullscreen-btn"
          :aria-label="isFullscreen ? '还原设置窗口' : '全屏显示设置窗口'"
          :title="isFullscreen ? '还原' : '全屏'"
          @click="toggleFullscreen"
        >
          {{ isFullscreen ? '⤡' : '⛶' }}
        </button>
      </div>
    </template>

    <div class="settings-drawer-layout" :class="{ 'is-fullscreen': isFullscreen }">
      <!-- 主设置内容区 -->
      <div class="settings-content-viewport custom-scrollbar">
        <keep-alive>
          <component
            v-if="globalStatus.settingsDrawerVisible && activeSettings?.component"
            :is="activeSettings.component"
            :key="activeSettings.key"
            :ref="instance => setSettingsPage(activeSettings.key, instance)"
          />
        </keep-alive>
      </div>

      <!-- 右侧统一分类导航 -->
      <SettingsNav @navigate="handleSettingsNavigate" />
    </div>
  </el-drawer>
</template>

<script setup>
import {
  usePage,
  EpMenu,
  BrandLogo,
} from './HomeHeader.js'
import SettingsNav from '../SettingsNav/SettingsNav.vue'

const {
  globalStatus,
  isMobile,
  isFullscreen,
  lang,
  activeSettings,
  activeSubLabel,
  closeSettings,
  setSettingsPage,
  handleSettingsNavigate,
  toggleFullscreen
} = usePage()
</script>

<style scoped src="./HomeHeader.css"></style>
