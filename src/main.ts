import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import { createApp } from 'vue'

import 'element-plus/dist/index.css'
import '@/styles/main.css'

import App from './App.vue'
import router from './router'
import { pinia } from './stores'

const app = createApp(App)

// 注册 Element Plus 图标为全局组件，模板里可以直接写 <el-icon><Plus /></el-icon>
for (const [name, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(name, component)
}

app.use(pinia)
app.use(router)
app.use(ElementPlus, { locale: zhCn })

app.mount('#app')
