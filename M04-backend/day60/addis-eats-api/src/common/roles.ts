/** The four Addis Eats roles. Day 62 will use all four in the policy table. */
export const ROLES = ['customer', 'courier', 'restaurant', 'staff'] as const;

export type Role = (typeof ROLES)[number];

export interface RequestUser {
  roles: Role[];
}
