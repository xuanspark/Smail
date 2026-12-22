<template>
  <section v-if="visibleCount > 0" class="workspace-board" aria-label="工作台概览">
    <header class="board-header">
      <span class="board-title">工作台概览</span>
      <el-button
        link
        type="primary"
        size="small"
        :loading="loading"
        @click="load"
      >刷新</el-button>
    </header>

    <el-alert
      v-if="error"
      :title="error"
      type="error"
      :closable="false"
      show-icon
      class="board-alert"
    />

    <div class="board-grid" :aria-busy="loading">
      <article v-if="visible.storage" class="board-card">
        <div class="card-head">
          <span class="card-label">💾 存储空间</span>
          <el-tag size="small" effect="light" type="success">{{ storage.mailCount }} 封邮件</el-tag>
        </div>
        <strong class="card-value">{{ formatBytes(storage.usedBytes) }}</strong>
        <div class="card-meter" role="presentation">
          <span :style="{ width: `${storagePercent}%` }" />
        </div>
        <span class="card-note">按已收邮件体积统计，包含附件</span>
      </article>

      <article v-if="visible.traffic" class="board-card">
        <div class="card-head">
          <span class="card-label">⚡ 邮件吞吐</span>
          <el-tag size="small" effect="light" type="primary">近 24 小时</el-tag>
        </div>
        <strong class="card-value">{{ traffic.received + traffic.sent }} 封</strong>
        <span class="card-note">收信 {{ traffic.received }} 封 · 发信 {{ traffic.sent }} 封</span>
      </article>

      <article v-if="visible.security" class="board-card">
        <div class="card-head">
          <span class="card-label">🛡️ 安全拦截</span>
          <el-tag
            size="small"
            effect="light"
            :type="security.authFailed > 0 ? 'warning' : 'success'"
          >{{ security.authFailed > 0 ? '存在异常' : '运行正常' }}</el-tag>
        </div>
        <strong class="card-value">{{ security.authFailed }} 封</strong>
        <span class="card-note">近 24 小时认证未通过的收信；当前黑名单 {{ security.blacklisted }} 条</span>
      </article>
    </div>
  </section>
</template>

<script setup>
import { usePage } from './WorkspaceBoard.js'

const {
  loading, error, storage, traffic, security,
  storagePercent, visible, visibleCount, load, formatBytes
} = usePage()
</script>

<style scoped src="./WorkspaceBoard.css"></style>
