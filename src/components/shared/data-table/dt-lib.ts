import DT from 'datatables.net';
import 'datatables.net-buttons';
import DataTableReact from 'datatables.net-react';

// DataTables 3 (no jQuery) + Buttons (CSV, Excel, PDF), registered once for the React wrapper.
// No DataTables stylesheet: the table is styled with the theme tokens in src/index.css.
// `use` here is the wrapper's library setter, not a React hook.
const setLibrary = DataTableReact.use;
setLibrary(DT);

export { DT, DataTableReact };
