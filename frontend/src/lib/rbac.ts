export type Role = 'admin' | 'attendant' | 'kitchen';
export type Area = 'orders' | 'kitchen' | 'stock' | 'menu' | 'team' | 'reports';

const MATRIX: Record<Role, Area[]> = {
  admin: ['orders', 'kitchen', 'stock', 'menu', 'team', 'reports'],
  attendant: ['orders'],
  kitchen: ['kitchen'],
};

export const can = (role: Role | undefined, area: Area) =>
  !!role && MATRIX[role].includes(area);

export const homePath = (role: Role) =>
  role === 'kitchen' ? '/admin/cozinha' : '/admin';