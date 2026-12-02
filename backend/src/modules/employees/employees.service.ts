import {
  deactivateEmployee as deactivateEmployeeRepository,
  findEmployeeById,
  insertEmployee,
  listEmployees,
  updateEmployee as updateEmployeeRepository,
} from './employees.repository.js';

import { InventoryError } from '../inventory/inventory.service.js';

function validateName(name: string) {
  if (!name || !name.trim()) {
    throw new InventoryError('O nome do funcionário é obrigatório.', 400);
  }

  if (name.trim().length > 120) {
    throw new InventoryError(
      'O nome deve ter no máximo 120 caracteres.',
      400,
    );
  }
}

export async function getEmployees() {
  return listEmployees();
}

export async function getEmployee(id: string) {
  if (!id) {
    throw new InventoryError(
      'Identificador do funcionário não informado.',
      400,
    );
  }

  const employee = await findEmployeeById(id);

  if (!employee) {
    throw new InventoryError('Funcionário não encontrado.', 404);
  }

  return employee;
}

export async function createEmployee(name: string) {
  validateName(name);

  return insertEmployee({
    name: name.trim(),
  });
}

export async function editEmployee(id: string, name: string) {
  if (!id) {
    throw new InventoryError(
      'Identificador do funcionário não informado.',
      400,
    );
  }

  validateName(name);

  const employee = await updateEmployeeRepository(id, name.trim());

  if (!employee) {
    throw new InventoryError(
      'Funcionário não encontrado ou está inativo.',
      404,
    );
  }

  return employee;
}

export async function deactivateEmployee(id: string) {
  if (!id) {
    throw new InventoryError(
      'Identificador do funcionário não informado.',
      400,
    );
  }

  const deactivated = await deactivateEmployeeRepository(id);

  if (!deactivated) {
    throw new InventoryError(
      'Funcionário não encontrado ou já está inativo.',
      404,
    );
  }

  return { message: 'Funcionário desativado com sucesso.' };
}