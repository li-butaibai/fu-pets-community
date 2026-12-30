// pet-social 各子域共享的请求 / 响应类型（骨架）。
// 后续各 Story 对齐后端 VO/DTO 时在此文件或子域类型文件中细化，不改后端为唯一权威。

export type Species =
  | 'DOG'
  | 'CAT'
  | 'BIRD'
  | 'FISH'
  | 'RABBIT'
  | 'RODENT'
  | 'TURTLE'
  | 'REPTILE'
  | 'AMPHIBIAN'
  | 'EXOTIC'

/** 品种主数据条目（GET /api/breeds?species=）。 */
export interface BreedVO {
  id: number
  species: Species
  groupName?: string
  name: string
  alias?: string
  popularity?: string
}
export type Gender = 'MALE' | 'FEMALE' | 'UNKNOWN'
export type PostVisibility = 'PUBLIC' | 'FOLLOWERS' | 'PRIVATE'
export type PetStatus = 'NORMAL' | 'DELETED' | 'OFFLINE'
export type FollowStatus = 'PENDING' | 'FOLLOWING' | 'REJECTED'
export type WalkStatus =
  'RECRUITING' | 'PENDING_CONFIRM' | 'SUCCESS' | 'FULFILLED' | 'NO_SHOW' | 'CANCELLED' | 'EXPIRED'

/** 宠物摘要（当前宠物切换器 / 卡片 / 列表）。 */
export interface PetSummary {
  id: number
  nickname: string
  species: Species
  breed?: string
  avatarUrl?: string
}

export interface PetVO extends PetSummary {
  ownerId?: number
  gender?: Gender
  /** 生日 YYYY-MM-DD，未填为未知（年龄由前端推导）。 */
  birthday?: string
  album?: string[]
  hobbies?: string[]
  intro?: string
  neuterVaccine?: string
  weight?: number
  adoption?: string
  city?: string
  followRequiresApproval?: boolean
  status?: PetStatus
  createdAt?: string
  updatedAt?: string
}

export interface PetPayload {
  species: Species
  nickname: string
  avatarUrl: string
  breed?: string
  gender?: Gender
  /** 生日 YYYY-MM-DD，未填为未知。 */
  birthday?: string
  album?: string[]
  hobbies?: string[]
  intro?: string
  neuterVaccine?: string
  weight?: number
  adoption?: string
  city?: string
  followRequiresApproval?: boolean
}

export interface PostVO {
  id: number
  authorPet: PetSummary
  text?: string
  photos?: string[]
  visibility: PostVisibility
  likeCount?: number
  commentCount?: number
  liked?: boolean
  /** 当前宠物是否已关注作者宠物（后端 PostResponse.followed）。 */
  followed?: boolean
  createdAt?: string
  /** 可选徽标（如推荐频道的「推荐·探索」），展示层标记，非后端契约。 */
  badge?: string
}

export interface PostPayload {
  petId: number
  text?: string
  photos?: string[]
  visibility: PostVisibility
}

export interface PostCommentVO {
  id: number
  postId?: number
  authorPet: PetSummary
  content: string
  parentId?: number
  createdAt?: string
}

/** 后端 PostResponse 对齐（GET/POST /api/posts）。 */
export interface PostDetailVO {
  id: number
  authorPetId: number
  text?: string
  photos?: string[]
  visibility: PostVisibility
  status?: string
  likeCount: number
  createdAt?: string
  updatedAt?: string
  /** 当前宠物是否已赞该动态（后端 PostResponse.liked，未传 petId 为 false）。 */
  liked?: boolean
  /** 当前宠物是否已关注作者宠物（后端 PostResponse.followed，未传 petId 为 false）。 */
  followed?: boolean
}

/** 后端 CommentResponse 对齐（评论 / 回复返回）。 */
export interface CommentVO {
  id: number
  postId?: number
  authorPetId: number
  parentId?: number
  content: string
  createdAt?: string
}

/** 后端 LikeResponse 对齐（点赞 toggle 返回）。 */
export interface LikeResult {
  liked: boolean
  likeCount: number
}

export interface CommentPayload {
  petId: number
  content: string
}

export interface FollowRequestVO {
  id: number
  pet: PetSummary
  status: FollowStatus
  createdAt?: string
}

/** 后端 FollowResponse 对齐（POST /api/pets/{id}/follow 返回）。 */
export interface FollowResult {
  id: number
  followerPetId: number
  followingPetId: number
  status: FollowStatus
  createdAt?: string
  updatedAt?: string
}

/** 后端 follow-status 查询返回（GET /api/pets/{id}/follow-status?petId=）。 */
export interface FollowStatusResult {
  status: 'NONE' | FollowStatus
}

/** 频道类型：推荐 / 关注为系统固定，SPECIES 为按种类派生的类型频道。 */
export type ChannelType = 'RECOMMEND' | 'FOLLOW' | 'SPECIES'

/** 后端 ChannelResponse 对齐（GET /api/channels）。固定频道 species=null；类型频道带 species。 */
export interface ChannelVO {
  type: ChannelType
  species: Species | null
  name: string
  defaultVisible: boolean
  subscribed: boolean
}

export interface WalkVO {
  id: number
  initiatorPetId: number
  dateTime?: string
  city?: string
  district?: string
  location?: string
  note?: string
  maxPets?: number
  status: WalkStatus
  signupCount: number
  createdAt?: string
  updatedAt?: string
  /** 详情视图才填充；列表/命令视图为 null。 */
  signups?: WalkSignupVO[] | null
  messages?: WalkMessageVO[] | null
  checkedInPetIds?: number[] | null
}

export type WalkSignupStatus = 'SIGNED' | 'CONFIRMED' | 'WITHDRAWN'

export interface WalkSignupVO {
  id: number
  petId: number
  status: WalkSignupStatus
  createdAt?: string
}

export interface WalkPayload {
  petId: number
  dateTime: string
  city: string
  district: string
  location: string
  note?: string
  maxPets?: number
}

export interface WalkMessageVO {
  id: number
  petId: number
  content: string
  createdAt?: string
}

export interface WalkMessagePayload {
  petId: number
  content: string
}

/** 站内通知触发类型（共享枚举，与后端 common/NotificationType 一致，后端为唯一权威）。 */
export type NotificationType =
  | 'FOLLOWED'
  | 'LIKED'
  | 'COMMENTED'
  | 'FOLLOW_REQUEST'
  | 'WALK_SIGNUP'
  | 'WALK_CONFIRM'
  | 'WALK_CANCEL'
  | 'WALK_WITHDRAW'

export interface NotificationVO {
  id: number
  type: NotificationType
  read: boolean
  refType?: string
  refId?: number
  createdAt?: string
}

export type ReportTargetType = 'PET' | 'POST' | 'WALK'

export interface ReportPayload {
  targetType: ReportTargetType
  targetId: number
  reason: string
}

export interface BlockPayload {
  level: 'PET' | 'ACCOUNT'
  targetPetId?: number
  targetAccountId?: number
}

export type BlockLevel = 'PET' | 'ACCOUNT'
export type BlockStatus = 'ACTIVE' | 'REVOKED'

export interface BlockVO {
  id: number
  level: BlockLevel
  targetPetId?: number
  targetAccountId?: number
  status: BlockStatus
  createdAt?: string
  updatedAt?: string
}

export interface ReportResolvePayload {
  action: 'OFFLINE' | 'BAN' | 'IGNORE'
}

export interface AdminPetVO extends PetVO {
  ownerId?: number
  ownerUsername?: string
  ownerPhone?: string
}

/** 后端 WalkAdminView：约遛事实 + 发起人归属账号 id（无 username/phone，前端经 userApi 补）。 */
export interface AdminWalkVO extends WalkVO {
  initiatorOwnerId?: number
}

export interface AdminPetListParams {
  ownerKeyword?: string
  region?: string
  species?: Species
  breed?: string
}

export interface AdminWalkListParams {
  keyword?: string
  region?: string
  initiator?: string
  status?: WalkStatus
  from?: string
  to?: string
}
