<template>
  <nav class="settings-drawer-nav" aria-label="系统设置分类">
    <div class="settings-nav-header">
      <span class="settings-nav-title">系统设置分类</span>
    </div>
    <div class="settings-nav-tree custom-scrollbar">
      <template v-for="group in menuTree" :key="group.id">
        <!-- 无子项的单一分类 -->
        <div
          v-if="!group.children || group.children.length === 0"
          class="nav-single-item"
          :class="{ 'is-active': isCurrentActive(group) }"
          role="button"
          tabindex="0"
          :aria-current="isCurrentActive(group) ? 'page' : undefined"
          @click="handleGroupClick(group)"
          @keyup.enter="handleGroupClick(group)"
        >
          <el-icon class="nav-item-icon"><component :is="group.icon" /></el-icon>
          <span class="nav-item-label">{{ group.label }}</span>
        </div>

        <!-- 可折叠分类组 -->
        <div v-else class="nav-group-box">
          <div
            class="nav-group-header"
            :class="{ 'is-expanded': group.expanded }"
            role="button"
            tabindex="0"
            :aria-expanded="group.expanded"
            @click="handleGroupClick(group)"
            @keyup.enter="handleGroupClick(group)"
          >
            <div class="header-left">
              <el-icon class="group-arrow" :class="{ 'arrow-down': group.expanded }">
                <ArrowRight />
              </el-icon>
              <el-icon class="group-icon"><component :is="group.icon" /></el-icon>
              <span class="group-title">{{ group.label }}</span>
            </div>
          </div>

          <div v-show="group.expanded" class="nav-sub-list">
            <div
              v-for="sub in group.children"
              :key="sub.id"
              class="nav-sub-item"
              :class="{ 'is-active': isSubActive(group, sub) }"
              role="button"
              tabindex="0"
              :aria-current="isSubActive(group, sub) ? 'page' : undefined"
              @click="handleSubClick(group, sub)"
              @keyup.enter="handleSubClick(group, sub)"
            >
              <span class="sub-dot" aria-hidden="true"></span>
              <span class="sub-label">{{ sub.label }}</span>
            </div>
          </div>
        </div>
      </template>
    </div>
  </nav>
</template>

<script setup>
import { usePage } from './SettingsNav.js'

const emit = defineEmits(['navigate'])

const {
  menuTree,
  toggleGroup,
  isCurrentActive,
  isSubActive,
  handleGroupClick,
  handleSubClick,
  ArrowRight
} = usePage(emit)
</script>

<style scoped src="./SettingsNav.css"></style>
