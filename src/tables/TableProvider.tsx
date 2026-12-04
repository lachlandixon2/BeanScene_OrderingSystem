import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

import { Table } from '../types/api';

type TableContextValue = {
  selectedTable: Table | null;
  selectTable: (table: Table | null) => void;
};

const TableContext = createContext<TableContextValue | null>(null);

export function TableProvider({ children }: { children: ReactNode }) {
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);

  const value = useMemo<TableContextValue>(() => ({
    selectedTable,
    selectTable: setSelectedTable,
  }), [selectedTable]);

  return (
    <TableContext.Provider value={value}>
      {children}
    </TableContext.Provider>
  );
}

export function useTableSelection() {
  const context = useContext(TableContext);
  if (!context) {
    throw new Error('useTableSelection must be used within TableProvider');
  }
  return context;
}
