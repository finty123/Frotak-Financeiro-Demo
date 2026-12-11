import { useState } from "react";
import { toast } from "sonner";
import { Drawer } from "@/components/ui/Overlay";
import { useFinance, update } from "./store";
import {
  cents,
  createPayroll,
  postPayroll,
  dueIn,
  id,
  labelDate,
  money,
  month,
  monthShift,
  nameOf,
  newTitle,
  payrollStatus,
  payrollTotals,
  sum,
  today,
  type Payroll,
  type Advance,
} from "./model";
import {
  Add,
  Button,
  Choice,
  CompetenceFilter,
  FormDialog,
  Grid,
  List,
  Metrics,
  Notes,
  Open,
  PageHeader,
  Search,
  Section,
  Segments,
  Status,
  Text,
} from "./ui";
import { get, options } from "./form-utils";
import { TitleDetail } from "./wallet";
const itemTypes = [
  "Salário base",
  "Comissão",
  "Hora extra",
  "Diária",
  "Bônus",
  "Adicional",
  "Benefício",
  "Outro provento",
  "Adiantamento",
  "Desconto",
  "Outro desconto",
];
type FormKind = "employee" | "payroll" | "advance" | "item" | "void";

function transition(entry: Payroll, status: Payroll["status"]) {
  try {
    update((s) => {
      const p = s.payroll.find((row) => row.id === entry.id)!;
      if (
        (status === "Calculada" &&
          !["Rascunho", "Calculada"].includes(p.status)) ||
        (status === "Aprovada" && p.status !== "Calculada") ||
        (status === "Lançada" && p.status !== "Aprovada")
      )
        throw Error("Conclua a etapa anterior da folha.");
      if (status === "Lançada") {
        const employee = s.employees.find((e) => e.id === p.employee);
        if (!employee) throw Error("Funcionário indisponível.");
        postPayroll(s, p, employee);
      }
      p.status = status;
    });
    toast.success("Folha atualizada.");
  } catch (e) {
    toast.error((e as Error).message);
  }
}
export function PayrollPage() {
  const state = useFinance(),
    [tab, setTab] = useState("Folha"),
    [competence, setCompetence] = useState(month),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState(""),
    [employeeFilter, setEmployeeFilter] = useState(""),
    [job, setJob] = useState(""),
    [center, setCenter] = useState("");
  const [dialog, setDialog] = useState<{ kind: FormKind; key?: string } | null>(
      null,
    ),
    [detail, setDetail] = useState(""),
    [titleId, setTitleId] = useState("");
  const employees = state.employees.filter((e) =>
    e.name.toLowerCase().includes(search.toLowerCase()),
  );
  const advances = state.advances.filter((a) =>
    (a.name + " " + nameOf(state.employees, a.employee))
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const entries = state.payroll.filter(
    (p) =>
      p.month === competence &&
      (!employeeFilter || p.employee === employeeFilter) &&
      (!status || payrollStatus(p, state) === status) &&
      employees.some(
        (e) =>
          e.id === p.employee &&
          (!job || e.job === job) &&
          (!center || e.center === center),
      ),
  );
  const totals = entries.map((p) => ({
    ...payrollTotals(p),
    status: payrollStatus(p, state),
  }));
  const selected = state.payroll.find((p) => p.id === detail);
  return (
    <>
      <PageHeader
        title="Salários"
        eyebrow="Gestão de pessoas"
        description="Folhas, proventos, descontos, adiantamentos e obrigações geradas."
        actions={
          <Add
            onClick={() =>
              setDialog({
                kind:
                  tab === "Folha"
                    ? "payroll"
                    : tab === "Funcionários"
                      ? "employee"
                      : "advance",
              })
            }
          >
            {tab === "Folha"
              ? "Nova folha"
              : tab === "Funcionários"
                ? "Novo funcionário"
                : "Novo adiantamento"}
          </Add>
        }
        filters={{
          resultCount:
            tab === "Folha"
              ? entries.length
              : tab === "Funcionários"
                ? employees.length
                : advances.length,
          onReset: () => {
            setCompetence(month);
            setSearch("");
            setStatus("");
            setEmployeeFilter("");
            setJob("");
            setCenter("");
          },
          children: (
            <>
              {tab === "Folha" && (
                <CompetenceFilter value={competence} onChange={setCompetence} />
              )}
              <Search
                label={
                  tab === "Adiantamentos"
                    ? "Funcionário ou descrição"
                    : "Buscar funcionário"
                }
                value={search}
                onChange={setSearch}
              />
              {tab === "Folha" && (
                <>
                  <Choice
                    label="Situação"
                    value={status}
                    onChange={setStatus}
                    options={options([
                      "Rascunho",
                      "Calculada",
                      "Aprovada",
                      "Lançada",
                      "Paga",
                      "Cancelada",
                    ])}
                    all="Todas"
                  />
                  <Choice
                    label="Funcionário"
                    value={employeeFilter}
                    onChange={setEmployeeFilter}
                    options={state.employees}
                    all="Todos"
                  />
                  <Choice
                    label="Função"
                    value={job}
                    onChange={setJob}
                    options={options(
                      [...new Set(state.employees.map((e) => e.job))].filter(
                        Boolean,
                      ),
                    )}
                    all="Todas"
                  />
                  <Choice
                    label="Centro de custo"
                    value={center}
                    onChange={setCenter}
                    options={state.centers}
                    all="Todos"
                  />
                </>
              )}
            </>
          ),
        }}
      />
      <Segments
        label="Gestão da folha"
        options={["Folha", "Funcionários", "Adiantamentos"]}
        value={tab}
        onChange={(v) => {
          setTab(v);
          setSearch("");
        }}
      />
      {tab === "Folha" && (
        <Metrics
          items={[
            {
              label: "Líquido da folha",
              value: money(sum(totals.map((p) => p.net))),
            },
            { label: "Bruto", value: money(sum(totals.map((p) => p.gross))) },
            {
              label: "Descontos",
              value: money(sum(totals.map((p) => p.discounts))),
            },
            {
              label: "Pago no recorte",
              value: money(
                sum(
                  totals.filter((p) => p.status === "Paga").map((p) => p.net),
                ),
              ),
              detail:
                "A pagar " +
                money(
                  sum(
                    totals
                      .filter((p) => !["Paga", "Cancelada"].includes(p.status))
                      .map((p) => p.net),
                  ),
                ),
            },
          ]}
        />
      )}
      <Section title={tab === "Folha" ? "Folhas por competência" : tab}>
        {tab === "Folha" ? (
          <List
            rows={entries}
            columns={[
              {
                key: "employee",
                header: "Funcionário",
                render: (p) => nameOf(state.employees, p.employee),
              },
              {
                key: "due",
                header: "Vencimento",
                sortable: true,
                render: (p) => labelDate(p.due),
              },
              {
                key: "net",
                header: "Líquido",
                render: (p) => money(payrollTotals(p).net),
              },
              {
                key: "status",
                header: "Situação",
                render: (p) => <Status value={payrollStatus(p, state)} />,
              },
              {
                key: "actions",
                header: "",
                render: (p) => <Open onClick={() => setDetail(p.id)} />,
              },
            ]}
          />
        ) : tab === "Funcionários" ? (
          <List
            rows={employees}
            columns={[
              { key: "name", header: "Nome", sortable: true },
              { key: "job", header: "Função" },
              {
                key: "salary",
                header: "Salário base",
                render: (e) => money(e.salary),
              },
              {
                key: "active",
                header: "Situação",
                render: (e) => (
                  <Status value={e.active ? "Ativo" : "Inativo"} />
                ),
              },
              {
                key: "actions",
                header: "",
                render: (e) => (
                  <Open
                    label="Editar"
                    onClick={() => setDialog({ kind: "employee", key: e.id })}
                  />
                ),
              },
            ]}
          />
        ) : (
          <List
            rows={advances}
            columns={[
              { key: "name", header: "Descrição" },
              {
                key: "employee",
                header: "Funcionário",
                render: (a) => nameOf(state.employees, a.employee),
              },
              { key: "date", header: "Data", render: (a) => labelDate(a.date) },
              {
                key: "amount",
                header: "Valor",
                render: (a) => money(a.amount),
              },
              {
                key: "status",
                header: "Situação",
                render: (a) => (
                  <Status
                    value={
                      state.payroll.some(
                        (p) =>
                          p.status !== "Cancelada" &&
                          p.items.some((i) => i.advance === a.id),
                      )
                        ? "Aplicado"
                        : "Disponível"
                    }
                  />
                ),
              },
              {
                key: "actions",
                header: "",
                render: (a) =>
                  a.title ? (
                    <Open onClick={() => setTitleId(a.title!)} />
                  ) : null,
              },
            ]}
          />
        )}
      </Section>
      {selected && (
        <Drawer
          open
          onOpenChange={(v) => !v && setDetail("")}
          title={nameOf(state.employees, selected.employee)}
          description={
            "Folha de " + selected.month + " · " + labelDate(selected.due)
          }
        >
          <div className="fin-stack">
            <Status value={payrollStatus(selected, state)} />
            <Grid>
              {Object.entries(payrollTotals(selected)).map(([k, v]) => (
                <div key={k}>
                  {k === "gross"
                    ? "Bruto"
                    : k === "discounts"
                      ? "Descontos"
                      : "Líquido"}
                  <br />
                  <strong>{money(v)}</strong>
                </div>
              ))}
            </Grid>
            <Section title="Proventos e descontos">
              {selected.items.map((i) => (
                <div key={i.id} className="fin-line">
                  <div>
                    <strong>{i.name}</strong>
                    <small>{i.type}</small>
                  </div>
                  <span>
                    {money(i.deduction ? -i.amount : i.amount)}{" "}
                    {!["Lançada", "Cancelada"].includes(selected.status) && (
                      <Button
                        size="sm"
                        onClick={() =>
                          update((s) => {
                            const row = s.payroll.find(
                              (p) => p.id === selected.id,
                            )!;
                            row.items = row.items.filter(
                              (item) => item.id !== i.id,
                            );
                            row.status = "Rascunho";
                          })
                        }
                      >
                        Remover
                      </Button>
                    )}
                  </span>
                </div>
              ))}
            </Section>
            <div className="fin-actions fin-actions-start">
              {!["Lançada", "Cancelada"].includes(selected.status) && (
                <Button
                  onClick={() => setDialog({ kind: "item", key: selected.id })}
                >
                  Adicionar item
                </Button>
              )}
              {["Rascunho", "Calculada"].includes(selected.status) && (
                <Button onClick={() => transition(selected, "Calculada")}>
                  Calcular
                </Button>
              )}
              {selected.status === "Calculada" && (
                <Button onClick={() => transition(selected, "Aprovada")}>
                  Aprovar
                </Button>
              )}
              {selected.status === "Aprovada" && (
                <Button
                  variant="primary"
                  onClick={() => transition(selected, "Lançada")}
                >
                  Lançar em A Pagar
                </Button>
              )}
              {selected.status !== "Cancelada" && (
                <Button
                  onClick={() => setDialog({ kind: "void", key: selected.id })}
                >
                  Cancelar folha
                </Button>
              )}
              {selected.title && (
                <Open
                  label="Título gerado"
                  onClick={() => setTitleId(selected.title!)}
                />
              )}
            </div>
          </div>
        </Drawer>
      )}
      {dialog && (
        <PayrollForm
          kind={dialog.kind}
          itemId={dialog.key}
          competence={competence}
          close={() => setDialog(null)}
        />
      )}
      {titleId && (
        <TitleDetail titleId={titleId} onClose={() => setTitleId("")} />
      )}
    </>
  );
}
function PayrollForm({
  kind,
  itemId,
  competence,
  close,
}: {
  kind: FormKind;
  itemId?: string;
  competence: string;
  close: () => void;
}) {
  const state = useFinance(),
    employee = state.employees.find((e) => e.id === itemId),
    pay = state.payroll.find((p) => p.id === itemId);
  const [type, setType] = useState("Outro provento"),
    [advanceId, setAdvanceId] = useState(""),
    [workerId, setWorkerId] = useState(""),
    [payMonth, setPayMonth] = useState(competence || month),
    [launchSalary, setLaunchSalary] = useState(!employee);
  const worker = state.employees.find((e) => e.id === workerId);
  const available = (key: string) =>
    !state.payroll.some(
      (p) =>
        payrollStatus(p, state) !== "Cancelada" &&
        p.items.some((i) => i.advance === key),
    );
  const advanceOptions = state.advances.filter(
    (a) => a.employee === pay?.employee && available(a.id),
  );
  const titles = {
    employee: employee ? "Editar funcionário" : "Novo funcionário",
    payroll: "Nova folha",
    advance: "Novo adiantamento",
    item: "Adicionar provento ou desconto",
    void: "Cancelar folha",
  };
  return (
    <FormDialog
      title={titles[kind]}
      onClose={close}
      onSave={(f) => {
        update((s) => {
          if (kind === "employee") {
            const name = get(f, "name").trim(),
              payDay = Number(get(f, "payDay"));
            if (!name || !Number.isInteger(payDay) || payDay < 1 || payDay > 31)
              throw Error("Confira o nome e o dia de pagamento.");
            const item = {
              id: employee?.id || id(),
              name,
              active: f.has("active"),
              salary: cents(f.get("salary")),
              job: get(f, "job"),
              driver: get(f, "driver"),
              center: get(f, "center"),
              category: get(f, "category"),
              admission: get(f, "admission"),
              payDay,
              notes: get(f, "notes"),
            };
            s.employees = [
              ...s.employees.filter((e) => e.id !== item.id),
              item,
            ];
            if (!employee && launchSalary) {
              const due = get(f, "firstPayment");
              const entry = createPayroll(s, item, due.slice(0, 7), due);
              entry.status = "Aprovada";
              postPayroll(s, entry, item);
            }
            return;
          }
          if (kind === "payroll") {
            const current = s.employees.find((e) => e.id === workerId);
            if (!current) throw Error("Selecione um funcionário.");
            createPayroll(s, current, payMonth, get(f, "due"));
            return;
          }
          if (kind === "advance") {
            const worker = s.employees.find(
                (e) => e.id === get(f, "employee"),
              )!,
              amount = cents(f.get("amount")),
              date = get(f, "date");
            const item: Advance = {
              id: id(),
              name: get(f, "name"),
              employee: worker.id,
              amount,
              date,
            };
            const account = get(f, "account");
            if (account) {
              if (date > today)
                throw Error("A data de pagamento não pode ser futura.");
              const title = newTitle(
                {
                  name: "Adiantamento · " + worker.name,
                  direction: "pagar",
                  partner: "",
                  category: worker.category,
                  source: "Folha",
                  sourceId: item.id,
                  competence: date,
                },
                amount,
                date,
              );
              title.settlements.push({
                id: id(),
                part: title.parts[0].id,
                principal: amount,
                date,
                account,
                interest: 0,
                penalty: 0,
                discount: 0,
                method: "Pix",
                note: item.name,
              });
              item.title = title.id;
              s.titles.unshift(title);
            }
            s.advances.unshift(item);
            return;
          }
          const row = s.payroll.find((p) => p.id === itemId)!;
          if (kind === "void") {
            const title = s.titles.find((t) => t.id === row.title);
            if (title?.settlements.some((x) => !x.reversed))
              throw Error("Estorne as baixas do título vinculado primeiro.");
            if (title) {
              title.stage = "void";
              title.history.push({
                date: today,
                action: "Folha cancelada · " + get(f, "reason"),
              });
            }
            row.status = "Cancelada";
            return;
          }
          const advance = s.advances.find((a) => a.id === advanceId);
          if (
            type === "Adiantamento" &&
            (!advance ||
              s.payroll.some(
                (p) =>
                  payrollStatus(p, s) !== "Cancelada" &&
                  p.items.some((i) => i.advance === advance.id),
              ))
          )
            throw Error("Selecione um adiantamento disponível.");
          const amount =
            type === "Adiantamento" ? advance!.amount : cents(f.get("amount"));
          row.items.push({
            id: id(),
            name: get(f, "name") || advance?.name || type,
            type,
            amount,
            deduction: ["Adiantamento", "Desconto", "Outro desconto"].includes(
              type,
            ),
            advance: type === "Adiantamento" ? advanceId : undefined,
          });
          row.status = "Rascunho";
        });
        toast.success(
          kind === "employee" && !employee && launchSalary
            ? "Funcionário cadastrado e salário lançado."
            : "Alteração salva.",
        );
      }}
    >
      {kind === "employee" ? (
        <>
          {!employee && (
            <div className="fin-stack">
              <label>
                <input
                  type="checkbox"
                  checked={launchSalary}
                  onChange={(e) => setLaunchSalary(e.target.checked)}
                />{" "}
                Lançar primeiro salário ao salvar
              </label>
              {launchSalary && (
                <Text
                  label="Vencimento do primeiro salário"
                  name="firstPayment"
                  type="date"
                  initial={today}
                  required
                />
              )}
            </div>
          )}
          <Grid>
            <Text label="Nome" name="name" initial={employee?.name} required />
            <Text label="Função" name="job" initial={employee?.job} />
            <Text
              label="Salário base (R$)"
              name="salary"
              type="number"
              initial={employee ? employee.salary / 100 : undefined}
              min={0.01}
              required
            />
            <Text
              label="Dia padrão de pagamento"
              name="payDay"
              type="number"
              initial={employee?.payDay || 5}
              min={1}
              max={31}
              required
            />
            <Text
              label="Admissão"
              name="admission"
              type="date"
              initial={employee?.admission}
            />
            <Choice
              label="Motorista"
              name="driver"
              initial={employee?.driver}
              options={state.drivers}
            />
            <Choice
              label="Centro de custo"
              name="center"
              initial={employee?.center}
              options={state.centers}
            />
            <Choice
              label="Gerencial"
              name="category"
              initial={employee?.category || "s"}
              options={state.categories}
              required
            />
          </Grid>
          <label>
            <input
              type="checkbox"
              name="active"
              defaultChecked={employee?.active ?? true}
            />{" "}
            Funcionário ativo
          </label>
          <Notes initial={employee?.notes} />
        </>
      ) : kind === "payroll" ? (
        <Grid>
          <Choice
            label="Funcionário"
            value={workerId}
            onChange={setWorkerId}
            options={state.employees.filter((e) => e.active)}
            required
          />
          <label className="q-field">
            <span>Competência</span>
            <input
              type="month"
              value={payMonth}
              onChange={(e) => setPayMonth(e.target.value)}
              required
            />
          </label>
          <Text
            key={workerId + payMonth}
            label="Vencimento"
            type="date"
            name="due"
            initial={dueIn(
              monthShift(payMonth || month, 1),
              worker?.payDay || 5,
            )}
            required
          />
        </Grid>
      ) : kind === "advance" ? (
        <Grid>
          <Choice
            label="Funcionário"
            name="employee"
            options={state.employees.filter((e) => e.active)}
            required
          />
          <Text label="Descrição" name="name" required />
          <Text
            label="Valor (R$)"
            name="amount"
            type="number"
            required
            min={0.01}
          />
          <Text label="Data" name="date" type="date" initial={today} required />
          <Choice
            label="Conta para registrar pagamento"
            name="account"
            options={state.accounts.filter((a) => a.active)}
            all="Apenas cadastrar o adiantamento"
          />
        </Grid>
      ) : kind === "void" ? (
        <Text label="Motivo" name="reason" required />
      ) : (
        <Grid>
          <Choice
            label="Tipo do item"
            value={type}
            onChange={setType}
            options={options(itemTypes)}
            required
          />
          <Text
            label="Descrição"
            name="name"
            required={type !== "Adiantamento"}
          />
          {type === "Adiantamento" ? (
            <Choice
              label="Adiantamento disponível"
              value={advanceId}
              onChange={setAdvanceId}
              options={advanceOptions.map((a) => ({
                id: a.id,
                name: a.name + " · " + money(a.amount),
              }))}
              required
            />
          ) : (
            <Text
              label="Valor (R$)"
              name="amount"
              type="number"
              min={0.01}
              required
            />
          )}
        </Grid>
      )}
    </FormDialog>
  );
}
