import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import 'element-plus/es/components/loading/style/css'

export interface FeedbackService {
  success(message: string): void
  warning(message: string): void
  error(message: string): void
  info(message: string): void
  confirm(message: string, title?: string): Promise<boolean>
  showLoading(text?: string): () => void
}

export const feedback: FeedbackService = {
  success(message) {
    ElMessage({ type: 'success', message })
  },
  warning(message) {
    ElMessage({ type: 'warning', message })
  },
  error(message) {
    ElMessage({ type: 'error', message })
  },
  info(message) {
    ElMessage({ type: 'info', message })
  },
  async confirm(message, title = '提示') {
    try {
      await ElMessageBox.confirm(message, title, {
        type: 'warning',
        confirmButtonText: '确定',
        cancelButtonText: '取消',
      })
      return true
    } catch {
      return false
    }
  },
  showLoading(text = '加载中...') {
    const instance = ElLoading.service({ lock: true, text })
    return () => instance.close()
  },
}
