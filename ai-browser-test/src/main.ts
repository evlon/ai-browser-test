import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createPersistedState } from 'pinia-plugin-persistedstate'
import './index.css'
import App from './App.vue'

// 创建Vue应用实例
const app = createApp(App)

// 配置Pinia状态管理
const pinia = createPinia()

// 安装持久化插件
pinia.use(createPersistedState({
  storage: localStorage,
  auto: true
}))

// 安装插件
app.use(pinia)

// 挂载应用
app.mount('#app')

// 开发环境下的全局错误处理
if (import.meta.env.DEV) {
  app.config.errorHandler = (error, instance, info) => {
    console.error('应用错误:', error, info, instance);
  };
}