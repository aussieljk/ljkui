import * as React from 'react';
import { cn } from '../lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

export interface DataTableColumn<Row> {
  key: string;
  header: React.ReactNode;
  cell: (row: Row) => React.ReactNode;
  align?: 'start' | 'end';
  className?: string;
}

export interface DataTableProps<Row> {
  /** Names the table for a screen reader. */
  label: string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => React.Key;
  /** What shows in place of the table when there are no rows. */
  empty?: React.ReactNode;
}

/** A dense table. Its first and last columns line up with the edges of the panel around it. */
export function DataTable<Row>({
  label,
  columns,
  rows,
  rowKey,
  empty = null,
}: DataTableProps<Row>): React.ReactElement {
  if (rows.length === 0) return <>{empty}</>;
  const cell = (column: DataTableColumn<Row>) =>
    cn('first:ps-0 last:pe-0', column.align === 'end' && 'text-end tabular-nums', column.className);
  return (
    <Table aria-label={label}>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead className={cell(column)} key={column.key}>
              {column.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={rowKey(row)}>
            {columns.map((column) => (
              <TableCell className={cell(column)} key={column.key}>
                {column.cell(row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
