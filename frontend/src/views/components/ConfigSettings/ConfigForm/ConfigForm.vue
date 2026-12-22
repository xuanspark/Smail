<template>
  <div class="config-form" :data-form-section="section">
    <p v-if="!groups.length" class="form-empty">当前插件配置不存在，请刷新配置或检查初始化状态。</p>
    <section
      v-for="group in groups"
      :key="group.id"
      class="form-group"
      :data-group="group.id"
      :aria-label="group.title"
    >
      <div v-if="!(section === 'mail' && group.id === 'relay')" class="form-group-heading">
        <h4>{{ group.title }}</h4>
        <span v-if="group.fields.some(field => errors[fieldKey(field)])" class="section-error">待修正</span>
      </div>
      <RelayConfig
        v-if="section === 'mail' && group.id === 'relay'"
        :config="config"
        :fields="group.fields"
        :errors="errors"
        :disabled="disabled"
        @change="(path, value) => emit('change', path, value)"
      />
      <div v-else class="form-grid" :class="{ 'site-grid': section === 'base' && group.id === 'site' }">
        <ConfigField
          v-for="field in group.fields"
          :key="fieldKey(field)"
          :field="field"
          :value="getValue(config, field.path)"
          :error="errors[fieldKey(field)]"
          :disabled="disabled"
          @change="(path, value) => emit('change', path, value)"
        />
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { fieldKey, getFieldGroups, getValue } from './ConfigForm.js'
import ConfigField from '../ConfigField/ConfigField.vue'
import RelayConfig from '../RelayConfig/RelayConfig.vue'

const props = defineProps({
  section: { type: String, required: true },
  config: { type: Object, required: true },
  errors: { type: Object, default: () => ({}) },
  disabled: Boolean,
  // groupIds 非空时只渲染指定分组，用于「STMP 中继配置」这类单分组独立页面。
  groupIds: { type: Array, default: null }
})
const emit = defineEmits(['change'])
const groups = computed(() => {
  const all = getFieldGroups(props.section, props.config)
  if (!props.groupIds?.length) return all
  return all.filter(group => props.groupIds.includes(group.id))
})

</script>

<style scoped src="./ConfigForm.css"></style>
