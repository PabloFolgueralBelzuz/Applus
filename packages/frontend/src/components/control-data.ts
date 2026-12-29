import type { DataTable } from '@microsoft/fabric-visuals-core';

import type { QueryTableLike } from '@/lib/to-data-table';
import { toDataTable, toRollupDataTables } from '@/lib/to-data-table';
import type { ControlQuery } from '@/queries';

export function prepareControlData(table: QueryTableLike, definition: ControlQuery) {
  const expected = Object.keys(definition.columnMetadata);
  if (definition.kind === 'summary') expected.push('[IsGrandTotal]');
  for (const name of expected) {
    if (!table.columns.some((column) => column.name === name)) {
      throw new Error(`El modelo no ha devuelto la columna esperada: ${name}.`);
    }
  }
  if (definition.kind === 'duplicates') {
    const bodyTable = toDataTable(table, definition.columnMetadata);
    numericColumn(bodyTable, 'Repetitions');
    return {
      bodyTable: labelBlanks(bodyTable, 'OvNumber', 'Sin número de OV'),
      grandTotalTable: undefined,
      count: undefined,
      volume: undefined,
    };
  }
  const { bodyTable, grandTotalTable } = toRollupDataTables(
    table, definition.columnMetadata, { rollupFlagColumns: ['[IsGrandTotal]'] },
  );
  numericColumn(bodyTable, 'BOs');
  numericColumn(bodyTable, 'Volume');
  if (grandTotalTable.rows.length !== 1) {
    throw new Error('El modelo no ha devuelto un total único para esta consulta.');
  }
  return {
    bodyTable: labelBlanks(bodyTable, 'Status', 'Sin estado'),
    grandTotalTable,
    count: numericColumn(grandTotalTable, 'BOs')[0],
    volume: numericColumn(grandTotalTable, 'Volume')[0],
  };
}

function numericColumn(table: DataTable, name: string): (number | null)[] {
  const index = table.columns.findIndex((column) => column.name === name);
  if (index < 0) throw new Error(`Falta la columna numérica ${name}.`);
  return table.rows.map((row) => {
    const value = row[index];
    if (value === null) return null;
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`La columna ${name} contiene un valor no numérico.`);
    }
    return value;
  });
}

function labelBlanks(table: DataTable, name: string, label: string): DataTable {
  const index = table.columns.findIndex((column) => column.name === name);
  return {
    ...table,
    rows: table.rows.map((row) => row.map((value, i) => i === index && value === null ? label : value)),
  };
}

export function formatVolume(value: number | null | undefined): string {
  return value == null ? '—' : new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(value);
}
