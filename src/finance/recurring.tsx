import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Drawer } from "@/components/ui/Overlay";
import { useFinance, update } from "./store";
import {
  cents,
  generate,
  dueOccurrences,
  ruleOf,
  id,
  labelDate,
  money,
  month,
  sum,
  type Rule,
  type Direction,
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
  Status,
  Text,
} from "./ui";
import { get, options } from "./form-utils";
import { TitleDetail } from "./wallet";

export function Recurring() {
  const [params, setParams] = useSearchParams();
  const detail = params.get("regra") || "";
  const setDetail = (key: string) => setParams(key ? { regra: key } : {});
  const state = useFinance(),
    [competence, setCompetence] = useState(month),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState(""),
    [edit, setEdit] = useState(""),
    [generation, setGeneration] = useState<{
      id?: string;
      mode: "month" | "due";
    } | null>(null),
    [titleId, setTitleId] = useState("");
  const rows = state.rules.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) &&
      (!status || r.status === status),
  );
  const active = rows.filter((r) => r.status === "Ativa"),
    current = state.rules.find((r) => r.id === detail);
  const generated = state.titles.filter((t) => ruleOf(t) === detail);
  const pending = active.filter(
    (r) => dueOccurrences(state, r, competence).length > 0,
  );
  return (
    <>
      <PageHeader
        title="Recorrências"
        eyebrow="Rotinas financeiras"
        description="Organize custos fixos, receitas recorrentes e salários simples por competência."
        actions={<Add onClick={() => setEdit("new")}>Nova regra</Add>}
        filters={{
          resultCount: rows.length,
          onReset: () => {
            setCompetence(month);
            setSearch("");
            setStatus("");
          },
          children: (
            <>
              <CompetenceFilter value={competence} onChange={setCompetence} />
              <Search
                label="Nome da regra"
                value={search}
                onChange={setSearch}
              />
              <Choice
                label="Situação"
                value={status}
                onChange={setStatus}
                options={options(["Ativa", "Pausada", "Encerrada"])}
                all="Todas"
              />
            </>
          ),
        }}
      />
      <Metrics
        items={[
          { label: "Regras ativas", value: String(active.length) },
          {
            label: "Custos recorrentes",
            value: money(
              sum(
                active
                  .filter((r) => r.direction === "pagar")
                  .map((r) => r.amount),
              ),
            ),
          },
          {
            label: "Salários simples",
            value: money(
              sum(
                active
                  .filter((r) => r.kind === "Salário simples")
                  .map((r) => r.amount),
              ),
            ),
          },
          {
            label: "Regras a gerar",
            value: String(pending.length),
            detail: competence,
          },
        ]}
      />
      <Section
        title="Regras cadastradas"
        actions={
          <>
            <Button onClick={() => setGeneration({ mode: "month" })}>
              Gerar competência
            </Button>
            <Button onClick={() => setGeneration({ mode: "due" })}>
              Gerar pendências
            </Button>
          </>
        }
      >
        <List
          rows={rows}
          columns={[
            {
              key: "name",
              header: "Regra",
              sortable: true,
              render: (r) => (
                <>
                  <strong>{r.name}</strong>
                  <small>{r.kind}</small>
                </>
              ),
            },
            { key: "frequency", header: "Frequência" },
            { key: "day", header: "Vence no dia" },
            { key: "amount", header: "Valor", render: (r) => money(r.amount) },
            {
              key: "status",
              header: "Situação",
              render: (r) => <Status value={r.status} />,
            },
            {
              key: "actions",
              header: "",
              render: (r) => <Open onClick={() => setDetail(r.id)} />,
            },
          ]}
        />
      </Section>
      {current && (
        <Drawer
          open
          onOpenChange={(v) => !v && setDetail("")}
          title={current.name}
          description={
            current.frequency +
            " · dia " +
            current.day +
            " · " +
            money(current.amount)
          }
        >
          <div className="fin-stack">
            <Status value={current.status} />
            {current.employeeName && <p>Funcionário: {current.employeeName}</p>}
            <div className="fin-actions fin-actions-start">
              <Button onClick={() => setEdit(current.id)}>Editar</Button>
              {current.status === "Ativa" && (
                <Button
                  onClick={() =>
                    setGeneration({ mode: "month", id: current.id })
                  }
                >
                  Gerar esta regra
                </Button>
              )}
              {current.status !== "Encerrada" &&
                (["Ativa", "Pausada", "Encerrada"] as const)
                  .filter((s) => s !== current.status)
                  .map((status) => (
                    <Button
                      key={status}
                      onClick={() => {
                        update((d) => {
                          const rule = d.rules.find(
                            (r) => r.id === current.id,
                          )!;
                          rule.status = status;
                          rule.active = status === "Ativa";
                        });
                        toast.success("Regra atualizada.");
                      }}
                    >
                      {status === "Ativa"
                        ? "Retomar"
                        : status === "Pausada"
                          ? "Pausar"
                          : "Encerrar"}
                    </Button>
                  ))}
            </div>
            <Section title="Títulos gerados">
              {generated.length ? (
                generated.map((t) => (
                  <div className="fin-line" key={t.id}>
                    <span>
                      {labelDate(t.competence)} · {t.name}
                    </span>
                    <Open onClick={() => setTitleId(t.id)} />
                  </div>
                ))
              ) : (
                <p className="fin-muted">Nenhum título gerado nesta regra.</p>
              )}
            </Section>
          </div>
        </Drawer>
      )}
      {edit && (
        <RuleForm
          rule={state.rules.find((r) => r.id === edit)}
          close={() => setEdit("")}
        />
      )}
      {generation && (
        <FormDialog
          title={
            generation.mode === "month"
              ? "Gerar competência"
              : "Gerar competências pendentes"
          }
          description="Somente regras ativas. Uma ocorrência já gerada será ignorada."
          action="Gerar títulos"
          onClose={() => setGeneration(null)}
          onSave={(f) => {
            let count = 0;
            update((s) => {
              count = generate(
                s,
                get(f, "month"),
                generation.mode,
                generation.id,
              );
            });
            toast.success(count + " título(s) gerado(s).");
          }}
        >
          <Text
            label="Competência"
            name="month"
            type="month"
            initial={competence || month}
            required
          />
        </FormDialog>
      )}
      {titleId && (
        <TitleDetail titleId={titleId} onClose={() => setTitleId("")} />
      )}
    </>
  );
}
function RuleForm({ rule, close }: { rule?: Rule; close: () => void }) {
  const state = useFinance();
  const [kind, setKind] = useState(rule?.kind || "Custo fixo");
  return (
    <FormDialog
      title={rule ? "Editar regra" : "Nova regra recorrente"}
      wide
      onClose={close}
      onSave={(f) => {
        const day = Number(get(f, "day")),
          start = get(f, "start"),
          end = get(f, "end"),
          name = get(f, "name").trim();
        if (
          !name ||
          !Number.isInteger(day) ||
          day < 1 ||
          day > 31 ||
          (end && end < start)
        )
          throw Error("Confira nome, dia e vigência da regra.");
        const item: Rule = {
          id: rule?.id || id(),
          name,
          direction: get(f, "direction") as Direction,
          kind,
          employeeName:
            kind === "Salário simples"
              ? get(f, "employeeName").trim()
              : undefined,
          amount: cents(f.get("amount")),
          day,
          start,
          end,
          partner: get(f, "partner"),
          category: get(f, "category"),
          center: get(f, "center"),
          driver: get(f, "driver"),
          vehicle: get(f, "vehicle"),
          frequency: get(f, "frequency"),
          autoPost: f.has("auto"),
          active: rule?.status !== "Pausada" && rule?.status !== "Encerrada",
          status: rule?.status || "Ativa",
          notes: get(f, "notes"),
        };
        update((s) => {
          s.rules = [...s.rules.filter((r) => r.id !== item.id), item];
        });
        toast.success("Regra salva.");
      }}
    >
      <Grid>
        <Text label="Descrição" name="name" initial={rule?.name} required />
        <Choice
          name="kind"
          label="Tipo"
          value={kind}
          onChange={setKind}
          options={options([
            "Custo fixo",
            "Despesa recorrente",
            "Receita recorrente",
            "Salário simples",
            "Título recorrente",
          ])}
          required
        />
        {kind === "Salário simples" && (
          <Text
            label="Nome do funcionário"
            name="employeeName"
            initial={rule?.employeeName}
            required
          />
        )}
        <Choice
          name="direction"
          label="Direção"
          initial={rule?.direction || "pagar"}
          options={[
            { id: "pagar", name: "A pagar" },
            { id: "receber", name: "A receber" },
          ]}
          required
        />
        <Text
          label="Valor (R$)"
          name="amount"
          initial={rule ? rule.amount / 100 : undefined}
          type="number"
          min={0.01}
          required
        />
        <Choice
          label="Parceiro"
          name="partner"
          initial={rule?.partner}
          options={state.partners}
        />
        <Choice
          label="Gerencial"
          name="category"
          initial={rule?.category}
          options={state.categories}
          required
        />
        <Choice
          label="Centro"
          name="center"
          initial={rule?.center}
          options={state.centers}
        />
        <Choice
          label="Caminhão"
          name="vehicle"
          initial={rule?.vehicle}
          options={state.vehicles}
        />
        <Choice
          label="Motorista"
          name="driver"
          initial={rule?.driver}
          options={state.drivers}
        />
        <Choice
          label="Frequência"
          name="frequency"
          initial={rule?.frequency || "Mensal"}
          options={options(["Mensal", "Semanal", "Anual"])}
          required
        />
        <Text
          label="Dia do vencimento"
          name="day"
          initial={rule?.day || 10}
          type="number"
          min={1}
          max={31}
          required
        />
        <Text
          label="Competência inicial"
          name="start"
          initial={rule?.start || month}
          type="month"
          required
        />
        <Text
          label="Competência final"
          name="end"
          initial={rule?.end}
          type="month"
        />
      </Grid>
      <label>
        <input
          type="checkbox"
          name="auto"
          defaultChecked={rule?.autoPost ?? true}
        />{" "}
        Gerar títulos lançados
      </label>
      <Notes initial={rule?.notes} />
    </FormDialog>
  );
}
