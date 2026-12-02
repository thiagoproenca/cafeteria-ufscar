export const permissions = {
  employees: ['admin'],
  users: ['admin'],

  ingredients: {
    read: ['admin', 'attendant', 'kitchen'],
    manage: ['admin'],
  },

  inventory: {
    read: ['admin', 'attendant', 'kitchen'],
    manage: ['admin'],
  },

  products: {
    read: ['admin', 'attendant', 'kitchen'],
    manage: ['admin'],
  },

  orders: {
    read: ['admin', 'attendant', 'kitchen'],
    create: ['admin', 'attendant'],
    update: ['admin', 'attendant'],
    preparation: ['admin', 'kitchen'],
  },

  payments: {
    read: ['admin', 'attendant'],
    manage: ['admin', 'attendant'],
  },

  reports: ['admin'],
} as const;