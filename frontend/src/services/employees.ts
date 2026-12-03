import { http } from './http';
import type { Role } from '../lib/rbac';

export interface EmployeeRow {
  id: string; name: string; is_active: boolean;
  user_id: string | null; email: string | null; role: Role | null;
}

export const listEmployees = () => http<EmployeeRow[]>('/api/employees');
export const createEmployee = (name: string) => http('/api/employees', { method: 'POST', body: { name } });
export const deactivateEmployee = (id: string) => http(`/api/employees/${id}/deactivate`, { method: 'PATCH' });
export const createUser = (input: { employeeId: string; email: string; password: string; role: Role }) =>
  http('/api/users', { method: 'POST', body: input });
