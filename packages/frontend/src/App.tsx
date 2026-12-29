//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { useState } from 'react';
import { ArrowUpRight, Database, Files, Layers3, Moon, RefreshCw, ShieldCheck, Sun } from 'lucide-react';

import { ControlDashboard } from '@/components/control-dashboard';
import { useTheme } from '@/hooks/theme.context';
import { cn } from '@/lib/utils';

type Page = 'crm' | 'labs' | 'duplicates';

const pages = [
  { id: 'crm', label: 'CRM y CIS', icon: Layers3 },
  { id: 'labs', label: 'LABS', icon: Database },
  { id: 'duplicates', label: 'Duplicados LABS', icon: Files },
] as const;

export default function App() {
  const [page, setPage] = useState<Page>('crm');
  const [revision, setRevision] = useState(0);
  const { isDark, toggleTheme } = useTheme();
  return (
    <div className="min-h-screen bg-background font-base text-foreground lg:flex">
      <aside className="flex shrink-0 flex-col border-b border-border bg-card lg:min-h-screen lg:w-sidebar lg:border-r lg:border-b-0">
        <div className="border-b border-border p-600 lg:p-800">
          <div className="font-heading text-hero-800 font-bold tracking-tight text-primary">applus<span className="text-foreground">+</span></div>
          <div className="mt-100 text-200 font-semibold uppercase tracking-widest text-muted-foreground">Data control center</div>
        </div>
        <nav aria-label="Áreas de control" className="flex gap-200 overflow-x-auto p-400 lg:flex-col lg:p-600">
          {pages.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-current={page === id ? 'page' : undefined} onClick={() => setPage(id)}
              className={cn('flex shrink-0 items-center gap-300 rounded-lg px-400 py-300 text-left font-medium transition-colors', page === id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground')}>
              <Icon className="icon-size-300" aria-hidden="true" />{label}
            </button>
          ))}
        </nav>
        <div className="mt-auto hidden p-600 lg:block">
          <div className="rounded-xl border border-border bg-background p-400 text-200 leading-300 text-muted-foreground">
            <ShieldCheck className="mb-200 icon-size-300 text-primary" aria-hidden="true" />
            <p className="font-semibold text-foreground">Acceso protegido</p>
            <p className="mt-100">Consulta de solo lectura sobre el modelo semántico.</p>
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-300 border-b border-border bg-card px-600 py-400 lg:px-800">
          <div className="flex items-center gap-200 text-200 text-muted-foreground"><span className="h-200 w-200 rounded-full bg-primary" />APPLUS / CONTROL DE DATOS</div>
          <div className="flex items-center gap-400">
            <a className="inline-flex items-center gap-200 text-200 font-medium hover:text-primary" href="https://app.powerbi.com/groups/d3ae61fa-972c-4ece-98c8-758551b230a1/reports/28e70c34-c5d6-4acd-a5f8-c720c1a524ba" target="_blank" rel="noopener noreferrer">
              Informe original<ArrowUpRight className="icon-size-200" aria-hidden="true" />
            </a>
            <button className="rounded-lg border border-border p-200 hover:bg-accent" type="button" onClick={toggleTheme} aria-label={isDark ? 'Activar tema claro' : 'Activar tema oscuro'}>
              {isDark ? <Sun className="icon-size-300" /> : <Moon className="icon-size-300" />}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-dashboard space-y-600 p-400 sm:p-600 lg:p-800">
          <div>
            <p className="mb-200 text-200 font-semibold uppercase tracking-widest text-primary">Trazabilidad · Conciliación · Calidad</p>
            <h1 className="font-heading text-hero-800 leading-hero-800 font-semibold tracking-tight">Control SILVER · GOLD · CRM</h1>
            <p className="mt-200 text-300 leading-400 text-muted-foreground">Compara oportunidades y volumen entre las extracciones de origen y las capas de datos.</p>
          </div>
          <section aria-label={pages.find((item) => item.id === page)?.label} className="space-y-600">
            <div className="flex flex-wrap items-end justify-between gap-400">
              <div>
                <h2 className="font-heading text-600 font-semibold">{pages.find((item) => item.id === page)?.label}</h2>
                <p className="mt-100 text-300 text-muted-foreground">{page === 'crm' ? 'Fecha de oportunidad desde el 01/01/2026' : page === 'labs' ? 'Fecha de creación desde el 01/01/2026' : 'Tablas de duplicados del modelo original'}</p>
              </div>
              <button type="button" onClick={() => setRevision((value) => value + 1)} className="inline-flex items-center gap-200 rounded-lg border border-border bg-card px-400 py-300 text-300 font-semibold hover:bg-accent"><RefreshCw className="icon-size-200" aria-hidden="true" />Actualizar datos</button>
            </div>
            <ControlDashboard key={`${page}-${revision}`} page={page} />
          </section>
          <footer className="border-t border-border pt-400 text-200 leading-300 text-muted-foreground">Fuente: Control_SILVER_GOLD_CRM · «Actualizar datos» vuelve a consultar el modelo; no actualiza las extracciones ni los lakehouses.</footer>
        </main>
      </div>
    </div>
  );
}
