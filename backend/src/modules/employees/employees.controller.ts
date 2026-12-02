import type { Request, Response } from 'express';
import {
  createEmployee,
  deactivateEmployee,
  editEmployee,
  getEmployee,
  getEmployees,
} from './employees.service.js';
import { InventoryError } from '../inventory/inventory.service.js';

function handleError(error: unknown, res: Response) {
  if (error instanceof InventoryError) {
    return res.status(error.statusCode).json({
      error: error.message,
    });
  }

  console.error(error);

  return res.status(500).json({
    error: 'Erro interno do servidor.',
  });
}

export async function listEmployeesController(
  _req: Request,
  res: Response,
) {
  try {
    const employees = await getEmployees();
    return res.status(200).json(employees);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getEmployeeController(
  req: Request,
  res: Response,
) {
  try {
    const employee = await getEmployee(req.params.id as string);
    return res.status(200).json(employee);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function createEmployeeController(
  req: Request,
  res: Response,
) {
  try {
    const employee = await createEmployee(req.body.name);
    return res.status(201).json(employee);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function updateEmployeeController(
  req: Request,
  res: Response,
) {
  try {
    const employee = await editEmployee(
      req.params.id as string,
      req.body.name,
    );

    return res.status(200).json(employee);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function deactivateEmployeeController(
  req: Request,
  res: Response,
) {
  try {
    const result = await deactivateEmployee(req.params.id as string);
    return res.status(200).json(result);
  } catch (error) {
    return handleError(error, res);
  }
}