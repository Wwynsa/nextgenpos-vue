import { mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import { describe, expect, it } from 'vitest'

import ProductImageUpload from '@/components/ProductImageUpload.vue'

function mountUpload(modelValue = ''): ReturnType<typeof mount> {
  return mount(ProductImageUpload, {
    props: { modelValue },
    global: {
      plugins: [ElementPlus],
    },
  })
}

describe('components/ProductImageUpload：商品主图', () => {
  it('已有主图时展示预览和更换入口', () => {
    const wrapper = mountUpload('http://localhost:9000/mis-images/products/test.png')

    expect(wrapper.find('.image-thumbnail').exists()).toBe(true)
    expect(wrapper.text()).toContain('更换主图')
    expect(wrapper.text()).toContain('移除主图')
  })

  it('点击移除主图时通过 v-model 清空地址', async () => {
    const wrapper = mountUpload('http://localhost:9000/mis-images/products/test.png')
    const removeButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('移除主图'))

    await removeButton?.trigger('click')

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([''])
  })
})
