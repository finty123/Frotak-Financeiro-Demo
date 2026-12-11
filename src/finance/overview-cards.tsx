import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  RiAlarmWarningLine,
  RiArrowLeftDownLine,
  RiArrowRightUpLine,
  RiFundsLine,
  RiLineChartLine,
  RiCalendarEventLine,
  RiWallet3Line,
} from "@remixicon/react";
import { Card } from "@/components/ui/Card";
import {
  labelDate,
  money,
  nameOf,
  shift,
  sum,
  today,
  type Movement,
  type Partner,
  type Period,
  type State,
  type pending,
} from "./model";
import { Amount, Segments } from "./ui";
import {
  formatMargin,
  profitDimensions,
  profitabilityData,
  profitabilityRanking,
} from "./profitability";

type PendingRows = ReturnType<typeof pending>;
const portfolios = [
  { direction: "receber", label: "A Receber", Icon: RiArrowLeftDownLine },
  { direction: "pagar", label: "A Pagar", Icon: RiArrowRightUpLine },
] as const;
const agendaViews = ["Todos", "A Receber", "A Pagar"] as const;

export function OverviewIndicators({
  saldo,
  revenue,
  cost,
}: {
  saldo: number;
  revenue: number;
  cost: number;
}) {
  const cards = [
    {
      label: "Saldo disponível",
      amount: saldo,
      note: "Caixa realizado até o fim do período",
      href: "/fluxo-caixa",
      Icon: RiWallet3Line,
      tone: "balance",
    },
    {
      label: "Resultado do período",
      amount: revenue - cost,
      note: "Receitas menos custos e despesas",
      href: "/dre",
      Icon: RiLineChartLine,
      tone: "result",
    },
    {
      label: "Receitas",
      amount: revenue,
      note: "Por competência",
      href: "/receber",
      Icon: RiArrowLeftDownLine,
      tone: "in",
    },
    {
      label: "Custos e despesas",
      amount: cost,
      note: "Por competência",
      href: "/pagar",
      Icon: RiArrowRightUpLine,
      tone: "out",
    },
  ];
  return (
    <section
      className="fin-home-indicators"
      aria-label="Indicadores financeiros"
    >
      {cards.map(({ label, amount, href, note, Icon, tone }) => (
        <Link
          key={label}
          to={href}
          className={`panel fv-card fin-home-indicator is-${tone}`}
        >
          <span className="fin-home-indicator-head">
            <span>{label}</span>
            <i>
              <Icon aria-hidden="true" />
            </i>
          </span>
          <strong>{money(amount)}</strong>
          <small>{note}</small>
        </Link>
      ))}
    </section>
  );
}

export function OverviewRanking({
  state,
  period,
}: {
  state: State;
  period: Period;
}) {
  const [dimension, setDimension] = useState<string>(profitDimensions[0]);
  const rows = profitabilityRanking(
    state,
    profitabilityData(state, period),
    dimension,
  )
    .sort(
      (a, b) => b.result - a.result || a.name.localeCompare(b.name, "pt-BR"),
    )
    .slice(0, 3);
  const report =
    "/rentabilidade?" +
    new URLSearchParams({
      dimensao: dimension,
      inicio: period.start,
      fim: period.end,
    });
  return (
    <Card
      className="q-ranking fin-home-ranking"
      aria-labelledby="fin-home-ranking"
    >
      <div className="fin-home-section-head">
        <div>
          <h2 id="fin-home-ranking">Ranking de rentabilidade</h2>
          <p>Maiores resultados no período</p>
        </div>
        <Segments
          options={profitDimensions}
          label="Dimensão da rentabilidade"
          value={dimension}
          onChange={setDimension}
        />
      </div>
      {rows.length > 0 ? (
        <div className="q-rank-grid">
          {rows.map((row, index) => (
            <Link
              key={row.id}
              className="q-rank-item"
              to={report + "&item=" + encodeURIComponent(row.id)}
              aria-label={"Ver rentabilidade de " + row.name}
            >
              <span className="q-rank-index">
                {String(index + 1).padStart(2, "0")}
              </span>
              <strong>{row.name}</strong>
              <small>
                {row.revenue
                  ? formatMargin(row.margin) + " de margem"
                  : "Sem receita no período"}
              </small>
              <span className="fin-home-rank-score">
                <Amount value={row.result} />
                <RiArrowRightUpLine aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="fin-home-empty">
          Nenhuma operação no período selecionado.
        </p>
      )}
      <div className="fin-home-panel-footer">
        <Link className="fin-home-panel-link" to={report}>
          Ver ranking completo <RiArrowRightUpLine aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}

function PortfolioCard({
  direction,
  label,
  Icon,
  rows,
}: (typeof portfolios)[number] & { rows: PendingRows }) {
  const matching = rows.filter((row) => row.title.direction === direction);
  const late = matching.filter((row) => row.part.due < today);
  const dueSoon = matching.filter(
    (row) => row.part.due >= today && row.part.due <= shift(today, 7),
  );
  const balance = sum(matching.map((row) => row.amount));
  const overdue = sum(late.map((row) => row.amount));
  const percentOverdue = balance ? Math.round((overdue / balance) * 100) : 0;
  return (
    <Card className="fin-home-work-card">
      <div className="fin-home-work-head">
        <span
          className={
            "fin-home-icon " +
            (direction === "receber" ? "is-positive" : "is-expense")
          }
        >
          <Icon aria-hidden="true" />
        </span>
        <div>
          <h3>{label}</h3>
          <small>
            {matching.length}{" "}
            {matching.length === 1 ? "parcela em aberto" : "parcelas em aberto"}
          </small>
        </div>
        <Link
          className="q-icon"
          to={"/" + direction}
          aria-label={"Abrir carteira " + label}
        >
          <RiArrowRightUpLine aria-hidden="true" />
        </Link>
      </div>
      <div className="fin-home-work-total">
        <span>Saldo em aberto</span>
        <strong>{money(balance)}</strong>
      </div>
      <div
        className="fin-home-track"
        role="meter"
        aria-label={"Percentual do saldo vencido em " + label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentOverdue}
      >
        <span style={{ width: percentOverdue + "%" }} />
      </div>
      <dl className="fin-home-breakdown">
        <div>
          <dt>
            {late.length ? (
              <Link
                to={"/" + direction + "?agenda=Vencidos"}
                aria-label={`Ver títulos vencidos de ${label}`}
              >
                Vencidos <RiArrowRightUpLine aria-hidden="true" />
              </Link>
            ) : (
              "Vencidos"
            )}
          </dt>
          <dd className={overdue ? "fin-home-late" : undefined}>
            {money(overdue)}
          </dd>
        </div>
        <div>
          <dt>Vencem em até 7 dias</dt>
          <dd>{money(sum(dueSoon.map((row) => row.amount)))}</dd>
        </div>
      </dl>
    </Card>
  );
}

export function OverviewCards({
  pendingRows,
  partners,
  attention,
  actual,
  openingBalance,
  projected,
  onOpenTitle,
  ranking,
}: {
  pendingRows: PendingRows;
  partners: Partner[];
  attention: number;
  actual: Movement[];
  openingBalance: number;
  projected: {
    incoming: number;
    outgoing: number;
    shortBalance: number;
    balance: number;
  };
  onOpenTitle: (id: string) => void;
  ranking: ReactNode;
}) {
  const [agendaView, setAgendaView] = useState<string>(agendaViews[0]);
  const incoming = sum(
    actual.filter((item) => item.amount > 0).map((item) => item.amount),
  );
  const outgoing = sum(
    actual.filter((item) => item.amount < 0).map((item) => -item.amount),
  );
  const direction = portfolios.find(
    (item) => item.label === agendaView,
  )?.direction;
  const agenda = pendingRows
    .filter(
      (row) =>
        row.part.due >= today &&
        (!direction || row.title.direction === direction),
    )
    .sort((left, right) => left.part.due.localeCompare(right.part.due));
  const visible = agenda.slice(0, 5);
  return (
    <>
      <section className="fin-home-section" aria-labelledby="fin-home-work">
        <div className="fin-home-section-head">
          <h2 id="fin-home-work">Acompanhamento financeiro</h2>
          {attention > 0 && (
            <Link className="q-pill fin-home-alert" to="/integracoes">
              <RiAlarmWarningLine aria-hidden="true" />
              {attention}{" "}
              {attention === 1
                ? "integração para revisar"
                : "integrações para revisar"}
            </Link>
          )}
        </div>
        <div className="fin-home-work-grid">
          {portfolios.map((item) => (
            <PortfolioCard key={item.direction} {...item} rows={pendingRows} />
          ))}
          <Card className="fin-home-work-card">
            <div className="fin-home-work-head">
              <span className="fin-home-icon">
                <RiWallet3Line aria-hidden="true" />
              </span>
              <div>
                <h3>Caixa realizado</h3>
                <small>No período selecionado</small>
              </div>
              <Link
                className="q-icon"
                to="/fluxo-caixa"
                aria-label="Abrir Fluxo de Caixa realizado"
              >
                <RiArrowRightUpLine aria-hidden="true" />
              </Link>
            </div>
            <div className="fin-home-work-total">
              <span>Variação do caixa</span>
              <strong>
                <Amount value={incoming - outgoing} />
              </strong>
            </div>
            <dl className="fin-home-breakdown">
              <div>
                <dt>Saldo inicial</dt>
                <dd>{money(openingBalance)}</dd>
              </div>
              <div>
                <dt>Entradas realizadas</dt>
                <dd>{money(incoming)}</dd>
              </div>
              <div>
                <dt>Saídas realizadas</dt>
                <dd>{money(outgoing)}</dd>
              </div>
            </dl>
          </Card>
          <Card className="fin-home-work-card">
            <div className="fin-home-work-head">
              <span className="fin-home-icon is-positive">
                <RiFundsLine aria-hidden="true" />
              </span>
              <div>
                <h3>Projeção de caixa</h3>
                <small>A partir de hoje · todas as contas</small>
              </div>
              <Link
                className="q-icon"
                to="/fluxo-caixa?visao=previsto"
                aria-label="Abrir Fluxo de Caixa previsto"
              >
                <RiArrowRightUpLine aria-hidden="true" />
              </Link>
            </div>
            <div className="fin-home-work-total">
              <span>Saldo projetado em 30 dias</span>
              <strong>{money(projected.balance)}</strong>
            </div>
            <dl className="fin-home-breakdown">
              <div>
                <dt>Saldo em 7 dias</dt>
                <dd>{money(projected.shortBalance)}</dd>
              </div>
              <div>
                <dt>Entradas em 30 dias</dt>
                <dd>{money(projected.incoming)}</dd>
              </div>
              <div>
                <dt>Saídas em 30 dias</dt>
                <dd>{money(projected.outgoing)}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </section>
      <div className="fin-home-operations">
        <Card className="fin-home-agenda" aria-labelledby="fin-home-agenda">
          <div className="fin-home-section-head">
            <h2 id="fin-home-agenda">Próximos vencimentos</h2>
            <Segments
              label="Filtrar vencimentos por carteira"
              options={agendaViews}
              value={agendaView}
              onChange={setAgendaView}
            />
          </div>
          {visible.length > 0 ? (
            <table
              className="fin-home-agenda-table"
              aria-label="Parcelas a vencer"
            >
              <thead>
                <tr>
                  <th scope="col">Título</th>
                  <th scope="col">Vencimento</th>
                  <th scope="col">Valor</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(({ title, part, amount }) => {
                  const partner = nameOf(partners, title.partner);
                  return (
                    <tr key={part.id}>
                      <td>
                        <button
                          type="button"
                          className="fin-home-due-title"
                          onClick={() => onOpenTitle(title.id)}
                          aria-label={`Abrir título ${title.name} com vencimento em ${labelDate(part.due)}`}
                        >
                          <RiCalendarEventLine aria-hidden="true" />
                          <span>
                            <strong>{title.name}</strong>
                            <small>
                              {partner === "—" ? title.source : partner}
                            </small>
                          </span>
                        </button>
                      </td>
                      <td>
                        <time
                          className={
                            part.due === today ? "is-today" : undefined
                          }
                          dateTime={part.due}
                        >
                          {part.due === today
                            ? "Hoje"
                            : labelDate(part.due).slice(0, 5)}
                        </time>
                      </td>
                      <td>
                        <span className="fin-home-due-amount">
                          <span>{money(amount)}</span>
                          <i
                            className={
                              title.direction === "receber" ? "is-in" : "is-out"
                            }
                            aria-hidden="true"
                          />
                        </span>
                        <small className="sr-only">
                          {title.direction === "receber"
                            ? "A receber"
                            : "A pagar"}
                        </small>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="fin-home-empty">
              Nenhuma parcela a vencer nesta carteira.
            </p>
          )}
          <div className="fin-home-panel-footer">
            <small>
              {visible.length} de {agenda.length} parcelas
            </small>
            <div className="fin-home-agenda-links">
              {portfolios
                .filter((item) => !direction || item.direction === direction)
                .map((item) => (
                  <Link
                    key={item.direction}
                    className="fin-home-panel-link"
                    to={`/${item.direction}?agenda=Todos`}
                  >
                    Agenda {item.label.toLowerCase()}{" "}
                    <RiArrowRightUpLine aria-hidden="true" />
                  </Link>
                ))}
            </div>
          </div>
        </Card>
        {ranking}
      </div>
    </>
  );
}
