import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { VersionProperty } from '@/api/versions';
import { ConfigPanel } from '@/components/configuration/config-panel';

const properties: VersionProperty[] = [
  {
    name: 'title',
    label: 'Title',
    kind: 'string',
    schema: { maxLength: 10 },
    defaultValue: 'Hello',
    isRequired: true,
  },
  {
    name: 'size',
    label: 'Size',
    kind: 'select',
    schema: { options: ['sm', 'lg'] },
    defaultValue: 'sm',
    isRequired: false,
  },
  {
    name: 'style',
    label: 'Style',
    kind: 'object',
    schema: null,
    defaultValue: { padding: 4 },
    isRequired: false,
  },
];

describe('ConfigPanel', () => {
  it('reports the defaults, then every valid change', async () => {
    const onChange = vi.fn();
    render(<ConfigPanel properties={properties} onChange={onChange} />);
    expect(onChange).toHaveBeenLastCalledWith({
      title: 'Hello',
      size: 'sm',
      style: { padding: 4 },
    });

    await userEvent.selectOptions(screen.getByLabelText('Size'), 'lg');
    expect(onChange).toHaveBeenLastCalledWith({
      title: 'Hello',
      size: 'lg',
      style: { padding: 4 },
    });
  });

  it('keeps the last valid value while JSON text is invalid', async () => {
    const onChange = vi.fn();
    render(<ConfigPanel properties={properties} onChange={onChange} />);
    const style = screen.getByLabelText('Style');

    fireEvent.change(style, { target: { value: '{"padding": ' } });
    expect(await screen.findByText(/Enter valid JSON/)).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ style: { padding: 4 } }));

    fireEvent.change(style, { target: { value: '{"padding": 8}' } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ style: { padding: 8 } }));
  });

  it('does not report a value that breaks the schema, and Reset restores the defaults', async () => {
    const onChange = vi.fn();
    render(<ConfigPanel properties={properties} onChange={onChange} />);
    const title = screen.getByLabelText('Title');

    await userEvent.clear(title);
    expect(await screen.findByText('Required.')).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalledWith(expect.objectContaining({ title: '' }));

    await userEvent.click(screen.getByRole('button', { name: /Reset/ }));
    expect(screen.getByLabelText('Title')).toHaveValue('Hello');
  });

  it('offers export only with a source', () => {
    const { rerender } = render(<ConfigPanel properties={properties} onChange={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /Copy JSX/ })).not.toBeInTheDocument();
    rerender(
      <ConfigPanel
        properties={properties}
        onChange={vi.fn()}
        source={{ asset: 'card', version: '1.0.0', name: 'Card' }}
      />
    );
    expect(screen.getByRole('button', { name: /Download JSON/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Copy JSX/ })).toBeEnabled();
  });
});
