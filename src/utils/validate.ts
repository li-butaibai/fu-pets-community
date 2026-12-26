import { z } from 'zod'

export const loginSchema = z.object({
  username: z.string().min(1, '请输入用户名'),
  password: z.string().min(6, '密码至少 6 位'),
})

export const itemSchema = z.object({
  name: z.string().min(1, '请输入名称').max(50, '名称过长'),
  category: z.string().min(1, '请选择分类'),
  price: z.coerce.number().positive('价格必须为正数'),
  status: z.enum(['active', 'inactive']),
})

export type LoginFormValues = z.infer<typeof loginSchema>
export type ItemFormValues = z.infer<typeof itemSchema>
