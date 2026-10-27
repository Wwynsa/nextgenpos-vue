import { createPinia } from 'pinia'

/** 全局唯一的 Pinia 实例，在 main.ts 里通过 app.use(pinia) 注册 */
export const pinia = createPinia()

export { useCategoryStore } from './category'
