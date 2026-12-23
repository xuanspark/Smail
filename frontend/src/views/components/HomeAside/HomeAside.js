import { useRouter } from "vue-router";

import { ref, watch, computed } from "vue";
import { storeToRefs } from "pinia";

import useGroupStore from "../../../stores/group";

import lang from "../../../i18n/i18n";

import { http } from "@/utils/axios";

import {
  CollectionTag,
  Delete,
  EditPen,
  FolderOpened,
  Message,
  Promotion,
  Setting,
  Star,
  SwitchButton,
  Warning
} from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";

import { useGlobalStatusStore } from "../../../stores/useGlobalStatusStore";

import BrandLogo from '../BrandLogo/BrandLogo.vue';
import { roleMeta } from '@/utils/userRoles.mjs';

export function usePage() {
  const groupStore = useGroupStore();
  
  const globalStatus = useGlobalStatusStore();
  
  const isLogin = computed(() => globalStatus.isLogin);

  const currentAccount = computed(() => globalStatus.userInfos.account || '账号未加载');

  const currentRole = computed(() => roleMeta(globalStatus.role));

  const loggingOut = ref(false);
  const logout = async () => {
    if (loggingOut.value) return;
    loggingOut.value = true;
    try {
      const result = await http.post('/api/v1/logout', {});
      if (result.errorNo !== 0) {
        throw new Error(result.errorMsg || '注销失败，请重试');
      }
      location.reload();
    } catch (error) {
      ElMessage.error(error.message || '注销失败，请重试');
      loggingOut.value = false;
    }
  };
  
  const router = useRouter();
  
  const data = ref([]);

  const mailGroups = computed(() => data.value.slice(0, 5));
  const smartGroups = computed(() => data.value.slice(5));

  const folderIcon = item => {
    const label = String(item?.label || '');
    if (label.includes('收件')) return Message;
    if (label.includes('发件') || label.includes('已发送')) return Promotion;
    if (label.includes('草稿')) return EditPen;
    if (label.includes('垃圾')) return Warning;
    if (label.includes('删除')) return Delete;
    if (label.includes('星标') || label.includes('重要')) return Star;
    if (item?.children?.length) return FolderOpened;
    return CollectionTag;
  };
  
  const { keyword: searchQuery } = storeToRefs(groupStore);
  const submitSearch = () => {
    groupStore.keyword = searchQuery.value.trim();
    router.push({ name: "list" });
  };
  
  const activeGroup = ref(groupStore.tag);
  
  watch(() => groupStore.tag, (newVal) => {
    activeGroup.value = newVal;
  });
  
  const loadGroups = () => http.get("/api/v1/group").then((res) => {
    if (res.data) {
      // Attempting to flatten the tree for a simpler premium menu or keep it, el-tree is less beautiful.
      // For now we assume res.data is an array of items. If it's a tree, we flatten it.
      let list = [];
      const traverse = (items) => {
        items.forEach(node => {
          list.push(node);
          if(node.children) traverse(node.children);
        });
      }
      traverse(res.data);
      data.value = list;

    }
  }).catch(error => ElMessage.error(error.message));
  watch(() => groupStore.revision, loadGroups);
  loadGroups();
  
  const handleMenuSelect = function (index) {
    const selected = data.value.find(d => d.tag === index);
    if (selected) {
      groupStore.name = selected.label;
      groupStore.tag = selected.tag;
      router.push({ name: "list" });
    }
  };
  
  const openSettings = function () {
    if (Object.keys(globalStatus.userInfos).length === 0) {
      globalStatus.init(() => {
        globalStatus.settingsDrawerVisible = true;
      });
    } else {
      globalStatus.settingsDrawerVisible = true;
    }
  };

  return {
    useRouter,
    ref,
    watch,
    computed,
    useGroupStore,
    lang,
    http,
    Setting,
    useGlobalStatusStore,
    BrandLogo,
    groupStore,
    globalStatus,
    isLogin,
    currentAccount,
    currentRole,
    loggingOut,
    logout,
    router,
    data,
    mailGroups,
    smartGroups,
    folderIcon,
    searchQuery,
    submitSearch,
    activeGroup,
    handleMenuSelect,
    openSettings
  }
}

export {
  BrandLogo,
  Setting,
  SwitchButton
}
