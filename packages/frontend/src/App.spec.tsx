//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

vi.mock('./components/control-dashboard', () => ({
  ControlDashboard: ({ page }: { page: string }) => <p>Vista {page}</p>,
}));

import App from '@/App';

describe('App', () => {
  it('opens the CRM and CIS comparison by default', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Control SILVER · GOLD · CRM');
    expect(screen.getByText('Vista crm')).toBeVisible();
    expect(screen.getByRole('button', { name: 'CRM y CIS' })).toHaveAttribute('aria-current', 'page');
  });

  it('navigates between the visible PBIP pages without exposing duplicates', () => {
    render(<App />);
    expect(screen.queryByRole('button', { name: 'Duplicados LABS' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'LABS' }));
    expect(screen.getByText('Vista labs')).toBeVisible();
    expect(screen.getByText('Fecha de creación desde el 01/01/2026')).toBeVisible();
    expect(screen.queryByText('Vista duplicates')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'CRM y CIS' }));
    expect(screen.getByText('Vista crm')).toBeVisible();
    expect(screen.queryByText('Fecha de creación desde el 01/01/2026')).toBeNull();
  });

  it('shows the locally bundled official Applus logo', () => {
    render(<App />);
    expect(screen.getByRole('img', { name: 'Applus+' })).toHaveAttribute('src', '/applus-logo.svg');
  });

  it('remounts the active comparison when refreshing without changing the page', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'LABS' }));
    const previous = screen.getByText('Vista labs');
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar datos' }));
    expect(previous).not.toBeInTheDocument();
    expect(screen.getByText('Vista labs')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Informe original' })).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
