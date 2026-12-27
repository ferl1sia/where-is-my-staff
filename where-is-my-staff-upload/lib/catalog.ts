export type UserRole = 'user' | 'admin'
export type RequestStatus = 'open' | 'closed'
export type ModerationStatus = 'pending' | 'approved' | 'rejected'

export type SafeUser = {
  id: string
  username: string
  email: string
  role: UserRole
  emailVerified: boolean
}

export type LostRequest = {
  id: string
  title: string
  category: string
  description: string
  location: string
  lostDate: string
  createdAt: string
  status: RequestStatus
  ownerId: string
  ownerName: string
  responseCount: number
  photoUrl: string | null
  moderationStatus: ModerationStatus
}

export type ChatSummary = {
  id: string
  requestId: string
  requestTitle: string
  requestStatus: RequestStatus
  participantId: string
  participantName: string
  lastMessage: string
  lastMessageAt: string
  createdAt: string
}

export type ChatMessage = {
  id: string
  chatId: string
  senderId: string
  senderName: string
  senderRole: UserRole
  body: string
  createdAt: string
}

export type ChatDetail = {
  id: string
  requestId: string
  requestTitle: string
  requestStatus: RequestStatus
  requestLocation: string
  ownerId: string
  ownerName: string
  finderId: string
  finderName: string
  createdAt: string
}

export type ChatParticipant = {
  id: string
  username: string
  email: string
  role: UserRole
  isBanned: number
  createdAt: string
}

export type AppNotification = {
  id: string
  type: 'message' | 'report' | 'request' | 'moderation' | 'chat'
  title: string
  body: string
  href: string
  readAt: string | null
  createdAt: string
}
