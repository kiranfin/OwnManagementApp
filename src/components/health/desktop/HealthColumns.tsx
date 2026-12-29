import { ReactNode } from "react";

/** Page width from which the diary has a second column for water and the other trackers. */
const CSS = `
  [data-health-page] { container: health / inline-size; }
  [data-health] { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; }
  [data-health] > div { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  @container health (min-width: 700px) {
    [data-health] { grid-template-columns: minmax(0, 1.55fr) minmax(300px, 1fr); }
  }
`;

export function HealthColumns({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div data-health-page="">
      <style>{CSS}</style>
      <div data-health="">
        <div>{main}</div>
        <div>{side}</div>
      </div>
    </div>
  );
}
