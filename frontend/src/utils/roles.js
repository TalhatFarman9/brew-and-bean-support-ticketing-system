export const STAFF_ROLES = ['agent', 'admin']

/** Where a signed-in user should land: staff go to the agent dashboard, customers to their tickets. */
export function homePathFor(user) {
  return user && STAFF_ROLES.includes(user.role) ? '/agent/inbox' : '/tickets'
}
