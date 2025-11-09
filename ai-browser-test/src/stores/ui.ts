import { ref, computed, readonly } from 'vue';
import { defineStore } from 'pinia';

export interface UIState {
  // 侧边栏状态
  sidebarCollapsed: boolean;
  
  // 主题
  theme: 'light' | 'dark';
  
  // 模态框
  activeModal: string | null;
  modalData: Record<string, any>;
  
  // 通知
  notifications: Notification[];
  
  // 加载状态
  globalLoading: boolean;
  loadingMessage: string;
  
  // 分页
  currentPage: number;
  pageSize: number;
  
  // 筛选和搜索
  searchQuery: string;
  filters: Record<string, any>;
  
  // 错误状态
  hasError: boolean;
  errorMessage: string;
  errorDetails: any;
  
  // 布局
  contentHeight: number;
  viewport: {
    width: number;
    height: number;
  };
}

export interface Notification {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message: string;
  duration?: number;
  timestamp: Date;
  actions?: NotificationAction[];
}

export interface NotificationAction {
  label: string;
  action: () => void;
  style?: 'primary' | 'secondary';
}

export const useUIStore = defineStore('ui', () => {
  // 状态
  const sidebarCollapsed = ref(false);
  const theme = ref<'light' | 'dark'>('light');
  const activeModal = ref<string | null>(null);
  const modalData = ref<Record<string, any>>({});
  const notifications = ref<Notification[]>([]);
  const globalLoading = ref(false);
  const loadingMessage = ref('加载中...');
  const currentPage = ref(1);
  const pageSize = ref(10);
  const searchQuery = ref('');
  const filters = ref<Record<string, any>>({});
  const hasError = ref(false);
  const errorMessage = ref('');
  const errorDetails = ref<any>(null);
  const contentHeight = ref(0);
  
  const viewport = ref({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  // 计算属性
  const isMobile = computed(() => viewport.value.width < 768);
  const isTablet = computed(() => viewport.value.width >= 768 && viewport.value.width < 1024);
  const isDesktop = computed(() => viewport.value.width >= 1024);
  
  const hasNotifications = computed(() => notifications.value.length > 0);
  const unreadNotifications = computed(() => 
    notifications.value.filter(n => n.type !== 'read')
  );
  
  const hasFilters = computed(() => Object.keys(filters.value).length > 0);
  const totalPages = computed(() => Math.ceil(notifications.value.length / pageSize.value));
  
  // 主题相关
  const isDarkTheme = computed(() => theme.value === 'dark');
  const themeClass = computed(() => isDarkTheme.value ? 'dark' : 'light');

  // 动作
  const toggleSidebar = () => {
    sidebarCollapsed.value = !sidebarCollapsed.value;
  };
  
  const setSidebarCollapsed = (collapsed: boolean) => {
    sidebarCollapsed.value = collapsed;
  };
  
  const setTheme = (newTheme: 'light' | 'dark') => {
    theme.value = newTheme;
    // 保存到本地存储
    localStorage.setItem('ui-theme', newTheme);
  };
  
  const toggleTheme = () => {
    setTheme(isDarkTheme.value ? 'light' : 'dark');
  };

  // 模态框操作
  const openModal = (modalId: string, data?: Record<string, any>) => {
    activeModal.value = modalId;
    modalData.value = data || {};
  };
  
  const closeModal = () => {
    activeModal.value = null;
    modalData.value = {};
  };
  
  const updateModalData = (data: Record<string, any>) => {
    modalData.value = { ...modalData.value, ...data };
  };

  // 通知操作
  const addNotification = (notification: Omit<Notification, 'id' | 'timestamp'>) => {
    const newNotification: Notification = {
      ...notification,
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
    };
    
    notifications.value.unshift(newNotification);
    
    // 自动移除通知
    if (notification.duration !== 0) {
      setTimeout(() => {
        removeNotification(newNotification.id);
      }, notification.duration || 5000);
    }
    
    return newNotification.id;
  };
  
  const removeNotification = (id: string) => {
    const index = notifications.value.findIndex(n => n.id === id);
    if (index >= 0) {
      notifications.value.splice(index, 1);
    }
  };
  
  const clearNotifications = () => {
    notifications.value = [];
  };
  
  const showSuccess = (title: string, message: string, duration?: number) => {
    return addNotification({ type: 'success', title, message, duration });
  };
  
  const showWarning = (title: string, message: string, duration?: number) => {
    return addNotification({ type: 'warning', title, message, duration });
  };
  
  const showError = (title: string, message: string, duration?: number) => {
    return addNotification({ type: 'error', title, message, duration });
  };
  
  const showInfo = (title: string, message: string, duration?: number) => {
    return addNotification({ type: 'info', title, message, duration });
  };

  // 加载状态
  const setGlobalLoading = (loading: boolean, message?: string) => {
    globalLoading.value = loading;
    if (message !== undefined) {
      loadingMessage.value = message;
    }
  };
  
  const setLoadingMessage = (message: string) => {
    loadingMessage.value = message;
  };

  // 分页
  const setCurrentPage = (page: number) => {
    if (page > 0 && page <= totalPages.value) {
      currentPage.value = page;
    }
  };
  
  const setPageSize = (size: number) => {
    pageSize.value = size;
    currentPage.value = 1; // 重置到第一页
  };
  
  const nextPage = () => {
    if (currentPage.value < totalPages.value) {
      currentPage.value++;
    }
  };
  
  const prevPage = () => {
    if (currentPage.value > 1) {
      currentPage.value--;
    }
  };

  // 搜索和筛选
  const setSearchQuery = (query: string) => {
    searchQuery.value = query;
    currentPage.value = 1; // 重置到第一页
  };
  
  const setFilter = (key: string, value: any) => {
    filters.value = { ...filters.value, [key]: value };
    currentPage.value = 1; // 重置到第一页
  };
  
  const removeFilter = (key: string) => {
    const { [key]: removed, ...rest } = filters.value;
    filters.value = rest;
    currentPage.value = 1; // 重置到第一页
  };
  
  const clearFilters = () => {
    filters.value = {};
    searchQuery.value = '';
    currentPage.value = 1; // 重置到第一页
  };

  // 错误处理
  const setError = (message: string, details?: any) => {
    hasError.value = true;
    errorMessage.value = message;
    errorDetails.value = details;
  };
  
  const clearError = () => {
    hasError.value = false;
    errorMessage.value = '';
    errorDetails.value = null;
  };

  // 布局
  const updateViewport = (width: number, height: number) => {
    viewport.value = { width, height };
  };
  
  const setContentHeight = (height: number) => {
    contentHeight.value = height;
  };

  // 初始化
  const initialize = () => {
    // 恢复主题设置
    const savedTheme = localStorage.getItem('ui-theme') as 'light' | 'dark';
    if (savedTheme) {
      theme.value = savedTheme;
    }
    
    // 恢复侧边栏状态
    const savedSidebar = localStorage.getItem('ui-sidebar-collapsed');
    if (savedSidebar) {
      sidebarCollapsed.value = savedSidebar === 'true';
    }
    
    // 监听窗口大小变化
    const handleResize = () => {
      updateViewport(window.innerWidth, window.innerHeight);
    };
    
    window.addEventListener('resize', handleResize);
    
    // 初始设置视口大小
    handleResize();
  };

  return {
    // 状态
    sidebarCollapsed: readonly(sidebarCollapsed),
    theme: readonly(theme),
    activeModal: readonly(activeModal),
    modalData: readonly(modalData),
    notifications: readonly(notifications),
    globalLoading: readonly(globalLoading),
    loadingMessage: readonly(loadingMessage),
    currentPage: readonly(currentPage),
    pageSize: readonly(pageSize),
    searchQuery: readonly(searchQuery),
    filters: readonly(filters),
    hasError: readonly(hasError),
    errorMessage: readonly(errorMessage),
    errorDetails: readonly(errorDetails),
    contentHeight: readonly(contentHeight),
    viewport: readonly(viewport),
    
    // 计算属性
    isMobile,
    isTablet,
    isDesktop,
    hasNotifications,
    unreadNotifications,
    hasFilters,
    totalPages,
    isDarkTheme,
    themeClass,
    
    // 动作
    toggleSidebar,
    setSidebarCollapsed,
    setTheme,
    toggleTheme,
    
    // 模态框
    openModal,
    closeModal,
    updateModalData,
    
    // 通知
    addNotification,
    removeNotification,
    clearNotifications,
    showSuccess,
    showWarning,
    showError,
    showInfo,
    
    // 加载
    setGlobalLoading,
    setLoadingMessage,
    
    // 分页
    setCurrentPage,
    setPageSize,
    nextPage,
    prevPage,
    
    // 搜索和筛选
    setSearchQuery,
    setFilter,
    removeFilter,
    clearFilters,
    
    // 错误
    setError,
    clearError,
    
    // 布局
    updateViewport,
    setContentHeight,
    
    // 初始化
    initialize,
  };
}, {
  persist: {
    paths: ['theme', 'sidebarCollapsed', 'pageSize'],
    key: 'ai-browser-test-ui',
  },
});