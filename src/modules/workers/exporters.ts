import ExcelJS from 'exceljs';
import { downloadBlob } from './download';

export interface WorkerCostRow {
  name: string;
  hours: number;
  hourlyRate: number | null;
  charges: number | null;
  totalCost: number | null;
}

export const exportWorkerCostsXlsx = async (rows: WorkerCostRow[], month: string): Promise<void> => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Export mensuel');

  sheet.columns = [
    { header: 'Ouvrier', width: 32 },
    { header: 'Heures', width: 12 },
    { header: 'Salaire horaire (€)', width: 20 },
    { header: 'Charges / Taxes (€)', width: 20 },
    { header: 'Coût total (€)', width: 20 },
  ];

  sheet.getRow(1).font = { bold: true };

  rows.forEach((row) => {
    sheet.addRow([
      row.name,
      Number.isFinite(row.hours) ? Number(row.hours) : '',
      row.hourlyRate !== null && Number.isFinite(Number(row.hourlyRate)) ? Number(row.hourlyRate) : '',
      row.charges !== null && Number.isFinite(Number(row.charges)) ? Number(row.charges) : '',
      row.totalCost !== null && Number.isFinite(Number(row.totalCost)) ? Number(row.totalCost) : '',
    ]);
  });

  sheet.getColumn(2).numFmt = '#,##0.0';
  sheet.getColumn(3).numFmt = '€ #,##0.00';
  sheet.getColumn(4).numFmt = '€ #,##0.00';
  sheet.getColumn(5).numFmt = '€ #,##0.00';

  sheet.eachRow((row, rowNumber) => {
    row.alignment = { vertical: 'middle' };
    if (rowNumber === 1) {
      row.alignment = { vertical: 'middle', horizontal: 'center' };
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F1FF' } };
    }
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  downloadBlob(blob, `export_${month}.xlsx`);
};
