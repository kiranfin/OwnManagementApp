import { PropsWithChildren, ReactNode } from "react";
import type { CellSize } from "./widgetPlacement";

/** Page width from which Heute has two columns, and from which the left one gets clearly wider. */
const TWO_COLUMNS_FROM = 640;
const WIDE_COLUMNS_FROM = 900;

/**
 * In one column the two columns do not take part in the layout (`display: contents`), so `order` can put weather, travel and
 * the todo calendar first and the widgets below them in their saved order. Widgets without data leave their cell empty.
 */
const CSS = `
  [data-today-page] { container: today / inline-size; }
  [data-today] { display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start; }
  [data-column] { display: contents; }
  [data-cell] { display: flex; flex-direction: column; flex: 1 1 100%; min-width: 0; }
  [data-cell="half"], [data-cell="photo"] { flex-basis: calc(50% - 8px); min-width: 220px; }
  [data-cell="photo"] { max-width: 460px; }
  [data-cell="tile"] { flex-basis: 40%; }
  [data-cell]:empty { display: none; }
  [data-cell] > * { flex: 1 0 auto !important; }
  @container today (min-width: ${TWO_COLUMNS_FROM}px) {
    [data-today] { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(250px, 1fr); }
    [data-column] { display: flex; flex-wrap: wrap; gap: 16px; align-content: flex-start; min-width: 0; }
  }
  @container today (min-width: ${WIDE_COLUMNS_FROM}px) {
    [data-today] { grid-template-columns: minmax(0, 1.9fr) minmax(280px, 1fr); }
  }
`;

/** The two columns of Heute in the Windows app, one in a narrow page. */
export function TodayColumns({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div data-today-page="">
      <style>{CSS}</style>
      <div data-today="">
        <div data-column="main">{main}</div>
        <div data-column="side">{side}</div>
      </div>
    </div>
  );
}

/** One widget in a column. `order` only matters in one column, or among the widgets of the same column. */
export function TodayCell({ children, order, size = "full" }: PropsWithChildren<{ order: number; size?: CellSize }>) {
  return (
    <div data-cell={size} style={{ order }}>
      {children}
    </div>
  );
}
