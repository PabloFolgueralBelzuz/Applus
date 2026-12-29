import { describe, expect, it } from 'vitest';

import type { QueryTableLike } from '@/lib/to-data-table';
import { controlGroups, duplicateQueries } from '@/queries';

import { formatVolume, prepareControlData } from './control-data';

const definition = controlGroups.crm[0];
const table: QueryTableLike = {
  columns: [
    { name: 'Extracción_CRM[Estado OV]' }, { name: '[IsGrandTotal]' },
    { name: '[BOs]' }, { name: '[Volume]' },
  ],
  rows: [
    [null, true, 3, 100],
    ['Awarded', false, 2, 60],
    ['Opportunity', false, 2, 40],
  ],
};

describe('control data contract', () => {
  it('uses the authoritative distinct total, not the sum of grouped counts', () => {
    const result = prepareControlData(table, definition);
    expect(result.count).toBe(3);
    expect(result.volume).toBe(100);
    expect(result.bodyTable.rows).toHaveLength(2);
    expect(result.bodyTable.columns.map((column) => column.name)).toEqual(['Status', 'BOs', 'Volume']);
    expect(result.grandTotalTable?.rows).toEqual([[null, 3, 100]]);
    expect(table.rows).toHaveLength(3);
  });

  it('preserves real zero and missing metrics as different values', () => {
    expect(prepareControlData({ ...table, rows: [[null, true, 0, 0]] }, definition).count).toBe(0);
    const result = prepareControlData({ ...table, rows: [[null, true, null, null]] }, definition);
    expect(result.count).toBeNull();
    expect(result.volume).toBeNull();
    expect(formatVolume(0)).toBe('0,00');
    expect(formatVolume(null)).toBe('—');
    expect(formatVolume(12345.6)).toBe('12.345,60');
  });

  it('handles column order changes by name', () => {
    const reordered = {
      columns: [table.columns[3], table.columns[0], table.columns[2], table.columns[1]],
      rows: table.rows.map((row) => [row[3], row[0], row[2], row[1]]),
    };
    const result = prepareControlData(reordered, definition);
    expect(result.count).toBe(3);
    expect(result.volume).toBe(100);
  });

  it('labels empty status values without altering the total label or raw rows', () => {
    const input = { ...table, rows: [[null, true, 1, 5], [null, false, 1, 5]] };
    const result = prepareControlData(input, definition);
    expect(result.bodyTable.rows[0][0]).toBe('Sin estado');
    expect(result.grandTotalTable?.rows[0][0]).toBeNull();
    expect(input.rows[1][0]).toBeNull();
  });

  it('rejects missing columns, invalid metrics, and absent or duplicate totals', () => {
    expect(() => prepareControlData({ columns: [], rows: [] }, definition)).toThrow('columna esperada');
    expect(() => prepareControlData({ ...table, rows: [[null, true, '3', 100]] }, definition)).toThrow('no numérico');
    expect(() => prepareControlData({ ...table, rows: table.rows.slice(1) }, definition)).toThrow('total único');
    expect(() => prepareControlData({ ...table, rows: [table.rows[0], table.rows[0]] }, definition)).toThrow('grand-total');
  });

  it('keeps blank OV groups visible as missing identifiers rather than invented numbers', () => {
    const duplicateDefinition = duplicateQueries[2];
    const input = {
      columns: Object.keys(duplicateDefinition.columnMetadata).map((name) => ({ name })),
      rows: [[null, 2]],
    };
    const result = prepareControlData(input, duplicateDefinition);
    expect(result.bodyTable.rows).toEqual([['Sin número de OV', 2]]);
    expect(input.rows[0][0]).toBeNull();
    expect(result.grandTotalTable).toBeUndefined();
    expect(result.bodyTable.columns[1].defaultAggregation).toBe('sum');
  });

  it('accepts empty duplicate tables with their schema', () => {
    const input = { columns: Object.keys(duplicateQueries[0].columnMetadata).map((name) => ({ name })), rows: [] };
    expect(prepareControlData(input, duplicateQueries[0]).bodyTable.rows).toEqual([]);
  });
});

describe('PBIP query mappings', () => {
  it.each(Object.values(controlGroups).flat())('retains the date and measure contract for $id', (query) => {
    expect(query.query).toContain('DATE(2026, 1, 1)');
    expect(query.query).toContain('ROLLUPADDISSUBTOTAL');
    expect(query.query).toContain('"BOs"');
    expect(query.query).toContain('"Volume"');
    expect(query.connection).toBe('controlcrm');
    expect(Object.keys(query.columnMetadata)[0]).toContain(`${query.tableName}[`);
    expect((query.query.match(/\bEVALUATE\b/g) ?? [])).toHaveLength(1);
  });

  it('scopes the shared GOLD table separately for CRM and CIS', () => {
    expect(controlGroups.crm[2].query).toContain('TREATAS({"CRM"}');
    expect(controlGroups.cis[2].query).toContain('TREATAS({"CIS"}');
    expect(controlGroups.labs[2].query).toContain('[ParticipationAmountBase]');
    expect(controlGroups.crm[2].query).toContain('[ParticipationAmount]');
  });
});
