import { DataGrid } from '@microsoft/fabric-datagrid';
import { KpiCard, useCssTheme } from '@microsoft/fabric-visuals';
import { AlertCircle, Info, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { useSemanticModelQuery } from '@/hooks/use-semantic-model-query';
import { SemanticModelQueryError } from '@/lib/semantic-model-errors';
import type { QueryTableLike } from '@/lib/to-data-table';
import { cn } from '@/lib/utils';
import { controlGroups, duplicateQueries } from '@/queries';
import type { ControlQuery, Stage } from '@/queries';

import { formatVolume, prepareControlData } from './control-data';

const stages: Record<Stage, { label: string; color: string; step: string }> = {
  extraction: { label: 'Origen', color: 'border-t-source', step: '01' },
  silver: { label: 'Capa SILVER', color: 'border-t-silver', step: '02' },
  gold: { label: 'Capa GOLD', color: 'border-t-gold', step: '03' },
};

function QueryFailure({ error, retry }: { error: unknown; retry: () => void }) {
  const queryError = error instanceof SemanticModelQueryError ? error : undefined;
  const message = queryError?.category === 'network'
    ? 'No se pudo contactar con el modelo. Comprueba la conexión y vuelve a intentarlo.'
    : queryError?.category === 'api'
      ? 'No se pudo acceder al modelo. Revisa tu sesión y los permisos de Power BI.'
      : 'No se pudieron cargar los datos de esta tabla.';
  return (
    <div role="alert" className="space-y-400 p-600 text-300 leading-400">
      <AlertCircle className="icon-size-400 text-destructive" aria-hidden="true" />
      <p className="font-semibold">{message}</p>
      <details className="text-200 text-muted-foreground">
        <summary className="cursor-pointer">Detalles del error</summary>
        <p className="mt-200 break-words">{error instanceof Error ? error.message : String(error)}</p>
        {queryError?.recoveryHint && <p className="mt-200">{queryError.recoveryHint}</p>}
      </details>
      <button type="button" className="rounded-lg border border-border px-400 py-200 font-semibold hover:bg-accent" onClick={retry}>Volver a intentar</button>
    </div>
  );
}

function ReadyData({ table, definition }: { table: QueryTableLike; definition: ControlQuery }) {
  const theme = useCssTheme();
  const { bodyTable, grandTotalTable, count, volume } = prepareControlData(table, definition);
  const hasData = definition.kind === 'summary'
    ? bodyTable.rows.length > 0 && count != null
    : bodyTable.rows.length > 0;
  if (!hasData) {
    return <p className="flex h-control-grid items-center justify-center p-600 text-center text-300 text-muted-foreground">{definition.kind === 'duplicates' ? 'No hay grupos con repeticiones en esta tabla del modelo.' : 'No hay oportunidades para el periodo indicado.'}</p>;
  }
  return (
    <>
      {definition.kind === 'summary' && (
        <div className="space-y-200 border-b border-border px-500 pb-500">
          <KpiCard chromeless theme={theme} className="[--text-600:var(--text-hero-800)]" ariaLabel={`Oportunidades de ${definition.label}`}
            callout={{ metric: { value: count ?? null, format: '#,0' }, metricSubtext: 'oportunidades · BOs' }} />
          <p className="text-200 text-muted-foreground">Volumen <span className="ml-200 font-numeric font-semibold tabular-nums text-foreground">{formatVolume(volume)}</span></p>
        </div>
      )}
      <div className="h-control-grid min-w-0">
        <DataGrid chromeless theme={theme} data={bodyTable}
          capabilities={{ disableFiltering: true }}
          grandTotals={definition.kind === 'summary'
            ? { position: 'bottom', data: grandTotalTable }
            : { position: 'bottom' }} />
      </div>
    </>
  );
}

export function QueryCard({ definition }: { definition: ControlQuery }) {
  const { data, isLoading, error, refetch } = useSemanticModelQuery(definition);
  const stage = stages[definition.stage];
  return (
    <article aria-label={definition.label} aria-busy={isLoading} className={cn('min-w-0 overflow-hidden rounded-xl border border-t-4 bg-card', stage.color)}>
      <header className="flex items-start justify-between gap-200 p-500">
        <div>
          <div className="mb-200 flex items-center gap-200 text-200 font-medium uppercase tracking-widest text-muted-foreground"><span className="font-numeric">{stage.step}</span><span>{stage.label}</span></div>
          <h4 className="font-heading text-400 font-semibold">{definition.label}</h4>
        </div>
        <button type="button" aria-label={`Actualizar ${definition.label}`} disabled={isLoading} onClick={() => void refetch()} className="rounded-lg p-200 text-muted-foreground hover:bg-accent hover:text-foreground"><RefreshCw className="icon-size-200" aria-hidden="true" /></button>
      </header>
      {error ? <QueryFailure error={error} retry={() => void refetch()} />
        : isLoading ? <div role="status" className="h-control-grid space-y-400 p-500"><p className="text-300 text-muted-foreground">Consultando el modelo…</p><div aria-hidden="true" className="space-y-300 motion-safe:animate-pulse">{Array.from({ length: 5 }, (_, i) => <div key={i} className="h-600 rounded-md bg-muted" />)}</div></div>
          : data?.status === 'success' ? (
            <ErrorBoundary resetKeys={[data]} fallbackRender={({ error: renderError, resetErrorBoundary }) => <QueryFailure error={renderError} retry={() => { resetErrorBoundary(); void refetch(); }} />}>
              <ReadyData table={data.table} definition={definition} />
            </ErrorBoundary>
          ) : <QueryFailure error={new Error('La consulta no ha devuelto un resultado válido.')} retry={() => void refetch()} />}
      <details className="border-t border-border p-400 text-200 leading-300 text-muted-foreground">
        <summary className="cursor-pointer font-medium hover:text-foreground">Origen y criterio del dato</summary>
        <p className="mt-200 break-words font-monospace">{definition.tableName}</p>
        <p className="mt-200">{definition.definition}</p>
      </details>
    </article>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return <div className="flex items-start gap-300 rounded-xl border border-border bg-notice p-400 text-300 leading-400 text-notice-foreground"><Info className="mt-100 icon-size-300 shrink-0" aria-hidden="true" /><div>{children}</div></div>;
}

function ComparisonGroup({ title, subtitle, definitions }: { title: string; subtitle: string; definitions: ControlQuery[] }) {
  return (
    <section aria-label={`Comparativa ${title}`} className="space-y-400">
      <div className="flex flex-wrap items-baseline gap-300"><h3 className="font-heading text-500 font-semibold">{title}</h3><span className="text-200 text-muted-foreground">{subtitle}</span></div>
      <div className="grid gap-400 xl:grid-cols-3">{definitions.map((definition) => <QueryCard key={definition.id} definition={definition} />)}</div>
    </section>
  );
}

export function ControlDashboard({ page }: { page: 'crm' | 'labs' | 'duplicates' }) {
  if (page === 'duplicates') {
    return (
      <div className="space-y-600">
        <Notice><strong>Diagnóstico de duplicados.</strong> Estas tablas calculadas no tienen fecha ni filtro temporal adicional. «Sin número de OV» agrupa identificadores vacíos: no significa que se trate de una misma oportunidad. El total suma las filas de los grupos mostrados, no las oportunidades distintas.</Notice>
        <ComparisonGroup title="Repeticiones por número de OV" subtitle="Vista de diagnóstico incluida en el PBIP como página oculta" definitions={duplicateQueries} />
      </div>
    );
  }
  return (
    <div className="space-y-600">
      <Notice>{page === 'crm'
        ? <><strong>Cómo interpretar las diferencias.</strong> Según el PBIP, los desfases entre actualizaciones pueden explicar diferencias con CRM. En CIS, los registros compartidos con CRM pueden quedar en GOLD únicamente como CRM. Son posibles causas, no una clasificación automática de errores.</>
        : <><strong>Atención a la deduplicación.</strong> Según el PBIP, algunos duplicados de SILVER desaparecen en GOLD. Compara los recuentos distintos y consulta «Duplicados LABS» para revisar las repeticiones.</>}</Notice>
      {page === 'crm' ? (
        <>
          <ComparisonGroup title="CRM" subtitle="Extracción → SILVER → GOLD · Source = CRM en GOLD" definitions={controlGroups.crm} />
          <ComparisonGroup title="CIS" subtitle="Extracción → SILVER → GOLD · Source = CIS en GOLD" definitions={controlGroups.cis} />
        </>
      ) : <ComparisonGroup title="LABS" subtitle="Extracción → SILVER → GOLD · Volumen en moneda base" definitions={controlGroups.labs} />}
      <p className="text-200 leading-300 text-muted-foreground">BOs: recuento distinto según la medida de cada tabla; sus claves pueden ser diferentes. Se conservan los estados, las columnas de volumen y las unidades del PBIP, sin conversión adicional. Los totales se calculan en el modelo, no sumando los recuentos por estado.</p>
    </div>
  );
}
