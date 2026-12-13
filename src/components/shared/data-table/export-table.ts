import type { Api, Config } from 'datatables.net';
import type { ColumnDef, ExportFormat } from './data-table.types';
import { DT } from './dt-lib';
import { cellText } from './table-text';

const BUTTON: Record<ExportFormat, string> = {
  csv: 'csvHtml5',
  excel: 'excelHtml5',
  pdf: 'pdfHtml5',
};

let excelReady: Promise<void> | null = null;
let pdfReady: Promise<void> | null = null;

// JSZip (Excel) and pdfmake (PDF) are big: loaded on the first export of that kind, never up front.
const loadExcel = () =>
  (excelReady ??= import('jszip').then(({ default: JSZip }) => {
    DT.Buttons.jszip(JSZip);
  }));

const loadPdf = () =>
  (pdfReady ??= Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ]).then(([{ default: pdfMake }, { default: vfs }]) => {
    pdfMake.addVirtualFileSystem(vfs);
    DT.Buttons.pdfMake(pdfMake);
  }));

/**
 * Exports `rows` with DataTables Buttons. A short-lived, off-screen DataTable holds exactly the rows to
 * export (the selection across pages, or the rows shown), so the visible table is never redrawn.
 */
export const exportRows = async <T>(
  format: ExportFormat,
  rows: T[],
  columns: ColumnDef<T>[],
  fileName: string,
  title?: string
) => {
  if (format === 'excel') await loadExcel();
  if (format === 'pdf') await loadPdf();
  const included = columns.filter((c) => c.exportable !== false);
  const host = document.createElement('div');
  host.hidden = true;
  const table = document.createElement('table');
  host.appendChild(table);
  document.body.appendChild(host);
  let api: Api | null = null;
  try {
    const config: Config = {
      data: rows.map((row) => included.map((c) => cellText(row, c))),
      columns: included.map((c) => ({ title: c.label })),
      paging: false,
      searching: false,
      ordering: false,
      info: false,
      layout: { topStart: null, topEnd: null, bottomStart: null, bottomEnd: null },
    };
    api = new DT(table, config);
    new DT.Buttons(api, {
      buttons: [
        {
          extend: BUTTON[format],
          name: format,
          filename: fileName,
          title: title ?? fileName,
          ...(format === 'pdf'
            ? { orientation: included.length > 5 ? 'landscape' : 'portrait' }
            : {}),
        },
      ],
    });
    await Promise.resolve(api.button(`${format}:name`).trigger());
  } finally {
    // PDF and Excel build their file asynchronously; give them a moment before the table goes away.
    window.setTimeout(() => {
      api?.destroy();
      host.remove();
    }, 1500);
  }
};
