import { z } from 'zod'

export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
export const PHONE_REGEX = /^\d{11}$/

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

export const registerSchema = z.object({
  username: z.string().min(1, '请输入用户名').max(50, '用户名过长'),
  password: z
    .string()
    .min(8, '密码至少 8 位')
    .regex(/[A-Za-z]/, '密码需包含字母')
    .regex(/\d/, '密码需包含数字'),
  nickname: z.string().min(1, '请输入昵称').max(50, '昵称过长'),
  avatar: z.string().min(1, '请上传头像'),
  phone: z.string().min(1, '请输入手机号').regex(PHONE_REGEX, '手机号须为 11 位数字'),
  email: z.string().refine((v) => v === '' || EMAIL_REGEX.test(v), '邮箱格式不正确'),
  provinceCode: z.string().min(1, '请选择省份'),
  cityCode: z.string().min(1, '请选择城市'),
  districtCode: z.string().min(1, '请选择区县'),
})

export type LoginFormValues = z.infer<typeof loginSchema>
export type ItemFormValues = z.infer<typeof itemSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>

const passwordRule = z
  .string()
  .min(8, '密码至少 8 位')
  .regex(/[A-Za-z]/, '密码需包含字母')
  .regex(/\d/, '密码需包含数字')

export const userCreateSchema = z.object({
  username: z.string().min(1, '请输入用户名').max(50, '用户名过长'),
  password: passwordRule,
  nickname: z.string().min(1, '请输入昵称').max(50, '昵称过长'),
  avatar: z.string().min(1, '请上传头像'),
  phone: z.string().min(1, '请输入手机号').regex(PHONE_REGEX, '手机号须为 11 位数字'),
  email: z.string().refine((v) => v === '' || EMAIL_REGEX.test(v), '邮箱格式不正确'),
  provinceCode: z.string().min(1, '请选择省份'),
  cityCode: z.string().min(1, '请选择城市'),
  districtCode: z.string().min(1, '请选择区县'),
  roleIds: z.array(z.number()).min(1, '请选择角色'),
})

export const userUpdateSchema = z.object({
  nickname: z.string().min(1, '请输入昵称').max(50, '昵称过长'),
  avatar: z.string().min(1, '请上传头像'),
  phone: z.string().min(1, '请输入手机号').regex(PHONE_REGEX, '手机号须为 11 位数字'),
  email: z.string().refine((v) => v === '' || EMAIL_REGEX.test(v), '邮箱格式不正确'),
  provinceCode: z.string().min(1, '请选择省份'),
  cityCode: z.string().min(1, '请选择城市'),
  districtCode: z.string().min(1, '请选择区县'),
  roleIds: z.array(z.number()).min(1, '请选择角色'),
})

export const resetPasswordSchema = z.object({
  newPassword: passwordRule,
})

export const permissionCreateSchema = z.object({
  code: z
    .string()
    .min(1, '请输入权限点标识')
    .max(50, '标识过长')
    .regex(/^[a-z0-9]+:[a-z0-9]+$/, '标识需为小写「资源:动作」格式'),
  name: z.string().min(1, '请输入权限点名称').max(50, '名称过长'),
})

export const permissionUpdateSchema = z.object({
  name: z.string().min(1, '请输入权限点名称').max(50, '名称过长'),
})

export const roleCreateSchema = z.object({
  code: z
    .string()
    .min(1, '请输入角色标识')
    .max(50, '标识过长')
    .regex(/^[a-z0-9]+$/, '标识需为小写英文或数字'),
  name: z.string().min(1, '请输入角色名称').max(50, '名称过长'),
  permissionIds: z.array(z.number()),
})

export const roleUpdateSchema = z.object({
  name: z.string().min(1, '请输入角色名称').max(50, '名称过长'),
  permissionIds: z.array(z.number()),
})

export type UserCreateFormValues = z.infer<typeof userCreateSchema>
export type UserUpdateFormValues = z.infer<typeof userUpdateSchema>
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>
export type PermissionCreateFormValues = z.infer<typeof permissionCreateSchema>
export type PermissionUpdateFormValues = z.infer<typeof permissionUpdateSchema>
export type RoleCreateFormValues = z.infer<typeof roleCreateSchema>
export type RoleUpdateFormValues = z.infer<typeof roleUpdateSchema>
