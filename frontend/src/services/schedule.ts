/**
 * Escalas e tarefas (REQ-AD-01).
 * A API ainda não possui essas tabelas, então os dados ficam no navegador.
 * Quando existir endpoint, troque apenas o corpo destas funções: a interface (async) já é a final.
 */
export interface Shift { id: string; employeeId: string; weekday: number; start: string; end: string }
export interface Task { id: string; title: string; employeeId: string; done: boolean }

const read = <T,>(key: string): T[] => {
  try { return JSON.parse(localStorage.getItem(key) ?? '[]') as T[]; } catch { return []; }
};
const write = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* armazenamento indisponível */ }
};
const SHIFTS = 'cafeteria:shifts';
const TASKS = 'cafeteria:tasks';

export const listShifts = async () => read<Shift>(SHIFTS);
export async function addShift(s: Omit<Shift, 'id'>) { write(SHIFTS, [...read<Shift>(SHIFTS), { ...s, id: crypto.randomUUID() }]); }
export async function removeShift(id: string) { write(SHIFTS, read<Shift>(SHIFTS).filter((s) => s.id !== id)); }

export const listTasks = async () => read<Task>(TASKS);
export async function addTask(t: Omit<Task, 'id' | 'done'>) { write(TASKS, [...read<Task>(TASKS), { ...t, id: crypto.randomUUID(), done: false }]); }
export async function toggleTask(id: string) { write(TASKS, read<Task>(TASKS).map((t) => (t.id === id ? { ...t, done: !t.done } : t))); }
