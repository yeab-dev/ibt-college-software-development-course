/** The four Addis Eats roles. Day 62 uses all four in the policy table. */
export const ROLES = ['customer', 'courier', 'restaurant', 'staff'] as const;

export type Role = (typeof ROLES)[number];

/** What JwtStrategy.validate() returns becomes req.user. */
export interface RequestUser {
  id: number;
  email: string;
  roles: Role[];
}
