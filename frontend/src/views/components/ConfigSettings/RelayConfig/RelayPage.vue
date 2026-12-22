<template>
  <ConfigEditor />
</template>

<script setup>
import { provide } from 'vue'
import { usePage } from '../ConfigSettings.js'
import ConfigEditor from '../ConfigEditor/ConfigEditor.vue'

// STMP 中继独立页复用 mail 分区的数据与保存流程，只渲染中继分组。
const page = usePage('relay')
provide('smail-config-page', page)
defineExpose({ beforeLeave: page.beforeLeave })
</script>
