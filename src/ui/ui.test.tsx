import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { FileText, Search } from 'lucide-react';
import { Badge, Button, Chip, Chips, Nav, NavGroup, NavItem, Panel, Row, SearchField, Stepper, Switch, Table, TextField, Toast } from '.';
import { GalleryPage } from './GalleryPage';

describe('the design system components', () => {
  it('draw his classes', () => {
    render(<><Button primary>Save</Button><Button>Cancel</Button><Badge kind="bad">Overdue</Badge></>);
    expect(screen.getByRole('button', { name: 'Save' }).className).toBe('oc-btn oc-btn--primary');
    expect(screen.getByRole('button', { name: 'Cancel' }).className).toBe('oc-btn');
    expect(screen.getByText('Overdue').className).toBe('oc-badge oc-badge--bad');
  });

  it('give a chip, a switch and a tab their state to screen readers', async () => {
    const choose = vi.fn();
    const change = vi.fn();
    render(<><Chips label="Quick filters"><Chip on onClick={choose}>All</Chip><Chip onClick={choose}>Upcoming</Chip></Chips><Switch label="Show on the website" on={false} onChange={change} /></>);
    expect(screen.getByRole('button', { name: 'All' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'All' }).className).toContain('oc-chip--on');
    await userEvent.click(screen.getByRole('button', { name: 'Show on the website' }));
    expect(change).toHaveBeenCalledWith(true);
  });

  it('show a field\'s label always and its error under it, tied to the input', () => {
    render(<><TextField label="Email" required error="Add the rest of the address." /><SearchField label="Search classes" icon={Search} /></>);
    const email = screen.getByLabelText(/^Email/);
    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(email.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Add the rest of the address.');
    expect(screen.getByRole('searchbox', { name: 'Search classes' }).className).toBe('oc-input');
  });

  it('open a table row with Enter, and mark the open one', async () => {
    const open = vi.fn();
    render(<Table label="Classes" head={['Class']}><Row onOpen={open} selected><td>Barista Basics</td></Row></Table>);
    const row = screen.getByText('Barista Basics').closest('tr')!;
    expect(row.className).toBe('oc-row oc-row--selected');
    row.focus();
    await userEvent.keyboard('{Enter}');
    expect(open).toHaveBeenCalled();
  });

  it('name a panel by its title, with tabs as tabs', () => {
    render(<Panel title="Entry to Care" code="CARE-1" tabs={[{ key: 'overview', title: 'Overview' }, { key: 'students', title: 'Students' }]} tab="overview"><p>Body</p></Panel>);
    const panel = screen.getByRole('region', { name: 'Entry to Care' });
    expect(within(panel).getByRole('tab', { name: 'Overview' }).getAttribute('aria-selected')).toBe('true');
    expect(within(panel).getByRole('tabpanel').textContent).toBe('Body');
  });

  it('mark the current page and step, and announce a toast', () => {
    render(<MemoryRouter initialEntries={['/list/invoices']}>
      <Nav label="Main"><NavGroup title="Money"><NavItem to="/list/invoices" icon={FileText} count="20">Invoices</NavItem></NavGroup></Nav>
      <Stepper label="Front desk steps" current="classes" onStep={() => undefined} steps={[{ key: 'student', title: 'Student', done: true }, { key: 'classes', title: 'Classes' }]} />
      <Toast>Tutor assigned</Toast>
    </MemoryRouter>);
    expect(screen.getByRole('link', { name: /Invoices/ }).getAttribute('aria-current')).toBe('page');
    expect(within(screen.getByRole('group', { name: 'Money' })).getByLabelText('20 to look at')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Classes/ }).getAttribute('aria-current')).toBe('step');
    expect(screen.getByRole('status').textContent).toBe('Tutor assigned');
  });

  it('are all on the components page', () => {
    render(<MemoryRouter initialEntries={['/design']}><GalleryPage /></MemoryRouter>);
    for (const name of ['Button', 'Badge', 'Chip', 'Text field', 'Search', 'Switch', 'Toast']) expect(screen.getByRole('heading', { name })).toBeTruthy();
    expect(screen.getByRole('table', { name: 'Classes' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Example menu' })).toBeTruthy();
  });
});
