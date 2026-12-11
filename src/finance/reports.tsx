import { useId, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  RiArrowRightUpLine,
  RiCalendarLine,
  RiDownloadLine,
} from "@remixicon/react";
import {
  Area,
  Bar,
  ComposedChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Drawer } from "@/components/ui/Overlay";
import { QDialog, QIconButton } from "@/components/ui/QorControls";
import { Checkbox } from "@/components/ui/SelectionControls";
import { useFinance } from "./store";
import {
  defaultPeriod,
  periods,
  shift,
  today,
  monthShift,
  within,
  sum,
  money,
  total,
  labelDate,
  nameOf,
  movements,
  pending,
  type State,
  type Period,
  type Title,
  type Allocation,
  type Movement,
} from "./model";
import {
  Amount,
  Button,
  Choice,
  CSV,
  Grid,
  List,
  Metrics,
  Open,
  PageHeader,
  PeriodPicker,
  Search,
  Section,
  Select,
  Segments,
} from "./ui";
import { options } from "./form-utils";
import { TitleDetail, TitleEditor } from "./wallet";

function totalCash(state: State, date: string, account = "") {
  return (
    sum(
      state.accounts
        .filter((a) => (!account || a.id === account) && a.openingDate <= date)
        .map((a) => a.opening),
    ) +
    sum(
      movements(state)
        .filter((m) => m.date <= date && (!account || m.account === account))
        .map((m) => m.amount),
    )
  );
}
function cashProjection(state: State, days: number) {
  const rows = pending(state).filter(
    (p) => p.part.due >= today && p.part.due <= shift(today, days),
  );
  const incoming = sum(
      rows.filter((p) => p.title.direction === "receber").map((p) => p.amount),
    ),
    outgoing = sum(
      rows.filter((p) => p.title.direction === "pagar").map((p) => p.amount),
    );
  return { incoming, outgoing, net: incoming - outgoing };
}
function financialRows(state: State, period: Period, basis: string) {
  const signed: {
    id: string;
    title: Title;
    allocation: Allocation;
    amount: number;
  }[] = [];
  for (const title of state.titles) {
    if (
      title.stage === "draft" ||
      (title.stage === "void" && basis !== "Caixa")
    )
      continue;
    const direction = title.direction === "receber" ? 1 : -1;
    const settlements = title.settlements.flatMap((value) => {
      const original = within(value.date, period) ? [{ value, sign: 1 }] : [];
      const reversal =
        value.reversed && within(value.reversed.date, period)
          ? [{ value, sign: -1 }]
          : [];
      return [...original, ...reversal];
    });
    const principal =
      basis === "Caixa"
        ? sum(settlements.map(({ value, sign }) => value.principal * sign))
        : within(title.competence, period)
          ? total(title)
          : 0;
    const amount = principal * direction;
    const allocation: Allocation[] = title.allocations.length
      ? title.allocations
      : [
          {
            id: title.id,
            amount: total(title),
            category: title.category,
            center: "",
            vehicle: "",
            driver: "",
            product: "",
            freight: "",
          },
        ];
    let remainder = amount;
    allocation.forEach((a, index) => {
      const share =
        index === allocation.length - 1
          ? remainder
          : Math.trunc((amount * a.amount) / total(title));
      remainder -= share;
      if (share) signed.push({ id: a.id, title, allocation: a, amount: share });
    });
    for (const { value, sign } of settlements) {
      const adjustments = [
        { category: "j", amount: value.interest },
        { category: "settlement-penalty", amount: value.penalty },
        {
          category:
            title.direction === "pagar"
              ? "settlement-discount-obtained"
              : "settlement-discount-granted",
          amount: -value.discount,
        },
      ];
      const adjustmentAllocations = value.adjustment
        ? [
            {
              ...allocation[0],
              ...value.adjustment,
              amount: total(title),
              product: "",
              freight: "",
            },
          ]
        : allocation;
      for (const adjustment of adjustments) {
        const amount = adjustment.amount * direction * sign;
        if (!amount) continue;
        let remainder = amount;
        adjustmentAllocations.forEach((item, index) => {
          const share =
            index === adjustmentAllocations.length - 1
              ? remainder
              : Math.trunc((amount * item.amount) / total(title));
          remainder -= share;
          if (share)
            signed.push({
              id:
                value.id +
                "|" +
                sign +
                "|" +
                adjustment.category +
                "|" +
                item.id,
              title,
              allocation: { ...item, category: adjustment.category },
              amount: share,
            });
        });
      }
    }
  }
  return signed;
}
function Chart({
  title,
  data,
  description,
  showBalance = false,
}: {
  title: string;
  description?: string;
  data: { label: string; entradas: number; saidas: number; saldo?: number }[];
  showBalance?: boolean;
}) {
  const [series, setSeries] = useState("Saldo");
  const gradient = useId();
  const balance = showBalance && series === "Saldo";
  return (
    <Section
      title={title}
      description={description}
      actions={
        showBalance && (
          <Segments
            label="Série da evolução diária"
            options={["Saldo", "Entradas e saídas"]}
            value={series}
            onChange={setSeries}
          />
        )
      }
    >
      <div className="fin-legend">
        {balance ? (
          <span>
            <i className="fin-legend-balance" />
            Saldo acumulado
          </span>
        ) : (
          <>
            <span>
              <i />
              Entradas
            </span>
            <span>
              <i />
              Saídas
            </span>
          </>
        )}
      </div>
      {data.length === 0 ? (
        <p className="fin-chart-empty">Nenhum movimento no período.</p>
      ) : (
        <div className="fin-chart">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              margin={{ left: 0, right: balance ? 14 : 4, top: 12, bottom: 0 }}
            >
              {balance && (
                <defs>
                  <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="var(--primary)"
                      stopOpacity={0.22}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--primary)"
                      stopOpacity={0.03}
                    />
                  </linearGradient>
                </defs>
              )}
              <CartesianGrid
                vertical={false}
                stroke="var(--stroke-soft)"
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "var(--text-muted)", fontSize: 10 }}
              />
              <YAxis
                width={balance ? 48 : 56}
                domain={balance ? ["auto", "auto"] : undefined}
                tickFormatter={(value: number) =>
                  new Intl.NumberFormat("pt-BR", {
                    notation: "compact",
                  }).format(value / 100)
                }
                tickLine={false}
                axisLine={false}
                tick={{ fill: "var(--text-muted)", fontSize: 10 }}
              />
              <Tooltip
                formatter={(value: number, key: string) => [
                  money(value),
                  key === "entradas"
                    ? "Entradas"
                    : key === "saidas"
                      ? "Saídas"
                      : "Saldo acumulado",
                ]}
                cursor={{ fill: "var(--surface-subtle)" }}
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--stroke-soft)",
                  borderRadius: 14,
                  color: "var(--text-strong)",
                }}
              />
              {balance ? (
                <Area
                  dataKey="saldo"
                  baseValue="dataMin"
                  dot={data.length === 1}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                  fill={`url(#${gradient})`}
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                />
              ) : (
                <>
                  <Bar
                    dataKey="entradas"
                    isAnimationActive={false}
                    fill="var(--primary)"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={25}
                  />
                  <Bar
                    dataKey="saidas"
                    isAnimationActive={false}
                    fill="var(--fin-chart-neutral)"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={25}
                  />
                </>
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </Section>
  );
}
function CategoryChart({ rows }: { rows: { name: string; amount: number }[] }) {
  const visual = rows.filter((r) => r.amount > 0).slice(0, 6),
    amount = sum(visual.map((r) => r.amount)),
    colors = ["#237b3b", "#82a78a", "#9badaa", "#c7ae79", "#746c85", "#a6b9c2"];
  const stops = visual.map((row, index) => {
    const start =
      (sum(visual.slice(0, index).map((item) => item.amount)) / (amount || 1)) *
      360;
    const end = start + (row.amount / (amount || 1)) * 360;
    return colors[index] + " " + start + "deg " + end + "deg";
  });
  return (
    <Section
      title="Onde estão os custos"
      description="Distribuição por gerencial"
    >
      <div className="fin-distribution">
        <div
          className="fin-donut"
          style={{
            background: stops.length
              ? "conic-gradient(" + stops.join(",") + ")"
              : "var(--stroke-soft)",
          }}
        >
          <div>
            <small>Total exibido</small>
            <strong>{money(amount)}</strong>
          </div>
        </div>
        <dl>
          {visual.map((row, i) => (
            <div key={row.name}>
              <dt>
                <i style={{ background: colors[i] }} />
                {row.name}
              </dt>
              <dd>{money(row.amount)}</dd>
            </div>
          ))}
          {!visual.length && <p>Sem custos no período.</p>}
        </dl>
      </div>
    </Section>
  );
}
export function Overview() {
  const state = useFinance(),
    [period, setPeriod] = useState<Period>(defaultPeriod),
    [periodDraft, setPeriodDraft] = useState<Period | null>(null),
    [creating, setCreating] = useState(false),
    [detail, setDetail] = useState("");
  const periodButton = useRef<HTMLButtonElement>(null);
  const periodTitle =
    (!period.custom &&
      Object.entries(periods).find(
        ([, range]) => range.start === period.start && range.end === period.end,
      )?.[0]) ||
    (period.start && period.end
      ? labelDate(period.start) + " a " + labelDate(period.end)
      : period.start
        ? "Desde " + labelDate(period.start)
        : period.end
          ? "Até " + labelDate(period.end)
          : "Todas as datas");
  function closePeriod() {
    setPeriodDraft(null);
    requestAnimationFrame(() => periodButton.current?.focus());
  }
  const actual = movements(state).filter((m) => within(m.date, period)),
    accrual = financialRows(state, period, "Competência");
  const revenue = sum(
      accrual.filter((row) => row.amount > 0).map((r) => r.amount),
    ),
    cost = sum(accrual.filter((row) => row.amount < 0).map((r) => -r.amount));
  const near = cashProjection(state, 7),
    future = cashProjection(state, 30),
    rows = pending(state);
  const awaiting = state.jobs.filter((j) =>
    ["Falha", "Requer revisão"].includes(j.status),
  ).length;
  const monthly = Array.from({ length: 12 }, (_, i) => {
    const key = monthShift((period.end || today).slice(0, 7), i - 11);
    const data = financialRows(
      state,
      { start: key + "-01", end: key + "-31" },
      "Competência",
    );
    return {
      label: key.slice(5) + "/" + key.slice(2, 4),
      entradas: sum(data.filter((r) => r.amount > 0).map((r) => r.amount)),
      saidas: sum(data.filter((r) => r.amount < 0).map((r) => -r.amount)),
    };
  });
  return (
    <>
      <PageHeader
        title="Visão geral"
        eyebrow="Financeiro da operação"
        description="Caixa, resultado e compromissos da transportadora em um só lugar."
        actions={
          <>
            <div className="fin-dashboard-period">
              <span>{periodTitle}</span>
              <QIconButton
                ref={periodButton}
                label="Selecionar período"
                aria-haspopup="dialog"
                onClick={() => setPeriodDraft(period)}
              >
                <RiCalendarLine aria-hidden="true" />
              </QIconButton>
            </div>
            <AddTitle open={() => setCreating(true)} />
          </>
        }
      />
      <QDialog
        open={periodDraft !== null}
        onOpenChange={(open) => {
          if (!open) closePeriod();
        }}
        title="Período da visão geral"
        description="Escolha o intervalo para os indicadores financeiros."
      >
        {periodDraft && (
          <>
            <div className="fv-filter-fields grid min-w-0">
              <PeriodPicker value={periodDraft} onChange={setPeriodDraft} />
            </div>
            <button
              type="button"
              className="q-pill q-dark"
              onClick={() => {
                setPeriod(periodDraft);
                closePeriod();
              }}
            >
              Ver resultados <RiArrowRightUpLine aria-hidden="true" />
            </button>
          </>
        )}
      </QDialog>
      <Metrics
        items={[
          {
            label: "Saldo disponível",
            value: money(totalCash(state, period.end || today)),
            detail: "Caixa realizado até o fim do período",
            to: "/fluxo-caixa",
          },
          {
            label: "Resultado do período",
            value: money(revenue - cost),
            detail: "Receitas menos custos e despesas",
            to: "/dre",
          },
          {
            label: "Receitas",
            value: money(revenue),
            detail: "Por competência",
            to: "/receber",
          },
          {
            label: "Custos e despesas",
            value: money(cost),
            detail: "Por competência",
            to: "/pagar",
          },
          {
            label: "Margem do período",
            value: revenue ? percent(((revenue - cost) / revenue) * 100) : "—",
          },
        ]}
      />
      <div className="fin-dashboard-grid">
        <Chart
          title="Evolução do resultado"
          description="Receitas e custos por competência · últimos 12 meses"
          data={monthly}
        />
        <CategoryChart
          rows={state.categories
            .map((c) => ({
              name: c.name,
              amount: sum(
                accrual
                  .filter((r) => r.allocation.category === c.id && r.amount < 0)
                  .map((r) => -r.amount),
              ),
            }))
            .sort((a, b) => b.amount - a.amount)}
        />
      </div>
      <div className="fin-dashboard-grid">
        <Section
          title="Compromissos e alertas"
          description="Saldos em aberto e vencimentos a partir de hoje"
        >
          {(["receber", "pagar"] as const)
            .flatMap((dir) => [
              {
                label: "A " + dir,
                amount: sum(
                  rows
                    .filter((row) => row.title.direction === dir)
                    .map((row) => row.amount),
                ),
                to: "/" + dir,
              },
              {
                label:
                  dir === "receber"
                    ? "Recebimentos vencidos"
                    : "Pagamentos vencidos",
                amount: sum(
                  rows
                    .filter(
                      (row) =>
                        row.title.direction === dir && row.part.due < today,
                    )
                    .map((row) => row.amount),
                ),
                to: "/" + dir + "?agenda=Vencidos",
              },
            ])
            .map((row) => (
              <Link className="fin-line" to={row.to} key={row.label}>
                <span>{row.label}</span>
                <strong>
                  {money(row.amount)}{" "}
                  <RiArrowRightUpLine className="inline size-4" />
                </strong>
              </Link>
            ))}
          {awaiting > 0 && (
            <Link className="fin-line" to="/integracoes">
              <span>Integrações para revisar</span>
              <strong>
                {awaiting} <RiArrowRightUpLine className="inline size-4" />
              </strong>
            </Link>
          )}
        </Section>
        <Section title="Caixa realizado e previsão">
          {[
            [
              "Saldo inicial",
              totalCash(state, shift(period.start || today, -1)),
            ],
            [
              "Entradas realizadas",
              sum(actual.filter((x) => x.amount > 0).map((x) => x.amount)),
            ],
            [
              "Saídas realizadas",
              sum(actual.filter((x) => x.amount < 0).map((x) => -x.amount)),
            ],
            [
              "Variação do caixa",
              sum(actual.map((movement) => movement.amount)),
            ],
            ["Saldo projetado em 7 dias", totalCash(state, today) + near.net],
            ["Entradas nos próximos 30 dias", future.incoming],
            ["Saídas nos próximos 30 dias", future.outgoing],
            [
              "Saldo projetado em 30 dias",
              totalCash(state, today) + future.net,
            ],
          ].map(([label, value]) => (
            <div className="fin-line" key={label}>
              <span>{label}</span>
              <strong>{money(Number(value))}</strong>
            </div>
          ))}
        </Section>
      </div>
      <Section title="Próximos vencimentos">
        {rows
          .filter((r) => r.part.due >= today)
          .sort((a, b) => a.part.due.localeCompare(b.part.due))
          .slice(0, 5)
          .map((row) => (
            <div key={row.part.id} className="fin-line">
              <div>
                <strong>{row.title.name}</strong>
                <small>
                  {labelDate(row.part.due)} · A {row.title.direction}
                </small>
              </div>
              <span>
                {money(row.amount)}{" "}
                <Open onClick={() => setDetail(row.title.id)} />
              </span>
            </div>
          ))}
      </Section>
      {creating && (
        <TitleEditor direction="pagar" onClose={() => setCreating(false)} />
      )}
      {detail && <TitleDetail titleId={detail} onClose={() => setDetail("")} />}
    </>
  );
}
function AddTitle({ open }: { open: () => void }) {
  return (
    <Button variant="primary" onClick={open}>
      Novo lançamento
    </Button>
  );
}

const cashProjectionHorizons = [7, 15, 30, 60];

export function CashFlow() {
  const state = useFinance(),
    [params] = useSearchParams();
  const [period, setPeriod] = useState<Period>(defaultPeriod),
    [kind, setKind] = useState(
      params.get("visao") === "previsto" ? "Previsto" : "Realizado",
    ),
    [direction, setDirection] = useState(""),
    [account, setAccount] = useState(params.get("conta") || ""),
    [category, setCategory] = useState(""),
    [origin, setOrigin] = useState("");
  const [detail, setDetail] = useState(""),
    [batch, setBatch] = useState("");
  const [projectionDays, setProjectionDays] = useState(30);
  const realized = movements(state),
    forecast = pending(state).map(({ title, part, amount }): Movement => ({
      id: part.id,
      title,
      date: part.due,
      amount: amount * (title.direction === "receber" ? 1 : -1),
      account: "",
      kind: "Previsão",
      part: part.id,
    }));
  const filter = (m: Movement) =>
    within(m.date, period) &&
    (kind === "Previsto" || !account || m.account === account) &&
    (!direction || m.title.direction === direction) &&
    (!category || m.title.category === category) &&
    (!origin || m.title.source === origin);
  const rows = (kind === "Realizado" ? realized : forecast)
    .filter(filter)
    .sort((a, b) => b.date.localeCompare(a.date));
  const firstDate = [
    today,
    ...realized.map((r) => r.date),
    ...state.accounts.map((item) => item.openingDate),
  ]
    .filter(Boolean)
    .sort()[0];
  const opening = totalCash(
      state,
      shift(period.start || firstDate, -1),
      account,
    ),
    closing = totalCash(state, period.end || today, account),
    moving = sum(rows.map((r) => r.amount)),
    projection = cashProjection(state, projectionDays),
    currentBalance = totalCash(state, today),
    projectedBalance = currentBalance + projection.net;
  const groups = new Map<string, Movement[]>();
  for (const row of rows) {
    const key = row.batch
      ? [row.batchId || row.batch, row.date, row.account, row.kind].join("|")
      : row.id;
    groups.set(key, [...(groups.get(key) || []), row]);
  }
  const logs = [...groups].map(([key, items]) => ({
    id: key,
    row: items[0],
    items,
    amount: sum(items.map((item) => item.amount)),
  }));
  const byDate = new Map<
    string,
    { label: string; entradas: number; saidas: number; saldo: number }
  >();
  for (const row of [...rows].reverse()) {
    const item = byDate.get(row.date) || {
      label: labelDate(row.date).slice(0, 5),
      entradas: 0,
      saidas: 0,
      saldo: 0,
    };
    if (row.amount >= 0) item.entradas += row.amount;
    else item.saidas -= row.amount;
    byDate.set(row.date, item);
  }
  let running = kind === "Realizado" ? opening : 0;
  for (const day of byDate.values()) {
    running += day.entradas - day.saidas;
    day.saldo = running;
  }
  const batchItems = groups.get(batch) || [];
  const overdue = forecast.filter(
    (row) =>
      row.date < today &&
      within(row.date, period) &&
      (!direction || row.title.direction === direction) &&
      (!category || row.title.category === category) &&
      (!origin || row.title.source === origin),
  );
  return (
    <>
      <PageHeader
        eyebrow="Bancos e movimentos"
        title="Fluxo de Caixa"
        description="Consulte as baixas, os estornos e as parcelas previstas."
        actions={
          <CSV
            name="fluxo-de-caixa"
            rows={rows.map((r) => ({
              data: r.date,
              titulo: r.title.name,
              tipo: r.kind,
              valor: r.amount / 100,
              conta: nameOf(state.accounts, r.account),
              lote: r.batch || "",
            }))}
          />
        }
        filters={{
          resultCount: logs.length,
          onReset: () => {
            setPeriod(defaultPeriod);
            setKind("Realizado");
            setDirection("");
            setAccount("");
            setCategory("");
            setOrigin("");
          },
          children: (
            <>
              <PeriodPicker value={period} onChange={setPeriod} />
              <Choice
                label="Tipo de fluxo"
                value={kind}
                onChange={setKind}
                options={options(["Realizado", "Previsto"])}
                all={null}
              />
              <Choice
                label="Direção"
                value={direction}
                onChange={setDirection}
                options={[
                  { id: "pagar", name: "A pagar" },
                  { id: "receber", name: "A receber" },
                ]}
                all="Todas"
              />
              {kind === "Realizado" && (
                <Choice
                  label="Conta financeira"
                  value={account}
                  onChange={setAccount}
                  options={state.accounts}
                  all="Todas"
                />
              )}
              <Choice
                label="Origem"
                value={origin}
                onChange={setOrigin}
                options={options([
                  ...new Set(state.titles.map((t) => t.source)),
                ])}
                all="Todas"
              />
              <Choice
                label="Gerencial"
                value={category}
                onChange={setCategory}
                options={state.categories}
                all="Todos"
              />
            </>
          ),
        }}
      />
      <Metrics
        items={[
          {
            label: kind === "Realizado" ? "Saldo inicial" : "Líquido previsto",
            value: money(kind === "Realizado" ? opening : moving),
          },
          {
            label: "Entradas do recorte",
            value: money(
              sum(rows.filter((r) => r.amount > 0).map((r) => r.amount)),
            ),
          },
          {
            label: "Saídas do recorte",
            value: money(
              sum(rows.filter((r) => r.amount < 0).map((r) => -r.amount)),
            ),
          },
          {
            label:
              kind === "Realizado"
                ? "Saldo final"
                : `Projeção em ${projectionDays} dias`,
            value: money(kind === "Realizado" ? closing : projectedBalance),
          },
        ]}
      />
      <div className="fin-cash-summary">
        <Chart
          title="Evolução diária"
          data={[...byDate.values()]}
          showBalance
        />
        <Section
          title="Projeção de caixa"
          actions={
            <Select
              aria-label="Período da projeção"
              value={projectionDays}
              onChange={(event) =>
                setProjectionDays(Number(event.target.value))
              }
            >
              {cashProjectionHorizons.map((days) => (
                <option key={days} value={days}>
                  {days} dias
                </option>
              ))}
            </Select>
          }
        >
          <dl className="fin-cash-projection">
            <div className="fin-cash-projection-primary">
              <dt>Saldo projetado em {projectionDays} dias</dt>
              <dd>{money(projectedBalance)}</dd>
            </div>
            <div>
              <dt>Saldo de hoje</dt>
              <dd>{money(currentBalance)}</dd>
            </div>
            <div>
              <dt>Entradas previstas</dt>
              <dd>{money(projection.incoming)}</dd>
            </div>
            <div>
              <dt>Saídas previstas</dt>
              <dd>{money(projection.outgoing)}</dd>
            </div>
            <div>
              <dt>
                Compromissos vencidos no recorte<small>Fora da projeção</small>
              </dt>
              <dd>{money(sum(overdue.map((row) => Math.abs(row.amount))))}</dd>
            </div>
          </dl>
        </Section>
      </div>
      <Section
        title="Movimentos"
        description={logs.length + " registros no recorte"}
      >
        <List
          rows={logs}
          columns={[
            {
              key: "date",
              header: "Data",
              render: (r) => labelDate(r.row.date),
            },
            {
              key: "name",
              header: "Movimento",
              render: (r) => (
                <>
                  <strong>{r.row.batch || r.row.title.name}</strong>
                  <small>
                    {r.row.kind} ·{" "}
                    {r.row.batch
                      ? r.items.length + " movimento(s)"
                      : r.row.title.source}
                  </small>
                </>
              ),
            },
            {
              key: "account",
              header: "Conta",
              render: (r) => nameOf(state.accounts, r.row.account),
            },
            {
              key: "amount",
              header: "Valor",
              sortable: true,
              render: (r) => <Amount value={r.amount} />,
            },
            {
              key: "actions",
              header: "",
              render: (r) => (
                <Open
                  label={r.row.batch ? "Consultar lote" : "Abrir título"}
                  onClick={() =>
                    r.row.batch ? setBatch(r.id) : setDetail(r.row.title.id)
                  }
                />
              ),
            },
          ]}
        />
      </Section>
      {batch && (
        <Drawer
          open
          onOpenChange={(v) => !v && setBatch("")}
          title="Composição do lote"
          description={batchItems[0]?.batch}
          width="max-w-2xl"
        >
          <div className="fin-stack">
            <Grid>
              <div>
                Conta
                <br />
                <strong>
                  {nameOf(state.accounts, batchItems[0]?.account)}
                </strong>
              </div>
              <div>
                Total do lote
                <br />
                <strong>
                  {money(sum(batchItems.map((item) => item.amount)))}
                </strong>
              </div>
            </Grid>
            {batchItems.map((m) => {
              const settlement = m.settlement;
              const parcel = m.title.parts.find((part) => part.id === m.part);
              return (
                <div className="fin-line" key={m.id}>
                  <div>
                    <strong>
                      {m.title.name} · {money(m.amount)}
                    </strong>
                    <small>
                      {m.title.number || "Sem número"} ·{" "}
                      {nameOf(state.partners, m.title.partner)} ·{" "}
                      {nameOf(state.categories, m.title.category)}
                    </small>
                    <small>
                      {settlement?.method} · {m.kind} em {labelDate(m.date)} ·
                      Parcela original {money(parcel?.amount || 0)}
                    </small>
                    {settlement && (
                      <small>
                        Principal {money(settlement.principal)} · Juros{" "}
                        {money(settlement.interest)} · Multa{" "}
                        {money(settlement.penalty)} · Desconto{" "}
                        {money(settlement.discount)}
                      </small>
                    )}
                    {m.title.allocations.map((allocation) => (
                      <small key={allocation.id}>
                        {nameOf(state.centers, allocation.center)} ·{" "}
                        {nameOf(state.vehicles, allocation.vehicle)} ·{" "}
                        {money(allocation.amount)}
                      </small>
                    ))}
                  </div>
                  <Open
                    label="Abrir título"
                    onClick={() => setDetail(m.title.id)}
                  />
                </div>
              );
            })}
          </div>
        </Drawer>
      )}
      {detail && <TitleDetail titleId={detail} onClose={() => setDetail("")} />}
    </>
  );
}
async function pdf(
  name: string,
  subtitle: string,
  rows: { code: string; name: string; amount: number; count: number }[],
  metrics: { label: string; value: string }[],
) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape" });
  const response = await fetch("/brand/frotak-wordmark-black.png");
  if (!response.ok) throw Error("Não foi possível carregar a marca.");
  const image = new Uint8Array(await response.arrayBuffer());
  let y = 0;
  function header() {
    doc.setFillColor(237, 241, 239);
    doc.rect(0, 0, 297, 45, "F");
    doc.addImage(image, "PNG", 14, 9, 31, 8.26);
    doc.setFontSize(17);
    doc.text(name, 14, 28);
    doc.setFontSize(9);
    doc.text(subtitle, 14, 37);
    y = 54;
  }
  function columns() {
    doc.setFillColor(26, 32, 29);
    doc.rect(14, y - 5, 269, 10, "F");
    doc.setTextColor(255);
    doc.text("Gerencial", 17, y + 1);
    doc.text("Títulos", 218, y + 1, { align: "right" });
    doc.text("Valor", 279, y + 1, { align: "right" });
    doc.setTextColor(20);
    y += 13;
  }
  header();
  for (const [i, m] of metrics.entries()) {
    const column = 14 + (i % 3) * 89;
    const line = y + Math.floor(i / 3) * 17;
    doc.setFontSize(8);
    doc.text(m.label, column, line);
    doc.setFontSize(13);
    doc.text(m.value, column, line + 7);
  }
  y += Math.ceil(metrics.length / 3) * 17 + 4;
  doc.setFontSize(9);
  columns();
  for (const row of rows) {
    const lines = doc.splitTextToSize(row.code + " · " + row.name, 180);
    const height = Math.max(8, lines.length * 4 + 3);
    if (y + height > 190) {
      doc.addPage();
      header();
      columns();
    }
    doc.text(lines, 17, y);
    doc.text(String(row.count), 218, y, { align: "right" });
    doc.text(money(row.amount), 279, y, { align: "right" });
    doc.setDrawColor(220);
    doc.line(14, y + height - 4, 283, y + height - 4);
    y += height;
  }
  for (let i = 1; i <= doc.getNumberOfPages(); i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.text("FrotaK Financeiro · dados fictícios", 14, 201);
    doc.text(i + " / " + doc.getNumberOfPages(), 283, 201, { align: "right" });
  }
  doc.save("dre-frotak.pdf");
}
export function Dre() {
  const state = useFinance(),
    [period, setPeriod] = useState<Period>(defaultPeriod),
    [basis, setBasis] = useState("Competência"),
    [center, setCenter] = useState(""),
    [vehicle, setVehicle] = useState("");
  const [detail, setDetail] = useState(""),
    [titleId, setTitleId] = useState(""),
    [exporting, setExporting] = useState(false);
  const records = financialRows(state, period, basis).filter(
    (r) =>
      (!center || r.allocation.center === center) &&
      (!vehicle || r.allocation.vehicle === vehicle),
  );
  const adjustmentCategories = [
    {
      id: "settlement-penalty",
      code: "7.04",
      name: "Multas",
      kind: "financial",
      parent: "",
    },
    {
      id: "settlement-discount-obtained",
      code: "3.03",
      name: "Descontos obtidos",
      kind: "discountsObtained",
      parent: "",
    },
    {
      id: "settlement-discount-granted",
      code: "1.03",
      name: "Descontos concedidos",
      kind: "deduction",
      parent: "",
    },
    {
      id: "",
      code: "—",
      name: "Sem classificação",
      kind: "unclassified",
      parent: "",
    },
  ];
  const categories = [...state.categories, ...adjustmentCategories];
  const byId = new Map(categories.map((account) => [account.id, account]));
  const accounts = new Map<string, typeof records>();
  for (const record of records) {
    let account = byId.get(record.allocation.category) || byId.get("");
    const ancestors = new Set<string>();
    while (account && !ancestors.has(account.id)) {
      ancestors.add(account.id);
      const items = accounts.get(account.id);
      if (items) items.push(record);
      else accounts.set(account.id, [record]);
      account = account.parent ? byId.get(account.parent) : undefined;
    }
  }
  const rows = categories
    .flatMap((account) => {
      const items = accounts.get(account.id);
      if (!items) return [];
      return [
        {
          ...account,
          amount: sum(items.map((item) => item.amount)),
          count: new Set(items.map((item) => item.title.id)).size,
          depth: Math.max(0, account.code.split(".").length - 1),
        },
      ];
    })
    .sort((a, b) => a.code.localeCompare(b.code, "pt-BR", { numeric: true }));
  const classifiedTotal = (...kinds: string[]) =>
    sum(
      records
        .filter((item) =>
          kinds.includes(
            byId.get(item.allocation.category)?.kind || "unclassified",
          ),
        )
        .map((item) => item.amount),
    );
  const gross = classifiedTotal("revenue"),
    revenue = gross + classifiedTotal("deduction"),
    costs = classifiedTotal("cost"),
    expenses = classifiedTotal("expense"),
    operating = revenue + costs + expenses + classifiedTotal("depreciation"),
    result = sum(records.map((r) => r.amount));
  const metrics = [
    { label: "Receita líquida", value: money(revenue) },
    { label: "Custos variáveis", value: money(Math.abs(costs)) },
    { label: "Despesas operacionais", value: money(Math.abs(expenses)) },
    { label: "Resultado operacional", value: money(operating) },
    { label: "Resultado gerencial", value: money(result) },
    {
      label: "Margem gerencial",
      value: gross
        ? ((result / gross) * 100).toLocaleString("pt-BR", {
            maximumFractionDigits: 2,
          }) + "%"
        : "—",
    },
  ];
  return (
    <>
      <PageHeader
        eyebrow="Resultados"
        title="DRE Gerencial"
        description="Acompanhe o resultado por competência ou pela data das baixas."
        actions={
          <>
            <CSV
              name="dre-frotak"
              rows={rows.map((r) => ({
                codigo: r.code,
                gerencial: r.name,
                titulos: r.count,
                valor: r.amount / 100,
                base: basis,
                inicio: period.start,
                fim: period.end,
              }))}
            />
            <Button
              disabled={!rows.length || exporting}
              onClick={() => {
                setExporting(true);
                void pdf(
                  "DRE Gerencial",
                  labelDate(period.start) +
                    " a " +
                    labelDate(period.end) +
                    " · " +
                    basis +
                    " · " +
                    (vehicle
                      ? nameOf(state.vehicles, vehicle)
                      : "Todos os caminhões") +
                    " · " +
                    (center
                      ? nameOf(state.centers, center)
                      : "Todos os centros"),
                  rows,
                  metrics,
                )
                  .catch((e) => toast.error(String(e)))
                  .finally(() => setExporting(false));
              }}
            >
              <RiDownloadLine className="size-4" />
              PDF
            </Button>
          </>
        }
        filters={{
          resultCount: rows.length,
          onReset: () => {
            setPeriod(defaultPeriod);
            setBasis("Competência");
            setCenter("");
            setVehicle("");
          },
          children: (
            <>
              <PeriodPicker value={period} onChange={setPeriod} />
              <Choice
                label="Base de apuração"
                options={options(["Competência", "Caixa"])}
                value={basis}
                onChange={setBasis}
                all={null}
              />
              <Choice
                label="Caminhão"
                value={vehicle}
                onChange={setVehicle}
                options={state.vehicles}
                all="Todos"
              />
              <Choice
                label="Centro de custo"
                value={center}
                onChange={setCenter}
                options={state.centers}
                all="Todos"
              />
            </>
          ),
        }}
      />
      <Metrics items={metrics} />
      <Section title="Demonstrativo por gerencial">
        <List
          rows={rows}
          columns={[
            { key: "code", header: "Código", sortable: true },
            {
              key: "name",
              header: "Conta gerencial",
              sortable: true,
              render: (r) => (
                <span style={{ paddingLeft: Math.min(r.depth, 5) * 12 }}>
                  {r.name}
                </span>
              ),
            },
            { key: "count", header: "Títulos" },
            {
              key: "amount",
              header: "Valor",
              sortable: true,
              render: (r) => <Amount value={r.amount} />,
            },
            {
              key: "actions",
              header: "",
              render: (r) => <Open onClick={() => setDetail(r.id || "none")} />,
            },
          ]}
        />
      </Section>
      {detail && (
        <Drawer
          open
          onOpenChange={(v) => !v && setDetail("")}
          title="Composição do gerencial"
        >
          <List
            rows={accounts.get(detail === "none" ? "" : detail) || []}
            columns={[
              { key: "title", header: "Título", render: (r) => r.title.name },
              {
                key: "amount",
                header: "Valor",
                render: (r) => money(r.amount),
              },
              {
                key: "actions",
                header: "",
                render: (r) => <Open onClick={() => setTitleId(r.title.id)} />,
              },
            ]}
          />
        </Drawer>
      )}
      {titleId && (
        <TitleDetail titleId={titleId} onClose={() => setTitleId("")} />
      )}
    </>
  );
}
const emptyProfitFilters = {
  vehicle: "",
  partner: "",
  sender: "",
  recipient: "",
  product: "",
  mode: "",
  implement: "",
};
function profitTotals(records: { amount: number }[]) {
  const revenue = sum(
    records
      .filter((record) => record.amount > 0)
      .map((record) => record.amount),
  );
  const cost = sum(
    records
      .filter((record) => record.amount < 0)
      .map((record) => -record.amount),
  );
  const result = revenue - cost;
  return {
    revenue,
    cost,
    result,
    margin: revenue ? (result / revenue) * 100 : 0,
  };
}
const percent = (amount: number) =>
  amount.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + "%";

export function Profitability() {
  const state = useFinance(),
    [period, setPeriod] = useState<Period>(defaultPeriod),
    [dimension, setDimension] = useState("Caminhões"),
    [filters, setFilters] = useState(emptyProfitFilters),
    [search, setSearch] = useState(""),
    [sort, setSort] = useState("Maior resultado"),
    [top, setTop] = useState(false),
    [loss, setLoss] = useState(false),
    [selected, setSelected] = useState(""),
    [freight, setFreight] = useState(""),
    [titleId, setTitleId] = useState("");
  const titles = state.titles.filter(
    (title) => title.stage === "posted" && within(title.competence, period),
  );
  const allFreights = new Map(
    state.freights.map((freight) => [freight.id, freight]),
  );
  const vehicles = new Map(
    state.vehicles.map((vehicle) => [vehicle.id, vehicle]),
  );
  const entries = state.freights.filter(
    (f) =>
      within(f.date, period) &&
      (!filters.vehicle || filters.vehicle === f.vehicle) &&
      (!filters.partner || filters.partner === f.partner) &&
      (!filters.sender || filters.sender === f.sender) &&
      (!filters.recipient || filters.recipient === f.recipient) &&
      (!filters.product || filters.product === f.product) &&
      (!filters.mode || filters.mode === f.mode) &&
      (!filters.implement ||
        filters.implement === vehicles.get(f.vehicle)?.implement),
  );
  const related = titles.flatMap((title) =>
    title.allocations.map((allocation) => {
      const trip = allFreights.get(allocation.freight);
      return {
        id: allocation.id,
        title,
        allocation,
        trip,
        vehicle: allocation.vehicle || trip?.vehicle || "",
        amount: allocation.amount * (title.direction === "receber" ? 1 : -1),
      };
    }),
  );
  const records = related.filter(
    (r) =>
      (r.vehicle || r.trip) &&
      (!filters.vehicle || filters.vehicle === r.vehicle) &&
      (!filters.partner ||
        filters.partner === r.title.partner ||
        filters.partner === r.trip?.partner) &&
      (!filters.sender || filters.sender === r.trip?.sender) &&
      (!filters.recipient || filters.recipient === r.trip?.recipient) &&
      (!filters.product ||
        filters.product === (r.allocation.product || r.trip?.product)) &&
      (!filters.mode || filters.mode === r.trip?.mode) &&
      (!filters.implement ||
        (r.trip &&
          filters.implement === vehicles.get(r.trip.vehicle)?.implement)),
  );
  const summary = profitTotals(records);
  const showUnallocated = ![
    filters.vehicle,
    filters.sender,
    filters.recipient,
    filters.product,
    filters.mode,
    filters.implement,
  ].some(Boolean);
  const unallocated = showUnallocated
    ? sum(
        titles
          .filter(
            (title) =>
              title.direction === "pagar" &&
              (!filters.partner || filters.partner === title.partner) &&
              !title.allocations.some(
                (allocation) => allocation.vehicle || allocation.freight,
              ),
          )
          .map(total),
      )
    : 0;
  const trips = entries.map((trip) => {
    const items = related.filter((record) => record.trip?.id === trip.id);
    return { ...trip, ...profitTotals(items), related: items };
  });
  const groups = new Map<string, typeof trips>();
  for (const row of trips) {
    const key =
      dimension === "Fretes"
        ? row.id
        : dimension === "Caminhões"
          ? row.vehicle
          : row.partner;
    groups.set(key, [...(groups.get(key) || []), row]);
  }
  if (dimension === "Caminhões") {
    for (const { vehicle } of records)
      if (vehicle && !groups.has(vehicle)) groups.set(vehicle, []);
  }
  const all = [...groups].map(([key, freights]) => {
    const items =
      dimension === "Caminhões"
        ? records.filter((record) => record.vehicle === key)
        : freights.flatMap((freight) => freight.related);
    return {
      id: key,
      name:
        dimension === "Fretes"
          ? freights[0].name
          : dimension === "Caminhões"
            ? nameOf(state.vehicles, key)
            : nameOf(state.partners, key),
      ...profitTotals(items),
      freights,
      direct:
        dimension === "Caminhões" ? items.filter((record) => !record.trip) : [],
    };
  });
  const rows = all
    .filter(
      (r) =>
        r.name.toLowerCase().includes(search.toLowerCase()) &&
        (!loss || r.result < 0),
    )
    .sort((a, b) =>
      sort === "Menor resultado"
        ? a.result - b.result
        : sort === "Maior receita"
          ? b.revenue - a.revenue
          : sort === "Maior custo"
            ? b.cost - a.cost
            : sort === "Maior margem"
              ? b.margin - a.margin
              : b.result - a.result,
    )
    .slice(0, top ? 10 : undefined);
  const active = all.find((row) => row.id === selected),
    trip = trips.find((f) => f.id === freight);
  const groupByOwner = ["Própria", "Terceiros"].map((label) => ({
    label,
    count: trips.filter(
      (item) => vehicles.get(item.vehicle)?.ownership === label,
    ).length,
    ...profitTotals(
      records.filter(
        (record) => vehicles.get(record.vehicle)?.ownership === label,
      ),
    ),
  }));
  return (
    <>
      <PageHeader
        eyebrow="Resultados"
        title="Rentabilidade"
        description="Compare o faturamento, os custos e a margem dos fretes da operação."
        actions={
          <CSV
            name="rentabilidade"
            rows={rows.map((r) => ({
              nome: r.name,
              fretes: r.freights.length,
              receita: r.revenue / 100,
              custos: r.cost / 100,
              resultado: r.result / 100,
              margem: r.margin,
            }))}
          />
        }
        filters={{
          resultCount: rows.length,
          onReset: () => {
            setPeriod(defaultPeriod);
            setDimension("Caminhões");
            setFilters(emptyProfitFilters);
            setSearch("");
            setSort("Maior resultado");
            setTop(false);
            setLoss(false);
            setSelected("");
          },
          children: (
            <>
              <PeriodPicker value={period} onChange={setPeriod} />
              <Choice
                label="Dimensão do ranking"
                options={options(["Caminhões", "Fretes", "Clientes"])}
                value={dimension}
                onChange={(value) => {
                  setDimension(value);
                  setSelected("");
                }}
                all={null}
              />
              <Search
                value={search}
                onChange={setSearch}
                label="Buscar no ranking"
              />
              <Choice
                label="Ordenar por"
                value={sort}
                onChange={setSort}
                options={options([
                  "Maior resultado",
                  "Menor resultado",
                  "Maior receita",
                  "Maior custo",
                  "Maior margem",
                ])}
                all={null}
              />
              {(
                [
                  ["vehicle", "Caminhão", state.vehicles],
                  [
                    "partner",
                    "Cliente pagador",
                    state.partners.filter((p) => p.role === "Cliente"),
                  ],
                  [
                    "sender",
                    "Remetente / origem",
                    options([...new Set(state.freights.map((f) => f.sender))]),
                  ],
                  [
                    "recipient",
                    "Destinatário / destino",
                    options([
                      ...new Set(state.freights.map((f) => f.recipient)),
                    ]),
                  ],
                  ["product", "Produto", state.products],
                  ["mode", "Modalidade", options(["CIF", "FOB"])],
                  [
                    "implement",
                    "Implemento",
                    options([
                      ...new Set(state.vehicles.map((v) => v.implement)),
                    ]),
                  ],
                ] as const
              ).map(([key, label, values]) => (
                <Choice
                  key={key}
                  label={label}
                  options={values}
                  all="Todos"
                  value={filters[key]}
                  onChange={(value) => setFilters({ ...filters, [key]: value })}
                />
              ))}
              <Checkbox label="Top 10" checked={top} onCheckedChange={setTop} />
              <Checkbox
                label="Somente prejuízos"
                checked={loss}
                onCheckedChange={setLoss}
              />
            </>
          ),
        }}
      />
      <Metrics
        items={[
          {
            label: "Resultado da operação",
            value: money(summary.result),
          },
          {
            label: "Faturamento",
            value: money(summary.revenue),
          },
          {
            label: "Custos vinculados",
            value: money(summary.cost),
          },
          { label: "Margem", value: percent(summary.margin) },
          { label: "Fretes no recorte", value: String(entries.length) },
        ]}
      />
      {showUnallocated && (
        <Section
          title="Custos não apropriados"
          description="Despesas sem vínculo com caminhão ou frete. Consulte em A Pagar para revisar a apropriação."
        >
          <Amount value={unallocated} />
        </Section>
      )}
      <Section title="Ranking">
        <List
          rows={rows}
          columns={[
            { key: "name", header: dimension, sortable: true },
            {
              key: "revenue",
              header: "Receita",
              sortable: true,
              render: (r) => money(r.revenue),
            },
            { key: "cost", header: "Custos", render: (r) => money(r.cost) },
            {
              key: "result",
              header: "Resultado",
              render: (r) => <Amount value={r.result} />,
            },
            {
              key: "margin",
              header: "Margem",
              render: (r) => percent(r.margin),
            },
            {
              key: "actions",
              header: "",
              render: (r) => <Open onClick={() => setSelected(r.id)} />,
            },
          ]}
        />
      </Section>
      <Section title="Frota própria e terceiros">
        {groupByOwner.map((group) => (
          <div key={group.label} className="fin-line">
            <span>
              <strong>
                {group.label} · {group.count} fretes
              </strong>
              <small>
                Receita {money(group.revenue)} · Custos {money(group.cost)} ·
                Margem {percent(group.margin)}
              </small>
            </span>
            <Amount value={group.result} />
          </div>
        ))}
      </Section>
      {active && (
        <Drawer
          open
          onOpenChange={(v) => !v && setSelected("")}
          title={active.name}
          description={
            "Receita " +
            money(active.revenue) +
            " · Custos " +
            money(active.cost) +
            " · Margem " +
            percent(active.margin)
          }
        >
          <Section title="Fretes relacionados">
            {!active.freights.length && (
              <p className="fin-muted">Nenhum frete no período.</p>
            )}
            {active.freights.map((f) => (
              <div className="fin-line" key={f.id}>
                <div>
                  <strong>
                    {f.name} · {nameOf(state.vehicles, f.vehicle)}
                  </strong>
                  <small>
                    {f.sender} → {f.recipient} · {labelDate(f.date)}
                  </small>
                </div>
                <Open label="Ver frete" onClick={() => setFreight(f.id)} />
              </div>
            ))}
          </Section>
          {active.direct.length > 0 && (
            <Section title="Lançamentos diretos do caminhão">
              {active.direct.map((record) => (
                <div className="fin-line" key={record.id}>
                  <div>
                    <strong>{record.title.name}</strong>
                    <small>
                      {labelDate(record.title.competence)} ·{" "}
                      {money(record.amount)}
                    </small>
                  </div>
                  <Open
                    label="Abrir título"
                    onClick={() => setTitleId(record.title.id)}
                  />
                </div>
              ))}
            </Section>
          )}
        </Drawer>
      )}
      {trip && (
        <Drawer
          open
          onOpenChange={(v) => !v && setFreight("")}
          title={trip.name}
          description={trip.sender + " → " + trip.recipient}
        >
          <div className="fin-stack">
            <Grid>
              <div>
                Receita
                <br />
                <strong>{money(trip.revenue)}</strong>
              </div>
              <div>
                Custos
                <br />
                <strong>{money(trip.cost)}</strong>
              </div>
              <div>
                Resultado
                <br />
                <strong>{money(trip.result)}</strong>
              </div>
              <div>
                Caminhão
                <br />
                <strong>{nameOf(state.vehicles, trip.vehicle)}</strong>
              </div>
              <div>
                Cliente pagador
                <br />
                <strong>{nameOf(state.partners, trip.partner)}</strong>
              </div>
              <div>
                Produto e modalidade
                <br />
                <strong>
                  {nameOf(state.products, trip.product)} · {trip.mode}
                </strong>
              </div>
              <div>
                Motorista
                <br />
                <strong>{nameOf(state.drivers, trip.driver)}</strong>
              </div>
            </Grid>
            <Section title="Títulos vinculados">
              {trip.related.map((r) => (
                <div className="fin-line" key={r.id}>
                  <span>
                    {r.title.name} · {money(r.amount)}
                  </span>
                  <Open onClick={() => setTitleId(r.title.id)} />
                </div>
              ))}
            </Section>
          </div>
        </Drawer>
      )}
      {titleId && (
        <TitleDetail titleId={titleId} onClose={() => setTitleId("")} />
      )}
    </>
  );
}
