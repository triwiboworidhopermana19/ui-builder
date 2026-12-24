import * as v from 'valibot'

export const staffRoles = ['owner', 'catalog', 'fulfillment'] as const
export type StaffRole = (typeof staffRoles)[number]

type StaffPermission = 'overview' | 'catalog' | 'orders' | 'payments'

const staffRoleSchema = v.picklist(staffRoles)

const permissions: Record<StaffRole, readonly StaffPermission[]> = {
  owner: ['overview', 'catalog', 'orders', 'payments'],
  catalog: ['catalog'],
  fulfillment: ['orders'],
}

const permissionForAction = {
  overview: 'overview',
  listOrders: 'orders',
  orderDetails: 'orders',
  fulfillment: 'orders',
  payments: 'payments',
  readCatalog: 'catalog',
  manageProducts: 'catalog',
  manageTags: 'catalog',
  stock: 'catalog',
} as const satisfies Record<string, StaffPermission>

export type StaffAction = keyof typeof permissionForAction

const readyStaffSessionSchema = v.pipe(
  v.object({
    status: v.literal('ready'),
    role: v.pipe(v.string(), v.regex(/^[a-zA-Z0-9_-]{1,64}$/)),
    roleName: v.optional(v.pipe(v.string(), v.maxLength(100))),
    grants: v.optional(v.array(v.string())),
  }),
  v.check(({ role, grants }) => grants !== undefined || isStaffRole(role)),
)

export type ReadyStaffSession = v.InferOutput<typeof readyStaffSessionSchema>

const staffSessionSchema = v.variant('status', [
  v.object({ status: v.literal('signed-out') }),
  v.object({ status: v.literal('enrollment') }),
  readyStaffSessionSchema,
])

export function isStaffRole(value: unknown): value is StaffRole {
  return v.is(staffRoleSchema, value)
}

export function canStaffAccess(role: StaffRole, permission: StaffPermission) {
  return permissions[role].includes(permission)
}

export function canStaffRun(session: ReadyStaffSession | undefined, action: StaffAction) {
  if (!session) {
    return false
  }

  if (session.grants !== undefined) {
    return session.grants.includes(`commerce:${action}`)
  }

  return isStaffRole(session.role) && canStaffAccess(session.role, permissionForAction[action])
}

export function readStaffSession(value: unknown) {
  const result = v.safeParse(staffSessionSchema, value)

  if (result.success) {
    return result.output
  }
}
