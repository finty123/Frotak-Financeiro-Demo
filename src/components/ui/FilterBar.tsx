import {
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiFilter3Line,
  RiRefreshLine,
} from "@remixicon/react";
import { useId, useState, type ReactNode } from "react";
import { Button } from "./Button";

export function FilterBar({
  children,
  onApply,
  onReset,
  resultCount,
  collapsible = true,
}: {
  children: ReactNode;
  onApply?: () => void;
  onReset?: () => void;
  resultCount?: number;
  collapsible?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return (
    <section
      className="panel fv-filter overflow-hidden"
      aria-labelledby={id + "-title"}
    >
      <div className="fv-filter-header flex items-center justify-between border-b border-stroke-soft-200">
        <div className="flex items-center gap-2 text-xs font-semibold text-text-sub-600">
          <RiFilter3Line className="size-4" aria-hidden="true" />
          <h2 id={id + "-title"}>Filtros</h2>
          {resultCount !== undefined && (
            <span
              className="rounded-full px-2 py-0.5 text-[10px]"
              role="status"
            >
              {resultCount} {resultCount === 1 ? "resultado" : "resultados"}
            </span>
          )}
        </div>
        {collapsible && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-expanded={expanded}
            aria-controls={id}
            aria-label={expanded ? "Recolher filtros" : "Expandir filtros"}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? (
              <RiArrowUpSLine className="size-5" aria-hidden="true" />
            ) : (
              <RiArrowDownSLine className="size-5" aria-hidden="true" />
            )}
          </Button>
        )}
      </div>
      <div id={id} hidden={collapsible && !expanded}>
        <div className="fv-filter-body flex flex-col gap-3 xl:flex-row xl:items-end">
          <div className="fv-filter-fields grid min-w-0 flex-1 grid-cols-1">
            {children}
          </div>
          {(onReset || onApply) && (
            <div className="fv-filter-actions flex shrink-0 gap-2">
              {onReset && (
                <Button type="button" variant="ghost" onClick={onReset}>
                  <RiRefreshLine className="size-4" aria-hidden="true" />{" "}
                  Redefinir
                </Button>
              )}
              {onApply && (
                <Button type="button" variant="primary" onClick={onApply}>
                  <RiFilter3Line className="size-4" aria-hidden="true" />{" "}
                  Filtrar
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
