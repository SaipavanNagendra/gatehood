export type UserRole = 'SUPER_ADMIN' | 'SOCIETY_ADMIN' | 'OWNER' | 'TENANT' | 'WATCHMAN'

export interface User {
  id: string
  societyId: string | null
  name: string
  email: string
  phone: string
  role: UserRole
  avatarUrl?: string
  isPhoneVerified?: boolean
  isActive?: boolean
}

export interface SocietySettings {
  guestPassTtlHours: number
  passcodeLength: number
  allowLateVisitors: boolean
  requirePhotoOnEntry: boolean
  autoApproveDelivery: boolean
  quietHoursStart: string
  quietHoursEnd: string
  timezone: string
}

export interface Society {
  _id: string
  name: string
  code: string
  address?: { line1?: string; line2?: string; city?: string; state?: string; postalCode?: string; country?: string }
  contactEmail?: string
  contactPhone?: string
  plan: 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE'
  status: 'ACTIVE' | 'SUSPENDED' | 'DELETED'
  settings: SocietySettings
  createdAt: string
}

export interface Building {
  _id: string
  societyId: string
  name: string
  code?: string
  floors: number
  wing?: string
  status: 'ACTIVE' | 'ARCHIVED'
}

export interface Flat {
  _id: string
  societyId: string
  buildingId: string
  flatNumber: string
  floor: number
  bhk?: string
  primaryOwnerId?: string | null
  isOccupied: boolean
  occupancyType: 'OWNER' | 'TENANT' | 'VACANT'
  status: 'ACTIVE' | 'ARCHIVED'
}

export type MembershipRole = 'OWNER' | 'TENANT'
export type MembershipStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'REVOKED'

export interface FlatMembership {
  _id: string
  societyId: string
  flatId: string | Flat
  userId: string | User
  role: MembershipRole
  status: MembershipStatus
  requestedAt: string
  decidedAt?: string
  moveInDate?: string
  rejectionReason?: string
  permissions: { canApproveStaff: boolean }
}

export type GuestPassStatus = 'ACTIVE' | 'USED' | 'EXPIRED' | 'REVOKED'

export interface Guest {
  _id: string
  societyId: string
  flatId: string
  invitedBy: string
  name: string
  phone?: string
  email?: string
  purpose?: string
  expectedAt?: string
  vehicleNumber?: string
  notes?: string
  createdAt: string
}

export interface GuestPass {
  _id: string
  guestId: string | Guest
  flatId: string
  expiresAt: string
  maxUses: number
  usesCount?: number
  status: GuestPassStatus
  isLate?: boolean
  usedAt?: string
}

export type VisitorType = 'GUEST' | 'DELIVERY' | 'CAB' | 'SERVICE' | 'OTHER'
export type VisitorStatus = 'PENDING' | 'APPROVED' | 'DENIED' | 'ENTERED' | 'EXITED' | 'EXPIRED'

export interface VisitorLog {
  _id: string
  societyId: string
  flatId: string | Flat
  watchmanId: string
  deviceId?: string
  type: VisitorType
  name: string
  phone?: string
  vehicleNumber?: string
  companyName?: string
  purpose?: string
  photoUrl?: string
  status: VisitorStatus
  decidedBy?: string
  decidedAt?: string
  decisionReason?: string
  entryTime?: string
  exitTime?: string
  isPreApproved?: boolean
  createdAt: string
}

export type StaffServiceType = 'MAID' | 'COOK' | 'DRIVER' | 'NANNY' | 'PLUMBER' | 'ELECTRICIAN' | 'GARDENER' | 'OTHER'
export type StaffStatus = 'ACTIVE' | 'BLOCKED' | 'ARCHIVED'

export interface Staff {
  _id: string
  societyId: string
  name: string
  phone: string
  altPhone?: string
  photoUrl?: string
  serviceType: StaffServiceType
  idProofType?: string
  idProofNumber?: string
  address?: string
  status: StaffStatus
  verifiedAt?: string
  blockedReason?: string
  createdAt: string
}

export type AssignmentStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'ENDED'

export interface StaffFlatAssignment {
  _id: string
  staffId: string | Staff
  flatId: string | Flat
  societyId: string
  serviceType?: string
  scheduleDays?: string[]
  startTime?: string
  endTime?: string
  status: AssignmentStatus
  requestedBy?: string
  decidedAt?: string
  rejectionReason?: string
  createdAt: string
}

export type AttendancePersonType = 'GUEST' | 'VISITOR' | 'STAFF'

export interface AttendanceLog {
  _id: string
  societyId: string
  flatId?: string | Flat
  personType: AttendancePersonType
  personRefId: string
  personName?: string
  watchmanId: string
  checkInTime: string
  checkOutTime?: string
  durationMinutes?: number
  note?: string
  createdAt: string
}

export type VehicleType = 'CAR' | 'BIKE' | 'SCOOTER' | 'CYCLE' | 'OTHER'

export interface Vehicle {
  _id: string
  societyId: string
  flatId?: string
  ownerUserId?: string
  registrationNumber: string
  type: VehicleType
  brand?: string
  model?: string
  color?: string
  parkingSlot?: string
  driverName?: string
  driverPhone?: string
  isVisitorVehicle?: boolean
  status: 'ACTIVE' | 'ARCHIVED'
}

export interface AppNotification {
  _id: string
  societyId: string
  userId: string
  channel: 'INAPP' | 'PUSH' | 'SMS'
  type: string
  title?: string
  body?: string
  status: string
  readAt?: string
  createdAt: string
}

export interface AuditEntry {
  _id: string
  societyId?: string
  actorId?: string
  actorRole?: string
  action: string
  entityType?: string
  entityId?: string
  ip?: string
  createdAt: string
}

export interface Device {
  _id: string
  societyId: string
  label: string
  deviceFingerprint: string
  boundUserId?: string
  gate?: string
  platform: 'android' | 'ios' | 'web'
  status: 'UNBOUND' | 'ACTIVE' | 'BLOCKED'
  boundAt?: string
  lastSeenAt?: string
  blockedReason?: string
}

export interface AdminDashboard {
  flats: number
  residents: number
  staff: number
  visitorsToday: number
  pendingMemberships: number
  openStaff: number
  activeDevices: number
  pendingVisitors: number
  activeGuestPasses: number
  blockedStaff: number
  pendingStaffAssignments: number
  insights: {
    visitorTrend7d: { date: string; count: number }[]
    staffAttendanceTrend7d: { date: string; count: number }[]
  }
  generatedAt: string
}

export interface ResidentDashboard {
  flats: number
  pendingVisitors: number
  activePasses: number
  recentVisits: VisitorLog[]
  generatedAt: string
}

export interface WatchmanDashboard {
  enteredToday: number
  exitedToday: number
  pending: number
  openStaff: number
  generatedAt: string
}

export interface AuthSession {
  jti: string
  deviceId?: string
  ip?: string
  userAgent?: string
  createdAt: string
  expiresAt: string
}

export interface Subscription {
  _id?: string
  societyId?: string
  plan?: 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE'
  status?: 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED'
  seatsIncluded?: number
  currentPeriodStart?: string
  currentPeriodEnd?: string
  billingContact?: { name?: string; email?: string; phone?: string }
  paymentRef?: string
}

// Raw shape returned by the admin /users endpoints — these are lean() Mongo
// docs, not the auth-flow's normalized `id`-keyed User, so `_id` here is real.
export interface AdminUserRow {
  _id: string
  societyId?: string
  name: string
  email?: string
  phone: string
  role: UserRole
  isActive?: boolean
  isPhoneVerified?: boolean
  avatarUrl?: string
  createdAt: string
}

export interface AttendanceDailySummary {
  date: string
  byType: { _id: AttendancePersonType; count: number; avgDuration: number | null }[]
}

export interface GuestDetail extends Guest {
  passes: GuestPass[]
}
