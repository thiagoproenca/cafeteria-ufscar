import type { Request, Response } from 'express';
import { getSalesReport } from './reports.service.js';

export async function getSalesReportController(
  req: Request,
  res: Response,
) {
  try {
    const { startDate, endDate } = req.query;

    if (
      typeof startDate !== 'string' ||
      typeof endDate !== 'string'
    ) {
      return res.status(400).json({
        error: 'Informe as datas inicial e final.',
      });
    }

    const report = await getSalesReport(startDate, endDate);

    return res.status(200).json(report);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === 'INVALID_DATE_RANGE'
    ) {
      return res.status(400).json({
        error: 'Intervalo de datas inválido.',
      });
    }

    console.error('Erro ao gerar relatório de vendas:', error);

    return res.status(500).json({
      error: 'Erro ao gerar relatório de vendas.',
    });
  }
}
