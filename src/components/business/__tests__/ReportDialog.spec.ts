import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import i18n from '@/plugins/i18n'
import type { ReportTargetType } from '@/api/types/social'

vi.mock('@/api/social/moderation', () => ({
  moderationApi: { report: vi.fn() },
}))

vi.mock('@/utils/feedback', () => ({
  feedback: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}))

import { moderationApi } from '@/api/social/moderation'
import { feedback } from '@/utils/feedback'
import ReportDialog from '@/components/business/ReportDialog.vue'

function mountDialog(targetType: string, targetId = 7) {
  return mount(ReportDialog, {
    props: { targetType: targetType as ReportTargetType, targetId },
    global: { plugins: [i18n] },
  })
}

async function openAndSelect(wrapper: ReturnType<typeof mountDialog>, code = 'spam') {
  await wrapper.get('[data-test="report"]').trigger('click')
  await flushPromises()
  await wrapper.get(`[data-test="report-reason-${code}"] input`).setValue(true)
  await flushPromises()
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('ReportDialog', () => {
  it('点举报打开弹窗，未选原因时提交禁用', async () => {
    const wrapper = mountDialog('POST')
    await wrapper.get('[data-test="report"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-test="report-submit"]').exists()).toBe(true)
    expect(wrapper.get('[data-test="report-submit"]').attributes('disabled')).toBeDefined()
  })

  it('选原因后提交调用 report(targetType, targetId, reason) 并提示已受理', async () => {
    vi.mocked(moderationApi.report).mockResolvedValue(undefined)
    const wrapper = mountDialog('POST', 5)
    await openAndSelect(wrapper)
    await wrapper.get('[data-test="report-submit"]').trigger('click')
    await flushPromises()

    expect(moderationApi.report).toHaveBeenCalledWith({
      targetType: 'POST',
      targetId: 5,
      reason: '垃圾广告',
    })
    expect(feedback.success).toHaveBeenCalledWith('举报已受理，管理员将在 24 小时内处理')
  })

  it('非法 targetType 提交 → 提示举报对象类型非法且不调 API', async () => {
    const wrapper = mountDialog('WALKER')
    await openAndSelect(wrapper)
    await wrapper.get('[data-test="report-submit"]').trigger('click')
    await flushPromises()

    expect(moderationApi.report).not.toHaveBeenCalled()
    expect(feedback.error).toHaveBeenCalledWith('举报对象类型非法')
  })
})
