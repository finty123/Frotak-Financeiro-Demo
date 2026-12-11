import { RiFilter3Line, RiRefreshLine } from "@remixicon/react";
import type { ReactNode } from "react";
import { Button } from "./Button";

export type FilterBarProps = {
  children: ReactNode;
  onReset: () => void;
  resultCount: number;
};

export function FilterButton({
  controls,
  expanded,
  onClick,
  label = "Filtros",
  activeCount = 0,
}: {
  controls: string;
  expanded: boolean;
  onClick: () => void;
  label?: string;
  activeCount?: number;
}) {
  return (
    <Button
      type="button"
      className="fv-filter-trigger"
      aria-label={label}
      aria-controls={controls}
      aria-expanded={expanded}
      onClick={onClick}
    >
      <RiFilter3Line className="size-4" aria-hidden="true" /> Filtros
      {activeCount > 0 && (
        <span className="fv-filter-count">{activeCount}</span>
      )}
    </Button>
  );
}

export function FilterBar({
  id,
  expanded,
  children,
  onReset,
  resultCount,
}: FilterBarProps & { id: string; expanded: boolean }) {
  return (
    <section
      id={id}
      hidden={!expanded}
      className="panel fv-filter overflow-hidden"
      aria-label="Filtros"
    >
      <div className="fv-filter-body flex flex-col gap-3 xl:flex-row xl:items-end">
        <div className="fv-filter-fields grid min-w-0 flex-1 grid-cols-1">
          {children}
        </div>
        <div className="fv-filter-actions flex shrink-0 flex-wrap items-center gap-2">
          <span className="fv-filter-results" role="status">
            {resultCount} {resultCount === 1 ? "resultado" : "resultados"}
          </span>
          <Button type="button" size="sm" variant="ghost" onClick={onReset}>
            <RiRefreshLine className="size-4" aria-hidden="true" /> Redefinir
          </Button>
        </div>
      </div>
    </section>
  );
}
