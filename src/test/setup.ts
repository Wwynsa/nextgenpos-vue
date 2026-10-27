/**
 * Vitest 全局测试环境补丁。
 *
 * jsdom 里没有 ResizeObserver，而 Element Plus 的 el-select 会用 @vueuse 的
 * useResizeObserver 监听选择框宽度，缺失时在 jsdom 下会触发
 * "Maximum recursive updates exceeded in component <ElSelect>" 的递归更新错误。
 * 这里补一个空实现，行为上等价于“元素尺寸永不变化”，对单测没有副作用。
 */
class ResizeObserverStub implements ResizeObserver {
  observe(): void {}

  unobserve(): void {}

  disconnect(): void {}
}

if (!('ResizeObserver' in globalThis)) {
  Object.defineProperty(globalThis, 'ResizeObserver', {
    writable: true,
    configurable: true,
    value: ResizeObserverStub,
  })
}
