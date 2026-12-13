import { configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import DataTable, { standardRowActions, type ColumnDef } from '@/components/shared/data-table';
import { Toaster } from '@/components/ui/sonner';

// DataTables redraws after React commits; give slow CI machines more than the 1 s default.
configure({ asyncUtilTimeout: 3000 });

type Fruit = { id: string; name: string; colour: string; stock: number };

const FRUITS: Fruit[] = Array.from({ length: 23 }, (_, i) => ({
  id: `f${i + 1}`,
  name: `Fruit ${String(i + 1).padStart(2, '0')}`,
  colour: i % 2 ? 'Red' : 'Green',
  stock: i * 3,
}));

const COLUMNS: ColumnDef<Fruit>[] = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'colour', label: 'Colour', filterable: true, filterOptions: ['Green', 'Red'] },
  { key: 'stock', label: 'Stock', sortable: true },
];

const bodyRows = () => screen.getAllByRole('row').slice(1);

// Inside the DataTables-managed DOM the tests use fireEvent: DataTables redefines `relatedTarget` on events
// it delegates, which user-event's synthetic events in jsdom don't allow. Real browsers are unaffected.
const sortBy = (header: HTMLElement) => fireEvent.click(header);

describe('DataTable (client mode)', () => {
  it('shows 10 rows per page by default and pages with the jump box', async () => {
    render(<DataTable data={FRUITS} columns={COLUMNS} caption="Fruit" />);
    await waitFor(() => expect(bodyRows()).toHaveLength(10));
    expect(screen.getByText('Showing 1–10 of 23')).toBeInTheDocument();

    const box = screen.getByRole('textbox', { name: /Page number/ });
    await userEvent.clear(box);
    await userEvent.type(box, '9{Enter}');
    await waitFor(() => expect(screen.getByText('Showing 21–23 of 23')).toBeInTheDocument());
    expect(bodyRows()).toHaveLength(3);
  });

  it('changes rows per page', async () => {
    render(<DataTable data={FRUITS} columns={COLUMNS} />);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Rows' }), '30');
    await waitFor(() => expect(bodyRows()).toHaveLength(23));
  });

  it('sorts from the header: asc, desc, then the original order', async () => {
    render(<DataTable data={FRUITS} columns={COLUMNS} />);
    const header = await screen.findByRole('columnheader', { name: /Name/ });
    sortBy(header);
    sortBy(header);
    await waitFor(() => expect(bodyRows()[0]).toHaveTextContent('Fruit 23'));
    sortBy(header);
    await waitFor(() => expect(bodyRows()[0]).toHaveTextContent('Fruit 01'));
  });

  it('filters from the header without sorting the column', async () => {
    render(<DataTable data={FRUITS} columns={COLUMNS} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Filter Colour' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Red' }));
    await waitFor(() => expect(screen.getByText('Showing 1–10 of 11')).toBeInTheDocument());
    expect(screen.getByRole('columnheader', { name: /Colour/ })).not.toHaveAttribute('aria-sort');
  });

  it('selects rows for a bulk action and keeps the selection across pages', async () => {
    const archive = vi.fn();
    render(
      <DataTable
        data={FRUITS}
        columns={COLUMNS}
        selectable
        bulkActions={[{ label: 'Archive', onClick: archive }]}
      />
    );
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Select all rows on this page' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(bodyRows()[0]).toHaveTextContent('Fruit 11'));
    fireEvent.click(within(bodyRows()[0]).getByRole('checkbox', { name: 'Select row' }));

    const bar = screen.getByRole('region', { name: 'Bulk actions' });
    expect(within(bar).getByText('11 selected')).toBeInTheDocument();
    await userEvent.click(within(bar).getByRole('button', { name: 'Archive' }));
    expect(archive).toHaveBeenCalledWith(expect.arrayContaining([FRUITS[0], FRUITS[10]]));
  });

  it('runs row actions and switches to the card view', async () => {
    const onView = vi.fn();
    render(
      <DataTable
        data={FRUITS}
        columns={COLUMNS}
        rowActions={standardRowActions<Fruit>({ onView })}
        renderCard={(fruit) => <p>{fruit.name} card</p>}
      />
    );
    fireEvent.click((await screen.findAllByRole('button', { name: 'View' }))[0]);
    expect(onView).toHaveBeenCalledWith(FRUITS[0]);

    await userEvent.click(screen.getByRole('button', { name: 'Card view' }));
    expect(screen.getByText('Fruit 01 card')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows the empty message inside the table', async () => {
    render(<DataTable data={[]} columns={COLUMNS} emptyMessage="No fruit yet." />);
    expect(await screen.findByText('No fruit yet.')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });
});

describe('DataTable (controlled server mode)', () => {
  it('reports sort and page changes instead of sorting the page itself', async () => {
    const onSortChange = vi.fn();
    const onPageChange = vi.fn();
    render(
      <DataTable
        data={FRUITS.slice(0, 10)}
        columns={COLUMNS}
        page={1}
        pageSize={10}
        totalCount={23}
        onPageChange={onPageChange}
        onPageSizeChange={vi.fn()}
        sort={{ field: undefined, direction: 'asc' }}
        onSortChange={onSortChange}
        serverSearch
        setSearchTerm={vi.fn()}
        searchTerm=""
      />
    );
    sortBy(await screen.findByRole('columnheader', { name: /Stock/ }));
    await waitFor(() =>
      expect(onSortChange).toHaveBeenCalledWith({ field: 'stock', direction: 'asc' })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Last page' }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('centres a loading indicator inside the table on the first load', async () => {
    render(
      <DataTable
        data={[]}
        columns={COLUMNS}
        isLoading
        page={1}
        totalCount={0}
        onPageChange={vi.fn()}
      />
    );
    expect(await screen.findByRole('status')).toHaveTextContent('Loading…');
    expect(screen.getByRole('table')).toBeInTheDocument();
  });
});

describe('toasts', () => {
  it('confirms an export', async () => {
    render(
      <>
        <DataTable data={FRUITS} columns={COLUMNS} exportFormats={['csv']} caption="Fruit" />
        <Toaster />
      </>
    );
    URL.createObjectURL = vi.fn(() => 'blob:fruit');
    URL.revokeObjectURL = vi.fn();
    await userEvent.click(screen.getByRole('button', { name: 'Export' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'CSV' }));
    expect(await screen.findByText('Exported 23 rows as CSV')).toBeInTheDocument();
  });
});
