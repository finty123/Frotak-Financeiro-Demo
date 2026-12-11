import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { RiMoreLine } from "@remixicon/react";
import { Drawer } from "@/components/ui/Overlay";
import { Origin } from "./origin";
import { toast } from "sonner";
import { useFinance, update } from "./store";
import {
  id,
  today,
  month,
  monthShift,
  cents,
  split,
  sum,
  total,
  open,
  balance,
  net,
  labelDate,
  money,
  nameOf,
  shift,
  partBalance,
  titleStatus,
  nextDue,
  ruleOf,
  within,
  newTitle,
  type Title,
  type Direction,
  type Part,
  type Settlement,
  type Allocation,
  log,
} from "./model";
import {
  Add,
  Amount,
  Button,
  Choice,
  FormDialog,
  Grid,
  List,
  Metrics,
  Open,
  PageHeader,
  PeriodPicker,
  Search,
  Section,
  Segments,
  Status,
  Text,
  Notes,
  Field,
  Input,
  CSV,
} from "./ui";
import { get, options } from "./form-utils";
const statuses = [
  "Rascunho",
  "Em aberto",
  "Vencido",
  "Parcial",
  "Quitado",
  "Cancelado",
];
const sources = [
  "Manual",
  "Frete",
  "Abastecimento",
  "Despesa de viagem",
  "Vale",
  "Diária",
  "Folha",
  "Recorrência",
];
const bands = [
  "Todos",
  "Vencidos",
  "Até 7 dias",
  "8–15 dias",
  "16–30 dias",
  "Após 30 dias",
];
const band = (due: string) =>
  due < today
    ? bands[1]
    : due <= shift(today, 7)
      ? bands[2]
      : due <= shift(today, 15)
        ? bands[3]
        : due <= shift(today, 30)
          ? bands[4]
          : bands[5];
const methods = options([
  "Pix",
  "Transferência",
  "Boleto",
  "Cartão",
  "Dinheiro",
  "Outro",
]);
export function Wallet({ direction }: { direction: Direction }) {
  const state = useFinance();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(""),
    [status, setStatus] = useState(""),
    [source, setSource] = useState(""),
    [partner, setPartner] = useState(""),
    [category, setCategory] = useState(""),
    [center, setCenter] = useState("");
  const [minimum, setMinimum] = useState(""),
    [maximum, setMaximum] = useState("");
  const [period, setPeriod] = useState({ start: "", end: "" }),
    [mode, setMode] = useState(params.has("agenda") ? "Agenda" : "Títulos"),
    [bucket, setBucket] = useState(params.get("agenda") || "Todos");
  const [editing, setEditing] = useState<Title | "new" | null>(null),
    [selected, setSelected] = useState<string[]>([]),
    [batch, setBatch] = useState(false),
    [quick, setQuick] = useState<{ title: Title; part: Part } | null>(null),
    [command, setCommand] = useState<{
      titleId: string;
      operation: TitleOperation;
    } | null>(null);
  const rows = state.titles.filter(
    (t) =>
      t.direction === direction &&
      (!status || titleStatus(t) === status) &&
      (!source || t.source === source) &&
      (!partner || t.partner === partner) &&
      (!category || t.category === category) &&
      (!center || t.allocations.some((a) => a.center === center)) &&
      (!minimum || balance(t) >= cents(minimum)) &&
      (!maximum || balance(t) <= cents(maximum)) &&
      [t.name, t.number, nameOf(state.partners, t.partner)]
        .join(" ")
        .toLocaleLowerCase()
        .includes(search.toLocaleLowerCase()),
  );
  const titles = rows
    .filter((t) => within(nextDue(t), period))
    .sort((a, b) => nextDue(a).localeCompare(nextDue(b)));
  const agenda = rows
    .filter((t) => t.stage === "posted")
    .flatMap((title) =>
      title.parts
        .filter(
          (part) => partBalance(title, part) > 0 && within(part.due, period),
        )
        .map((part) => ({ id: part.id, title, part })),
    )
    .sort((a, b) => a.part.due.localeCompare(b.part.due));
  const shown = agenda.filter(
    (row) => bucket === "Todos" || band(row.part.due) === bucket,
  );
  const firstParts = new Map<string, (typeof agenda)[number]>();
  const visibleIds = new Set(titles.map((title) => title.id));
  for (const row of agenda) {
    if (visibleIds.has(row.title.id) && !firstParts.has(row.title.id))
      firstParts.set(row.title.id, row);
  }
  const selectable = mode === "Agenda" ? shown : [...firstParts.values()];
  const picked = selectable.filter((row) => selected.includes(row.id));
  function select(key: string, checked: boolean) {
    setSelected((previous) =>
      checked ? [...previous, key] : previous.filter((item) => item !== key),
    );
  }
  const value = (list: typeof agenda) =>
    sum(list.map((row) => partBalance(row.title, row.part)));
  const settled = sum(
    rows.flatMap((t) =>
      t.settlements
        .filter((s) => !s.reversed && within(s.date, period))
        .map(net),
    ),
  );
  const detail = (title: Title) => setParams({ titulo: title.id });
  return (
    <>
      <PageHeader
        eyebrow="Controle financeiro"
        title={direction === "receber" ? "A Receber" : "A Pagar"}
        description="Acompanhe os títulos e organize os vencimentos por parcela."
        actions={
          <>
            <CSV
              name={direction}
              rows={titles.map((t) => ({
                titulo: t.name,
                parceiro: nameOf(state.partners, t.partner),
                vencimento: nextDue(t),
                situacao: titleStatus(t),
                saldo: open(t) / 100,
              }))}
            />
            <Add onClick={() => setEditing("new")}>Novo título</Add>
          </>
        }
        filters={{
          resultCount: mode === "Agenda" ? shown.length : titles.length,
          onReset: () => {
            setSearch("");
            setStatus("");
            setSource("");
            setPartner("");
            setCategory("");
            setCenter("");
            setMinimum("");
            setMaximum("");
            setPeriod({ start: "", end: "" });
            setBucket("Todos");
            setSelected([]);
          },
          children: (
            <>
              <PeriodPicker value={period} onChange={setPeriod} />
              <Search
                value={search}
                onChange={setSearch}
                label="Título, parceiro ou documento"
              />
              <Choice
                label="Situação"
                value={status}
                onChange={setStatus}
                options={options(statuses)}
                all="Todas"
              />
              <Choice
                label="Origem"
                value={source}
                onChange={setSource}
                options={options(sources)}
                all="Todas"
              />
              <Choice
                label="Parceiro"
                value={partner}
                onChange={setPartner}
                options={state.partners}
                all="Todos"
              />
              <Choice
                label="Gerencial"
                value={category}
                onChange={setCategory}
                options={state.categories}
                all="Todos"
              />
              <Choice
                label="Centro de custo"
                value={center}
                onChange={setCenter}
                options={state.centers}
                all="Todos"
              />
              <Field label="Saldo mínimo">
                <Input
                  type="number"
                  min="0"
                  value={minimum}
                  onChange={(e) => setMinimum(e.target.value)}
                />
              </Field>
              <Field label="Saldo máximo">
                <Input
                  type="number"
                  min="0"
                  value={maximum}
                  onChange={(e) => setMaximum(e.target.value)}
                />
              </Field>
              {mode === "Agenda" && (
                <Choice
                  label="Faixa de vencimento"
                  value={bucket}
                  onChange={setBucket}
                  all={null}
                  options={bands.map((name) => ({
                    id: name,
                    name:
                      name +
                      " · " +
                      money(
                        value(
                          agenda.filter(
                            (row) =>
                              name === "Todos" || band(row.part.due) === name,
                          ),
                        ),
                      ),
                  }))}
                />
              )}
            </>
          ),
        }}
      />
      <Metrics
        items={[
          { label: "Saldo em aberto", value: money(value(agenda)) },
          {
            label: "Total vencido",
            value: money(value(agenda.filter((a) => a.part.due < today))),
          },
          {
            label:
              direction === "receber"
                ? "Recebido no período"
                : "Pago no período",
            value: money(settled),
          },
          {
            label: "Vence em até 7 dias",
            value: money(
              value(agenda.filter((a) => band(a.part.due) === bands[2])),
            ),
          },
        ]}
      />
      <Section
        title="Carteira"
        actions={
          <Segments
            label="Visualização"
            options={["Títulos", "Agenda"]}
            value={mode}
            onChange={(value) => {
              setMode(value);
              setSelected([]);
            }}
          />
        }
      >
        <div className="fin-actions fin-actions-start">
          <Button
            onClick={() =>
              setSelected(
                picked.length === selectable.length
                  ? []
                  : selectable.map((row) => row.id),
              )
            }
            disabled={!selectable.length}
          >
            {picked.length === selectable.length && selectable.length
              ? "Limpar seleção"
              : mode === "Agenda"
                ? "Selecionar parcelas"
                : "Selecionar títulos"}
          </Button>
          <Button
            variant="primary"
            disabled={!picked.length}
            onClick={() => setBatch(true)}
          >
            Baixar em lote{picked.length ? " (" + picked.length + ")" : ""}
          </Button>
        </div>
        {mode === "Títulos" ? (
          <List
            rows={titles}
            columns={[
              {
                key: "selection",
                header: "",
                render: (title) => {
                  const row = firstParts.get(title.id);
                  return (
                    row && (
                      <input
                        type="checkbox"
                        aria-label={"Selecionar " + title.name}
                        checked={selected.includes(row.id)}
                        onChange={(e) => select(row.id, e.target.checked)}
                      />
                    )
                  );
                },
              },
              {
                key: "name",
                header: "Título",
                sortable: true,
                render: (t) => (
                  <>
                    <strong>{t.name}</strong>
                    <small>
                      {nameOf(state.partners, t.partner)} · {t.source}
                      {t.number ? " · " + t.number : ""}
                      {ruleOf(t) ? " · Recorrente" : ""}
                    </small>
                  </>
                ),
              },
              {
                key: "due",
                header: "Vencimento",
                render: (t) => labelDate(nextDue(t)),
              },
              {
                key: "status",
                header: "Situação",
                render: (t) => <Status value={titleStatus(t)} />,
              },
              {
                key: "balance",
                header: "Saldo",
                render: (t) => <Amount value={balance(t)} />,
              },
              {
                key: "actions",
                header: "",
                render: (t) => (
                  <div className="fin-row-actions">
                    <Open onClick={() => detail(t)} />
                    <TitleMenu
                      title={t}
                      part={firstParts.get(t.id)?.part}
                      onEdit={() => setEditing(t)}
                      onSettle={(part) => setQuick({ title: t, part })}
                      onCommand={(operation) =>
                        setCommand({ titleId: t.id, operation })
                      }
                    />
                  </div>
                ),
              },
            ]}
          />
        ) : (
          <List
            rows={shown}
            columns={[
              {
                key: "selection",
                header: "",
                render: (row) => (
                  <input
                    type="checkbox"
                    aria-label={
                      "Selecionar " +
                      row.title.name +
                      " " +
                      labelDate(row.part.due)
                    }
                    checked={selected.includes(row.id)}
                    onChange={(e) => select(row.id, e.target.checked)}
                  />
                ),
              },
              {
                key: "name",
                header: "Título / parcela",
                render: (row) =>
                  row.title.name +
                  " · " +
                  (row.title.parts.indexOf(row.part) + 1),
              },
              {
                key: "due",
                header: "Vencimento",
                render: (row) => labelDate(row.part.due),
              },
              {
                key: "amount",
                header: "Saldo",
                render: (row) => money(partBalance(row.title, row.part)),
              },
              {
                key: "actions",
                header: "",
                render: (row) => <Open onClick={() => detail(row.title)} />,
              },
            ]}
          />
        )}
      </Section>
      {params.get("titulo") && (
        <TitleDetail
          titleId={params.get("titulo")!}
          onClose={() => setParams({})}
          onEdit={setEditing}
        />
      )}
      {editing && (
        <TitleEditor
          direction={direction}
          title={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {quick && (
        <SettlementForm picks={[quick]} onClose={() => setQuick(null)} />
      )}
      {command && <TitleCommand {...command} close={() => setCommand(null)} />}
      {batch && (
        <SettlementForm
          picks={picked}
          batch
          onClose={() => setBatch(false)}
          done={() => setSelected([])}
        />
      )}
    </>
  );
}
export function TitleEditor({
  direction,
  title,
  onClose,
}: {
  direction: Direction;
  title?: Title;
  onClose: () => void;
}) {
  const state = useFinance(),
    [partner, setPartner] = useState(title?.partner || ""),
    [partnerForm, setPartnerForm] = useState(false),
    [category, setCategory] = useState(title?.category || ""),
    [value, setValue] = useState(title ? total(title) / 100 : 0),
    [due, setDue] = useState(
      title?.parts[0]?.due ||
        shift(
          today,
          direction === "receber"
            ? state.settings.receivableDays
            : state.settings.payableDays,
        ),
    );
  const [custom, setCustom] = useState(!!title && title.parts.length > 1),
    [parts, setParts] = useState<Part[]>(title?.parts || []),
    [allocations, setAllocations] = useState<Allocation[]>(
      title?.allocations || [],
    ),
    [recurring, setRecurring] = useState(false);
  function save(f: FormData) {
    const amount = cents(value),
      count = Number(get(f, "count") || 1);
    if (
      amount <= 0 ||
      (!custom &&
        (!Number.isInteger(count) ||
          count < 1 ||
          count > 120 ||
          count > amount))
    )
      throw Error("Confira o valor e a quantidade de parcelas.");
    if (!custom && !due) throw Error("Informe o primeiro vencimento.");
    const schedule = custom ? parts : split(amount, count, due);
    if (
      !schedule.length ||
      schedule.some((p) => !p.due || p.amount <= 0) ||
      sum(schedule.map((p) => p.amount)) !== amount
    )
      throw Error("A soma das parcelas deve ser igual ao valor do título.");
    if (
      allocations.length &&
      (allocations.some((a) => a.amount <= 0) ||
        sum(allocations.map((a) => a.amount)) !== amount)
    )
      throw Error("A soma das apropriações deve ser igual ao valor do título.");
    const name = get(f, "name").trim();
    if (!name) throw Error("Informe a descrição.");
    const next = newTitle(
      {
        ...title,
        id: title?.id || id(),
        name,
        direction,
        partner,
        category,
        number: get(f, "number"),
        competence: get(f, "competence"),
        issue: get(f, "issue"),
        entry: get(f, "entry"),
        notes: get(f, "notes"),
        stage: get(f, "stage") === "Rascunho" ? "draft" : "posted",
        parts: schedule,
        allocations,
        history: title
          ? [...title.history, { date: today, action: "Rascunho atualizado" }]
          : [{ date: today, action: "Título criado" }],
      },
      amount,
      due,
    );
    update((draft) => {
      if (title) {
        if (
          draft.titles.find((item) => item.id === title.id)?.stage !== "draft"
        )
          throw Error("O título já saiu do rascunho.");
        draft.titles = draft.titles.map((t) => (t.id === title.id ? next : t));
      } else draft.titles.unshift(next);
      if (recurring) {
        const day = Number(get(f, "day"));
        if (!Number.isInteger(day) || day < 1 || day > 31)
          throw Error("Informe um dia inteiro entre 1 e 31.");
        const ruleId = id();
        next.recurringRuleId = ruleId;
        next.occurrence = 0;
        next.recurringEvent = "mes:" + next.competence.slice(0, 7);
        draft.rules.unshift({
          id: ruleId,
          name,
          direction,
          partner,
          category,
          amount,
          center: allocations[0]?.center || "",
          vehicle: allocations[0]?.vehicle || "",
          driver: allocations[0]?.driver || "",
          kind: "Título recorrente",
          day,
          start: get(f, "start"),
          end: "",
          frequency: "Mensal",
          autoPost: f.has("auto"),
          active: true,
          status: "Ativa",
          notes: next.notes,
        });
      }
    });
    toast.success("Título salvo.");
  }
  return (
    <>
      <FormDialog
        wide
        title={title ? "Editar rascunho" : "Novo título a " + direction}
        description="Confira identificação, valores e vencimentos antes de salvar."
        onClose={onClose}
        onSave={save}
      >
        <Grid>
          <Text label="Descrição" name="name" initial={title?.name} required />
          <Text
            label="Número do documento"
            name="number"
            initial={title?.number}
          />
          <Choice
            label="Parceiro"
            value={partner}
            onChange={(key) => {
              setPartner(key);
              const p = state.partners.find((row) => row.id === key);
              if (p && !title) setDue(shift(today, p.days));
            }}
            options={state.partners.filter((p) => p.active)}
          />
          <Choice
            label="Gerencial"
            value={category}
            onChange={setCategory}
            options={state.categories.filter((c) => c.active)}
            required
          />
          <Field label="Valor total (R$)">
            <Input
              type="number"
              min=".01"
              step=".01"
              required
              value={value || ""}
              onChange={(e) => setValue(Number(e.target.value))}
            />
          </Field>
          <Text
            label="Competência"
            name="competence"
            type="date"
            initial={title?.competence || today}
            required
          />
          <Text
            label="Emissão"
            name="issue"
            type="date"
            initial={title?.issue || today}
            required
          />
          <Text
            label="Lançamento"
            name="entry"
            type="date"
            initial={title?.entry || today}
            required
          />
          <Choice
            label="Situação inicial"
            name="stage"
            initial={title?.stage === "draft" ? "Rascunho" : "Lançado"}
            options={options(["Lançado", "Rascunho"])}
            required
          />
        </Grid>
        <Button type="button" onClick={() => setPartnerForm(true)}>
          Cadastrar parceiro
        </Button>
        <div className="fin-subhead">
          <h3>Parcelas</h3>
          <label>
            <input
              type="checkbox"
              checked={custom}
              onChange={(e) => {
                setCustom(e.target.checked);
                if (e.target.checked && !parts.length)
                  setParts(split(cents(value), 1, due));
              }}
            />{" "}
            Editar individualmente
          </label>
        </div>
        {custom ? (
          <>
            <div className="fin-stack">
              {parts.map((p, i) => (
                <div className="fin-filter" key={p.id}>
                  <Field label={"Vencimento " + (i + 1)}>
                    <Input
                      type="date"
                      required
                      value={p.due}
                      onChange={(e) =>
                        setParts(
                          parts.map((row) =>
                            row.id === p.id
                              ? { ...row, due: e.target.value }
                              : row,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label={"Valor " + (i + 1)}>
                    <Input
                      type="number"
                      min=".01"
                      step=".01"
                      required
                      value={p.amount / 100}
                      onChange={(e) =>
                        setParts(
                          parts.map((row) =>
                            row.id === p.id
                              ? { ...row, amount: cents(e.target.value) }
                              : row,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Button
                    type="button"
                    disabled={parts.length === 1}
                    onClick={() =>
                      setParts(parts.filter((row) => row.id !== p.id))
                    }
                  >
                    Remover parcela
                  </Button>
                </div>
              ))}
            </div>
            <Button
              type="button"
              onClick={() => setParts([...parts, { id: id(), due, amount: 0 }])}
            >
              Adicionar parcela
            </Button>
          </>
        ) : (
          <Grid>
            <Field label="Primeiro vencimento">
              <Input
                type="date"
                value={due}
                onChange={(e) => setDue(e.target.value)}
                required
              />
            </Field>
            <Text
              label="Quantidade de parcelas"
              name="count"
              type="number"
              initial={1}
              min={1}
              max={120}
              required
            />
          </Grid>
        )}
        <details className="fin-more">
          <summary>Apropriações e rateio</summary>
          {allocations.map((a, i) => (
            <AllocationEditor
              key={a.id}
              allocation={a}
              index={i}
              change={(next) =>
                setAllocations(
                  allocations.map((row) => (row.id === a.id ? next : row)),
                )
              }
              remove={() =>
                setAllocations(allocations.filter((row) => row.id !== a.id))
              }
            />
          ))}
          <Button
            type="button"
            onClick={() =>
              setAllocations([
                ...allocations,
                {
                  id: id(),
                  amount: Math.max(
                    0,
                    cents(value) - sum(allocations.map((a) => a.amount)),
                  ),
                  center: "",
                  category,
                  vehicle: "",
                  driver: "",
                  freight: "",
                  product: "",
                },
              ])
            }
          >
            Adicionar apropriação
          </Button>
        </details>
        {!title && (
          <label>
            <input
              type="checkbox"
              checked={recurring}
              onChange={(e) => setRecurring(e.target.checked)}
            />{" "}
            Criar regra recorrente
          </label>
        )}
        {recurring && (
          <Grid>
            <Text
              name="start"
              label="Primeira competência"
              initial={monthShift(month, 1)}
              type="month"
              required
            />
            <Text
              name="day"
              label="Dia do vencimento"
              initial={10}
              type="number"
              min={1}
              max={31}
              required
            />
            <label>
              <input type="checkbox" name="auto" defaultChecked /> Lançar
              automaticamente
            </label>
          </Grid>
        )}
        <Notes initial={title?.notes} />
      </FormDialog>
      {partnerForm && (
        <PartnerForm
          role={direction === "receber" ? "Cliente" : "Fornecedor"}
          close={() => setPartnerForm(false)}
          done={setPartner}
        />
      )}
    </>
  );
}
function AllocationEditor({
  allocation: a,
  index,
  change,
  remove,
}: {
  allocation: Allocation;
  index: number;
  change: (a: Allocation) => void;
  remove: () => void;
}) {
  const state = useFinance();
  return (
    <fieldset className="fin-rate">
      <legend>Apropriação {index + 1}</legend>
      <Grid>
        <Field label="Valor apropriado (R$)">
          <Input
            type="number"
            value={a.amount / 100}
            step=".01"
            min=".01"
            onChange={(e) => change({ ...a, amount: cents(e.target.value) })}
          />
        </Field>
        {(
          [
            ["category", "Gerencial", state.categories],
            ["center", "Centro de custo", state.centers],
            ["vehicle", "Caminhão", state.vehicles],
            ["driver", "Motorista", state.drivers],
            ["employee", "Funcionário", state.employees],
            ["product", "Produto", state.products],
            ["freight", "Frete", state.freights],
          ] as const
        ).map(([key, label, items]) => (
          <Choice
            key={key}
            label={label}
            value={a[key]}
            options={items}
            onChange={(v) => change({ ...a, [key]: v })}
          />
        ))}
      </Grid>
      <Button type="button" onClick={remove}>
        Remover apropriação
      </Button>
    </fieldset>
  );
}
export function PartnerForm({
  role,
  partnerId,
  close,
  done,
}: {
  role: string;
  partnerId?: string;
  close: () => void;
  done?: (id: string) => void;
}) {
  const old = useFinance().partners.find((p) => p.id === partnerId);
  return (
    <FormDialog
      title={old ? "Editar parceiro" : "Novo parceiro"}
      onClose={close}
      onSave={(f) => {
        const key = old?.id || id();
        update((s) => {
          const partner = {
            id: key,
            name: get(f, "name").trim(),
            role: get(f, "role"),
            document: get(f, "document"),
            days: Number(get(f, "days")),
            active: f.has("active"),
          };
          if (!partner.name) throw Error("Informe o nome.");
          s.partners = [...s.partners.filter((p) => p.id !== key), partner];
        });
        done?.(key);
        toast.success("Parceiro salvo.");
      }}
    >
      <Grid>
        <Text name="name" label="Nome" initial={old?.name} required />
        <Text name="document" label="CPF / CNPJ" initial={old?.document} />
        <Choice
          name="role"
          label="Papel"
          initial={old?.role || role}
          options={options([
            "Cliente",
            "Fornecedor",
            "Remetente",
            "Destinatário",
          ])}
          required
        />
        <Text
          name="days"
          label="Prazo padrão (dias)"
          initial={old?.days || 10}
          type="number"
          min={0}
          max={365}
          required
        />
      </Grid>
      <label>
        <input
          name="active"
          type="checkbox"
          defaultChecked={old?.active ?? true}
        />{" "}
        Parceiro ativo
      </label>
    </FormDialog>
  );
}
type PickPart = { title: Title; part: Part };
function SettlementForm({
  picks,
  onClose,
  batch = false,
  done,
}: {
  picks: PickPart[];
  onClose: () => void;
  batch?: boolean;
  done?: () => void;
}) {
  const namedBatch = batch && picks[0]?.title.direction === "pagar";
  const state = useFinance();
  const [scope, setScope] = useState("Mesmo rateio do título");
  return (
    <FormDialog
      title={batch ? "Baixa em lote" : "Registrar baixa"}
      description={
        picks.length +
        " parcela(s) · " +
        money(sum(picks.map((p) => partBalance(p.title, p.part)))) +
        " em aberto"
      }
      action="Confirmar baixa"
      onClose={onClose}
      onSave={(f) => {
        update((draft) => {
          const account = get(f, "account"),
            date = get(f, "date"),
            label = get(f, "batch").trim(),
            batchId = namedBatch ? id() : undefined;
          if (namedBatch && !label) throw Error("Informe o nome do lote.");
          if (!draft.accounts.some((a) => a.id === account && a.active))
            throw Error("Selecione uma conta ativa.");
          if (date > today) throw Error("A data da baixa não pode ser futura.");
          for (const pick of picks) {
            const title = draft.titles.find((t) => t.id === pick.title.id),
              part = title?.parts.find((p) => p.id === pick.part.id);
            if (!title || !part || title.stage !== "posted")
              throw Error("Parcela indisponível.");
            const remaining = partBalance(title, part),
              principal = batch ? remaining : cents(f.get("principal"));
            const settlement: Settlement = {
              id: id(),
              part: part.id,
              date,
              account,
              principal,
              interest: cents(f.get("interest")),
              penalty: cents(f.get("penalty")),
              discount: cents(f.get("discount")),
              method: get(f, "method"),
              note: get(f, "notes"),
              batch: namedBatch ? label : undefined,
              batchId,
              adjustment:
                scope === "Mesmo rateio do título"
                  ? undefined
                  : {
                      center:
                        scope === "Centro de custo"
                          ? get(f, "adjustmentCenter")
                          : "",
                      vehicle:
                        scope === "Caminhão" ? get(f, "adjustmentVehicle") : "",
                      driver:
                        scope === "Motorista" ? get(f, "adjustmentDriver") : "",
                      employee:
                        scope === "Funcionário"
                          ? get(f, "adjustmentEmployee")
                          : "",
                    },
            };
            if (principal <= 0 || principal > remaining || net(settlement) < 0)
              throw Error("Confira o principal e o valor líquido da baixa.");
            title.settlements.push(settlement);
            log(
              title,
              namedBatch
                ? "Baixa em lote · " + label
                : batch
                  ? "Baixa em lote"
                  : "Baixa registrada",
            );
          }
        });
        done?.();
        toast.success("Baixa registrada.");
      }}
    >
      <Grid>
        {namedBatch && <Text label="Nome do lote" name="batch" required />}
        {!batch && (
          <Text
            label="Principal (R$)"
            name="principal"
            type="number"
            initial={partBalance(picks[0].title, picks[0].part) / 100}
            required
            min={0.01}
          />
        )}
        <Choice
          label="Banco ou caixa"
          name="account"
          options={state.accounts.filter((a) => a.active)}
          required
        />
        <Text
          label="Data da baixa"
          name="date"
          type="date"
          initial={today}
          required
        />
        <Choice
          label="Forma de pagamento"
          name="method"
          initial="Pix"
          options={methods}
          required
        />
        {!batch && (
          <>
            <Text
              label="Juros (R$)"
              name="interest"
              type="number"
              initial={0}
              min={0}
            />
            <Text
              label="Multa (R$)"
              name="penalty"
              type="number"
              initial={0}
              min={0}
            />
            <Text
              label="Desconto (R$)"
              name="discount"
              type="number"
              initial={0}
              min={0}
            />
          </>
        )}
      </Grid>
      {!batch && (
        <details className="fin-more">
          <summary>Apropriação dos ajustes</summary>
          <Grid>
            <Choice
              label="Distribuir juros, multa e desconto"
              value={scope}
              onChange={setScope}
              options={options([
                "Mesmo rateio do título",
                "Empresa",
                "Centro de custo",
                "Caminhão",
                "Motorista",
                "Funcionário",
              ])}
              required
            />
            {scope === "Centro de custo" && (
              <Choice
                label="Centro do ajuste"
                name="adjustmentCenter"
                options={state.centers}
                required
              />
            )}
            {scope === "Caminhão" && (
              <Choice
                label="Caminhão do ajuste"
                name="adjustmentVehicle"
                options={state.vehicles}
                required
              />
            )}
            {scope === "Funcionário" && (
              <Choice
                label="Funcionário do ajuste"
                name="adjustmentEmployee"
                options={state.employees}
                required
              />
            )}
            {scope === "Motorista" && (
              <Choice
                label="Motorista do ajuste"
                name="adjustmentDriver"
                options={state.drivers}
                required
              />
            )}
          </Grid>
        </details>
      )}
      <Notes />
    </FormDialog>
  );
}
export function TitleDetail({
  titleId,
  onClose,
  onEdit,
}: {
  titleId: string;
  onClose: () => void;
  onEdit?: (title: Title) => void;
}) {
  const state = useFinance(),
    title = state.titles.find((t) => t.id === titleId);
  const [part, setPart] = useState<Part | null>(null),
    [operation, setOperation] = useState<TitleOperation | null>(null),
    [edit, setEdit] = useState(false);
  const rule = title && state.rules.find((item) => item.id === ruleOf(title));
  if (!title)
    return (
      <Drawer
        open
        onOpenChange={(v) => !v && onClose()}
        title="Título indisponível"
      >
        <p>O registro não existe neste ambiente.</p>
      </Drawer>
    );
  return (
    <>
      <Drawer
        open
        onOpenChange={(v) => !v && onClose()}
        title={title.name}
        description={
          title.number + " · " + nameOf(state.partners, title.partner)
        }
        width="max-w-2xl"
      >
        <div className="fin-stack">
          <div className="fin-subhead">
            <Status value={titleStatus(title)} />
            <strong>{money(total(title))}</strong>
          </div>
          <Grid>
            <div>
              Saldo
              <br />
              <strong>{money(balance(title))}</strong>
            </div>
            <div>
              Competência
              <br />
              <strong>{labelDate(title.competence)}</strong>
            </div>
            <div>
              Emissão
              <br />
              <strong>{labelDate(title.issue)}</strong>
            </div>
            <div>
              Lançamento
              <br />
              <strong>{labelDate(title.entry)}</strong>
            </div>
            <div>
              Gerencial
              <br />
              <strong>{nameOf(state.categories, title.category)}</strong>
            </div>
            <div>
              Origem
              <br />
              <strong>
                {title.source}
                {title.sourceId ? " · " + title.sourceId.split("|")[0] : ""}
              </strong>
            </div>
          </Grid>
          {title.notes && <p className="fin-muted">{title.notes}</p>}
          <div className="fin-actions fin-actions-start">
            {title.stage === "draft" && (
              <>
                <Button
                  onClick={() => (onEdit ? onEdit(title) : setEdit(true))}
                >
                  Editar rascunho
                </Button>
                <Button onClick={() => setOperation({ kind: "post" })}>
                  Lançar título
                </Button>
              </>
            )}
            {title.stage !== "void" &&
              !title.settlements.some((s) => !s.reversed) && (
                <Button onClick={() => setOperation({ kind: "cancel" })}>
                  Cancelar título
                </Button>
              )}
          </div>
          {rule && (
            <Section
              title="Recorrência"
              description={rule.frequency + " · dia " + rule.day}
              actions={<Status value={rule.status} />}
            >
              <div className="fin-actions fin-actions-start">
                <Link className="q-pill" to={"/recorrencias?regra=" + rule.id}>
                  Consultar regra
                </Link>
                {rule.status !== "Encerrada" && (
                  <Button onClick={() => setOperation({ kind: "endRule" })}>
                    Encerrar recorrência
                  </Button>
                )}
              </div>
            </Section>
          )}
          <Section title="Parcelas">
            {title.parts.map((p, i) => (
              <div className="fin-line" key={p.id}>
                <div>
                  <strong>
                    Parcela {i + 1} · {labelDate(p.due)}
                  </strong>
                  <small>
                    {money(p.amount)} original · {money(partBalance(title, p))}{" "}
                    em aberto
                  </small>
                </div>
                {title.stage === "posted" && partBalance(title, p) > 0 && (
                  <Button size="sm" onClick={() => setPart(p)}>
                    Dar baixa
                  </Button>
                )}
              </div>
            ))}
          </Section>
          <Section title="Apropriações">
            {title.allocations.length ? (
              title.allocations.map((a) => (
                <div className="fin-line" key={a.id}>
                  <span>
                    {[
                      nameOf(state.centers, a.center),
                      nameOf(state.categories, a.category),
                      nameOf(state.vehicles, a.vehicle),
                      nameOf(state.drivers, a.driver),
                      nameOf(state.employees, a.employee),
                      nameOf(state.products, a.product),
                      a.freight,
                    ]
                      .filter((s) => s && s !== "—")
                      .join(" · ") || "Sem vínculo adicional"}
                  </span>
                  <Amount value={a.amount} />
                </div>
              ))
            ) : (
              <p className="fin-muted">Sem rateio adicional.</p>
            )}
          </Section>
          <Section title="Baixas e estornos">
            {title.settlements.length ? (
              title.settlements.map((s) => (
                <div className="fin-line" key={s.id}>
                  <div>
                    <strong>
                      {money(net(s))} · {labelDate(s.date)}
                    </strong>
                    <small>
                      {nameOf(state.accounts, s.account)} · {s.method}
                      {s.batch ? " · " + s.batch : ""}
                    </small>
                    <small>
                      Principal {money(s.principal)} · juros {money(s.interest)}{" "}
                      · multa {money(s.penalty)} · desconto {money(s.discount)}
                    </small>
                    {s.reversed && (
                      <small>
                        Estornada em {labelDate(s.reversed.date)} ·{" "}
                        {s.reversed.reason}
                      </small>
                    )}
                    {s.note && <small>{s.note}</small>}
                  </div>
                  {!s.reversed && (
                    <Button
                      size="sm"
                      onClick={() =>
                        setOperation({ kind: "reverse", key: s.id })
                      }
                    >
                      Estornar
                    </Button>
                  )}
                </div>
              ))
            ) : (
              <p className="fin-muted">Nenhuma baixa registrada.</p>
            )}
          </Section>
          <Origin title={title} />
          <Section title="Histórico">
            {[...title.history].reverse().map((event, i) => (
              <div className="fin-line" key={i}>
                <span>{event.action}</span>
                <small>{labelDate(event.date)}</small>
              </div>
            ))}
          </Section>
        </div>
      </Drawer>
      {edit && (
        <TitleEditor
          direction={title.direction}
          title={title}
          onClose={() => setEdit(false)}
        />
      )}
      {part && (
        <SettlementForm
          picks={[{ title, part }]}
          onClose={() => setPart(null)}
        />
      )}
      {operation && (
        <TitleCommand
          titleId={title.id}
          operation={operation}
          close={() => setOperation(null)}
        />
      )}
    </>
  );
}

type TitleOperation = {
  kind: "cancel" | "reverse" | "endRule" | "post";
  key?: string;
};

function TitleMenu({
  title,
  part,
  onEdit,
  onSettle,
  onCommand,
}: {
  title: Title;
  part?: Part;
  onEdit: () => void;
  onSettle: (part: Part) => void;
  onCommand: (operation: TitleOperation) => void;
}) {
  const state = useFinance();
  const rule = state.rules.find((item) => item.id === ruleOf(title));
  const settlements = title.settlements.filter((item) => !item.reversed);
  const cancel = title.stage !== "void" && !settlements.length;
  const canEnd = rule && rule.status !== "Encerrada";
  if (!part && !cancel && !settlements.length && !canEnd) return null;
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button size="icon" aria-label={"Ações de " + title.name}>
          <RiMoreLine aria-hidden="true" />
        </Button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="q-menu q-theme" sideOffset={6} align="end">
          {part && (
            <Menu.Item className="q-menu-item" onSelect={() => onSettle(part)}>
              {title.direction === "pagar"
                ? "Registrar pagamento"
                : "Registrar recebimento"}
            </Menu.Item>
          )}
          {title.stage === "draft" && (
            <>
              <Menu.Item className="q-menu-item" onSelect={onEdit}>
                Editar rascunho
              </Menu.Item>
              <Menu.Item
                className="q-menu-item"
                onSelect={() => onCommand({ kind: "post" })}
              >
                Lançar título
              </Menu.Item>
            </>
          )}
          {settlements.length > 0 && (
            <Menu.Label className="q-menu-label">Baixas ativas</Menu.Label>
          )}
          {settlements.map((settlement) => (
            <Menu.Item
              key={settlement.id}
              className="q-menu-item"
              onSelect={() =>
                onCommand({ kind: "reverse", key: settlement.id })
              }
            >
              Estornar {money(net(settlement))} · {labelDate(settlement.date)}
            </Menu.Item>
          ))}
          {cancel && (
            <Menu.Item
              className="q-menu-item"
              onSelect={() => onCommand({ kind: "cancel" })}
            >
              Cancelar título
            </Menu.Item>
          )}
          {canEnd && (
            <Menu.Item
              className="q-menu-item"
              onSelect={() => onCommand({ kind: "endRule" })}
            >
              Encerrar recorrência
            </Menu.Item>
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

function TitleCommand({
  titleId,
  operation,
  close,
}: {
  titleId: string;
  operation: TitleOperation;
  close: () => void;
}) {
  const labels = {
    cancel: "Cancelar título",
    reverse: "Estornar baixa",
    endRule: "Encerrar recorrência",
    post: "Lançar título",
  };
  return (
    <FormDialog
      title={labels[operation.kind]}
      action="Confirmar"
      onClose={close}
      description={
        operation.kind === "endRule"
          ? "Os títulos já gerados permanecem na carteira. A regra deixará de gerar novos títulos."
          : undefined
      }
      onSave={(form) => {
        const reason = get(form, "reason").trim();
        if (operation.kind !== "post" && !reason)
          throw Error("Informe o motivo.");
        update((data) => {
          const item = data.titles.find((t) => t.id === titleId);
          if (!item) throw Error("Título indisponível.");
          switch (operation.kind) {
            case "post":
              if (item.stage !== "draft")
                throw Error("O título já saiu do rascunho.");
              item.stage = "posted";
              log(item, "Título lançado");
              break;
            case "cancel": {
              if (item.stage === "void")
                throw Error("O título já foi cancelado.");
              if (item.settlements.some((s) => !s.reversed))
                throw Error("Estorne as baixas primeiro.");
              item.stage = "void";
              const payroll = data.payroll.find(
                (entry) => entry.title === item.id,
              );
              if (payroll) payroll.status = "Cancelada";
              log(item, "Cancelado · " + reason);
              break;
            }
            case "reverse": {
              const settlement = item.settlements.find(
                (s) => s.id === operation.key,
              );
              if (!settlement || settlement.reversed)
                throw Error("Baixa já estornada.");
              const date = get(form, "date");
              if (date < settlement.date || date > today)
                throw Error("Confira a data do estorno.");
              settlement.reversed = { date, reason };
              log(item, "Baixa estornada · " + reason);
              break;
            }
            case "endRule": {
              const rule = data.rules.find(
                (entry) => entry.id === ruleOf(item),
              );
              if (!rule || rule.status === "Encerrada")
                throw Error("A regra já foi encerrada ou está indisponível.");
              rule.status = "Encerrada";
              rule.active = false;
              log(item, "Recorrência encerrada · " + reason);
              break;
            }
          }
        });
        toast.success("Operação registrada.");
      }}
    >
      {operation.kind === "post" ? (
        <p>
          O título entrará na carteira com os valores e vencimentos cadastrados.
        </p>
      ) : (
        <Text label="Motivo" name="reason" required />
      )}
      {operation.kind === "reverse" && (
        <Text
          label="Data do estorno"
          name="date"
          type="date"
          initial={today}
          required
        />
      )}
    </FormDialog>
  );
}
