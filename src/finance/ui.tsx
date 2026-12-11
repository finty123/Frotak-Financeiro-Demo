import { useRef, useState, type ReactNode, type FormEvent } from "react";
import {
  RiAddLine,
  RiArrowRightUpLine,
  RiDownloadLine,
  RiSearchLine,
  RiWallet3Line,
} from "@remixicon/react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Field, Input, Select, Textarea } from "@/components/ui/Fields";
import { Modal } from "@/components/ui/Overlay";
import { DataTable } from "@/components/ui/DataTable";
import type { TableColumn } from "@/types";
import { periods, money, type Period } from "./model";
import { saveFile } from "./form-utils";

export { Button, Field, Input, Select, Textarea };
export { FilterBar } from "@/components/ui/FilterBar";
export { PageHeader } from "@/components/ui/PageHeader";
export function Section({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader title={title} description={description} action={actions} />
      <CardBody>{children}</CardBody>
    </Card>
  );
}
export function Grid({ children }: { children: ReactNode }) {
  return <div className="fin-grid">{children}</div>;
}
export function Metrics({
  items,
}: {
  items: { label: string; value: string; detail?: string; to?: string }[];
}) {
  return (
    <div className="fin-metrics" data-count={items.length}>
      {items.map((item, i) => (
        <article
          key={item.label}
          className={"q-card fin-metric " + (i === 0 ? "q-highlight" : "")}
        >
          <div className="fin-metric-label">
            <span>{item.label}</span>
            {item.to ? (
              <Link
                to={item.to}
                className="q-icon"
                aria-label={"Abrir " + item.label}
              >
                <RiArrowRightUpLine />
              </Link>
            ) : (
              <span className="fin-metric-icon">
                <RiWallet3Line />
              </span>
            )}
          </div>
          <strong>{item.value}</strong>
          {item.detail && <small>{item.detail}</small>}
        </article>
      ))}
    </div>
  );
}
export function Status({ value }: { value: string }) {
  const tone = [
    "Quitado",
    "Paga",
    "Ativa",
    "Ativo",
    "Processado",
    "Aprovada",
    "Lançada",
  ].includes(value)
    ? "green"
    : ["Vencido", "Falha", "Cancelado", "Cancelada"].includes(value)
      ? "red"
      : ["Requer revisão", "Parcial", "Pendente", "Pausada"].includes(value)
        ? "amber"
        : "";
  return (
    <span className={"fin-status " + tone}>
      <i />
      {value}
    </span>
  );
}
export function Segments({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className="q-segments fin-segments" aria-label={label}>
      {options.map((item) => (
        <button
          type="button"
          key={item}
          aria-pressed={item === value}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
export function Search({
  value,
  onChange,
  label = "Buscar",
}: {
  value: string;
  onChange: (s: string) => void;
  label?: string;
}) {
  return (
    <Field label={label}>
      <Input
        placeholder="Digite para pesquisar…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="fin-search"
      />
    </Field>
  );
}
export function PeriodPicker({
  value,
  onChange,
}: {
  value: Period;
  onChange: (p: Period) => void;
}) {
  const startInput = useRef<HTMLInputElement>(null);
  const preset = Object.entries(periods).find(
    ([, dates]) => dates.start === value.start && dates.end === value.end,
  )?.[0];
  const selection = value.custom
    ? "Personalizado"
    : preset || (value.start || value.end ? "Personalizado" : "Todos");
  return (
    <>
      <Choice
        label="Período"
        value={selection}
        all={null}
        options={[
          ...Object.keys(periods).map((key) => ({ id: key, name: key })),
          { id: "Personalizado", name: "Personalizado" },
          { id: "Todos", name: "Todas as datas" },
        ]}
        onChange={(key) => {
          if (key === "Todos") onChange({ start: "", end: "" });
          else if (key === "Personalizado") {
            onChange({ ...value, custom: true });
            startInput.current?.focus();
          } else onChange(periods[key as keyof typeof periods]);
        }}
      />
      <Field label="Data inicial">
        <Input
          ref={startInput}
          type="date"
          value={value.start}
          onChange={(e) => {
            const start = e.target.value;
            onChange({
              start,
              end: start && value.end && start > value.end ? start : value.end,
              custom: true,
            });
          }}
        />
      </Field>
      <Field label="Data final">
        <Input
          type="date"
          value={value.end}
          onChange={(e) => {
            const end = e.target.value;
            onChange({
              start:
                end && value.start && end < value.start ? end : value.start,
              end,
              custom: true,
            });
          }}
        />
      </Field>
    </>
  );
}
export function CompetenceFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (competence: string) => void;
}) {
  return (
    <Field label="Competência">
      <Input
        type="month"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export function Choice({
  label,
  name,
  value,
  initial,
  onChange,
  options,
  required = false,
  all = "Selecione",
}: {
  label: string;
  name?: string;
  value?: string;
  initial?: string;
  onChange?: (s: string) => void;
  options: { id: string; name: string }[];
  required?: boolean;
  all?: string | null;
}) {
  return (
    <Field label={label}>
      <Select
        aria-label={label}
        name={name}
        value={value}
        defaultValue={initial}
        onChange={(e) => onChange?.(e.target.value)}
        required={required}
      >
        {all !== null && <option value="">{all}</option>}
        {options.map((item) => (
          <option value={item.id} key={item.id}>
            {item.name}
          </option>
        ))}
      </Select>
    </Field>
  );
}
export function Text({
  label,
  name,
  initial,
  type = "text",
  required = false,
  min,
  max,
}: {
  label: string;
  name: string;
  initial?: string | number;
  type?: string;
  required?: boolean;
  min?: number;
  max?: number;
}) {
  return (
    <Field label={label}>
      <Input
        name={name}
        defaultValue={initial}
        type={type}
        min={min}
        max={max}
        step={type === "number" ? "0.01" : undefined}
        required={required}
      />
    </Field>
  );
}
export function Notes({ initial }: { initial?: string }) {
  return (
    <Field label="Observações">
      <Textarea name="notes" defaultValue={initial} rows={3} />
    </Field>
  );
}
export function FormDialog({
  title,
  description,
  children,
  onClose,
  onSave,
  action = "Salvar",
  wide = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  onSave: (data: FormData) => void;
  action?: string;
  wide?: boolean;
}) {
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    try {
      onSave(new FormData(event.currentTarget));
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao salvar.");
    }
  }
  return (
    <Modal
      wide={wide}
      open
      onOpenChange={(value) => !value && onClose()}
      title={title}
      description={description}
    >
      <form onSubmit={submit} className="fin-form">
        {children}
        {error && (
          <p role="alert" className="fin-error">
            {error}
          </p>
        )}
        <div className="fin-actions">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit">
            {action}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
export function Add({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <Button variant="primary" onClick={onClick}>
      <RiAddLine className="size-4" />
      {children}
    </Button>
  );
}
export function Open({
  onClick,
  label = "Abrir",
}: {
  onClick: () => void;
  label?: string;
}) {
  return (
    <Button size="sm" variant="ghost" onClick={onClick}>
      {label}
      <RiArrowRightUpLine className="size-4" />
    </Button>
  );
}
export function List<T extends { id: string }>({
  rows,
  columns,
}: {
  rows: T[];
  columns: TableColumn<T>[];
}) {
  return (
    <DataTable
      data={rows}
      columns={columns}
      rowKey="id"
      initialPageSize={8}
      emptyTitle="Nenhum registro neste recorte"
    />
  );
}
type ExportRow = Record<string, string | number>;
function csvCell(value: string | number) {
  const text = String(value);
  return (
    '"' +
    (typeof value === "string" && /^[=+@\-\t\r]/.test(text) ? "'" : "") +
    text.replaceAll('"', '""') +
    '"'
  );
}
export function CSV({ name, rows }: { name: string; rows: ExportRow[] }) {
  return (
    <Button
      disabled={!rows.length}
      onClick={() => {
        const keys = Object.keys(rows[0]);
        saveFile(
          name + ".csv",
          new Blob(
            [
              "\uFEFF" +
                [
                  keys.map(csvCell).join(";"),
                  ...rows.map((row) =>
                    keys.map((key) => csvCell(row[key])).join(";"),
                  ),
                ].join("\r\n"),
            ],
            { type: "text/csv;charset=utf-8" },
          ),
        );
      }}
    >
      <RiDownloadLine className="size-4" />
      CSV
    </Button>
  );
}
export function Amount({ value }: { value: number }) {
  return (
    <span className={"tabular " + (value < 0 ? "fin-negative" : "")}>
      {money(value)}
    </span>
  );
}
export function SearchIcon() {
  return <RiSearchLine className="size-4" />;
}
