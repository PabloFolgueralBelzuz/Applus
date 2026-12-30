import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSemanticModelQuery } from '@/hooks/use-semantic-model-query';
import { SemanticModelQueryError } from '@/lib/semantic-model-errors';
import { controlGroups, duplicateQueries } from '@/queries';

import { ControlDashboard, QueryCard } from './control-dashboard';

vi.mock('@/hooks/use-semantic-model-query', () => ({ useSemanticModelQuery: vi.fn() }));
vi.mock('@microsoft/fabric-datagrid', () => ({
  DataGrid: ({ data }: { data: { rows: unknown[][] } }) => <div data-testid="data-grid">{JSON.stringify(data.rows)}</div>,
}));
vi.mock('@microsoft/fabric-visuals', () => ({
  useCssTheme: () => ({}),
  KpiCard: ({ callout }: { callout: { metric: { value: number | null } } }) => <p data-testid="metric">{callout.metric.value ?? '—'}</p>,
}));

const refetch = vi.fn(async () => {});
const baseState = { data: undefined, isLoading: false, error: undefined, refetch };
const mockQuery = vi.mocked(useSemanticModelQuery);

beforeEach(() => {
  vi.clearAllMocks();
  mockQuery.mockReturnValue({ ...baseState, isLoading: true });
});

describe('query cards', () => {
  it('does not direct users to the hidden duplicates page from LABS', () => {
    render(<ControlDashboard page="labs" />);
    expect(screen.getByText('Atención a la deduplicación.')).toBeVisible();
    expect(screen.queryByText(/Duplicados LABS/)).toBeNull();
    expect(mockQuery.mock.calls.map(([definition]) => definition.query)).toEqual(
      controlGroups.labs.map((definition) => definition.query),
    );
  });

  it('shows loading without invented metrics', () => {
    render(<QueryCard definition={controlGroups.crm[0]} />);
    expect(screen.getByRole('status')).toHaveTextContent('Consultando el modelo');
    expect(screen.queryByTestId('metric')).toBeNull();
    expect(screen.getByRole('button', { name: 'Actualizar Extracción CRM' })).toBeDisabled();
  });

  it('surfaces permission failures and permits a manual retry', () => {
    mockQuery.mockReturnValue({
      ...baseState,
      error: new SemanticModelQueryError({ category: 'api', message: 'Access denied', code: '403' }),
    });
    render(<QueryCard definition={controlGroups.crm[0]} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Revisa tu sesión y los permisos');
    expect(screen.queryByTestId('metric')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Volver a intentar' }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('renders a zero value without treating it as missing data', () => {
    mockQuery.mockReturnValue({
      ...baseState,
      data: {
        status: 'success', requestId: 'test',
        table: {
          columns: ['Extracción_CRM[Estado OV]', '[IsGrandTotal]', '[BOs]', '[Volume]'].map((name) => ({ name, dataType: 'unknown' })),
          rows: [[null, true, 0, 0], ['Opportunity', false, 0, 0]],
        },
      },
    });
    render(<QueryCard definition={controlGroups.crm[0]} />);
    expect(screen.getByTestId('metric')).toHaveTextContent('0');
    expect(screen.getByText('0,00')).toBeVisible();
  });

  it('reports an empty duplicate result as empty, not as loading', () => {
    mockQuery.mockReturnValue({
      ...baseState,
      data: {
        status: 'success', requestId: 'test',
        table: {
          columns: Object.keys(duplicateQueries[0].columnMetadata).map((name) => ({ name, dataType: 'unknown' })),
          rows: [],
        },
      },
    });
    render(<QueryCard definition={duplicateQueries[0]} />);
    expect(screen.getByText('No hay grupos con repeticiones en esta tabla del modelo.')).toBeVisible();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
