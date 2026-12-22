<template>
  <div class="workspace-widgets-settings">
    <div class="settings-card">
      <header class="widgets-header">
        <div>
          <h3>工作台小组件</h3>
          <p class="settings-desc">
            选择收件箱页面顶部展示的概览卡片。开关即时生效，偏好只保存在当前浏览器。
          </p>
        </div>
        <el-button :disabled="enabledCount === widgets.length" @click="reset">全部启用</el-button>
      </header>

      <el-alert
        title="偏好保存在当前浏览器"
        description="小组件只展示当前账号的统计结果，不会读取其他账号的数据；关闭卡片不影响统计接口。"
        type="info"
        show-icon
        :closable="false"
        class="widgets-alert"
      />

      <ul class="widget-list">
        <li v-for="item in widgets" :key="item.id" class="widget-item">
          <span class="widget-icon" aria-hidden="true">{{ item.icon }}</span>
          <div class="widget-copy">
            <strong>{{ item.title }}</strong>
            <span>{{ item.desc }}</span>
          </div>
          <div class="widget-actions">
            <el-tag :type="isEnabled(item.id) ? 'success' : 'info'" size="small" effect="light">
              {{ isEnabled(item.id) ? '已在工作台显示' : '已隐藏' }}
            </el-tag>
            <el-switch
              :model-value="isEnabled(item.id)"
              :aria-label="`${item.title}显示开关`"
              @update:model-value="toggle(item.id)"
            />
          </div>
        </li>
      </ul>

      <p class="widgets-summary" aria-live="polite">
        已启用 {{ enabledCount }} / {{ widgets.length }} 个小组件
      </p>
    </div>
  </div>
</template>

<script setup>
import { usePage } from './WorkspaceWidgets.js'

const { widgets, isEnabled, toggle, reset, enabledCount } = usePage()
</script>

<style scoped src="./WorkspaceWidgets.css"></style>
