import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Drawer } from "@/components/ui/Overlay";
import { useFinance, update, reset } from "./store";
import { labelDate, money, newTitle, shift, sum } from "./model";
import {
  Button,
  Choice,
  CSV,
  FormDialog,
  Grid,
  List,
  Metrics,
  Open,
  PageHeader,
  Search,
  Section,
  Status,
  Text,
} from "./ui";
import { get, options } from "./form-utils";
import { TitleDetail } from "./wallet";
export function Integrations() {
  const [params, setParams] = useSearchParams();
  const detail = params.get("registro") || "";
  const setDetail = (id: string) =>
    setParams(id ? { registro: id } : {}, { replace: true });
  const state = useFinance(),
    [status, setStatus] = useState(""),
    [search, setSearch] = useState(""),
    [processFor, setProcessFor] = useState(""),
    [titleId, setTitleId] = useState("");
  const current = state.jobs.find((j) => j.id === detail);
  function run(f?: FormData) {
    let count = 0;
    update((s) => {
      for (const j of s.jobs.filter(
        (row) => row.status !== "Processado" && (!f || row.id === detail),
      )) {
        if (f) {
          j.partner = get(f, "partner");
          j.category = get(f, "category");
        }
        j.attempts++;
        if (!j.partner || !j.category) {
          j.status = "Requer revisão";
          j.reason = "Vincule parceiro e gerencial.";
          continue;
        }
        const sourceId = j.sourceId || j.id;
        const existing = s.titles.find(
          (title) => title.source === j.source && title.sourceId === sourceId,
        );
        if (existing) {
          j.title = existing.id;
          j.status = "Processado";
          j.reason = "";
          count++;
          continue;
        }
        const next = newTitle(
          {
            name: j.name,
            partner: j.partner,
            direction: j.direction,
            category: j.category,
            source: j.source,
            sourceId,
            competence: j.date,
            issue: j.date,
            entry: j.date,
          },
          j.amount,
          shift(
            j.date,
            j.direction === "pagar"
              ? s.settings.payableDays
              : s.settings.receivableDays,
          ),
        );
        s.titles.unshift(next);
        j.title = next.id;
        j.status = "Processado";
        j.reason = "";
        count++;
      }
    });
    toast.success(count + " integração(ões) processada(s).");
  }
  const rows = state.jobs.filter(
    (j) =>
      (j.name + " " + j.source).toLowerCase().includes(search.toLowerCase()) &&
      (!status || status === j.status),
  );
  return (
    <>
      <PageHeader
        title="Integrações"
        eyebrow="Origens operacionais"
        description="Consulte fretes, abastecimentos e despesas que originam títulos."
        actions={<Button onClick={() => run()}>Processar pendências</Button>}
        filters={{
          resultCount: rows.length,
          onReset: () => {
            setSearch("");
            setStatus("");
          },
          children: (
            <>
              <Search value={search} onChange={setSearch} />
              <Choice
                label="Situação"
                value={status}
                onChange={setStatus}
                options={options([
                  "Processado",
                  "Requer revisão",
                  "Pendente",
                  "Falha",
                ])}
                all="Todas"
              />
            </>
          ),
        }}
      />
      <Metrics
        items={["Processado", "Requer revisão", "Pendente", "Falha"].map(
          (label) => ({
            label,
            value: String(state.jobs.filter((j) => j.status === label).length),
          }),
        )}
      />
      <Section title="Fila de integrações">
        <List
          rows={rows}
          columns={[
            { key: "name", header: "Registro" },
            { key: "source", header: "Origem" },
            { key: "date", header: "Data", render: (j) => labelDate(j.date) },
            {
              key: "status",
              header: "Situação",
              render: (j) => <Status value={j.status} />,
            },
            { key: "attempts", header: "Tentativas" },
            {
              key: "actions",
              header: "",
              render: (j) => <Open onClick={() => setDetail(j.id)} />,
            },
          ]}
        />
      </Section>
      {current && (
        <Drawer
          open
          onOpenChange={(v) => {
            if (!v) {
              setProcessFor("");
              setDetail("");
            }
          }}
          title={current.name}
          description={current.source + " · " + money(current.amount)}
        >
          <div className="fin-stack">
            <Status value={current.status} />
            <p>{current.reason || "Registro integrado ao financeiro."}</p>
            {current.title ? (
              <Open
                label="Abrir título"
                onClick={() => setTitleId(current.title!)}
              />
            ) : (
              <Button onClick={() => setProcessFor(current.id)}>
                Revisar e reprocessar
              </Button>
            )}
          </div>
        </Drawer>
      )}
      {current && processFor === current.id && (
        <FormDialog
          title="Revisar integração"
          action="Reprocessar"
          onClose={() => setProcessFor("")}
          onSave={run}
        >
          <Choice
            label="Parceiro"
            name="partner"
            initial={current.partner}
            options={state.partners}
            required
          />
          <Choice
            label="Gerencial"
            name="category"
            initial={current.category}
            options={state.categories}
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
export function Settings() {
  const state = useFinance(),
    [edit, setEdit] = useState(false),
    [restore, setRestore] = useState(false);
  return (
    <>
      <PageHeader
        title="Configurações"
        eyebrow="Financeiro"
        description="Preferências usadas em lançamentos e integrações da demonstração."
      />
      <Section
        title="Prazos padrão"
        actions={<Button onClick={() => setEdit(true)}>Editar</Button>}
      >
        <Grid>
          <div>
            Recebimento
            <br />
            <strong>{state.settings.receivableDays} dias</strong>
          </div>
          <div>
            Pagamento
            <br />
            <strong>{state.settings.payableDays} dias</strong>
          </div>
        </Grid>
      </Section>
      <Section
        title="Dados locais"
        description="As alterações ficam salvas neste navegador."
      >
        <div className="fin-actions fin-actions-start">
          <CSV
            name="titulos-demonstracao"
            rows={state.titles.map((t) => ({
              titulo: t.name,
              origem: t.source,
              competencia: t.competence,
              direcao: t.direction,
              valor: sum(t.parts.map((p) => p.amount)) / 100,
            }))}
          />
          <Button onClick={() => setRestore(true)}>
            Restaurar dados de exemplo
          </Button>
        </div>
      </Section>
      {edit && (
        <FormDialog
          title="Prazos padrão"
          onClose={() => setEdit(false)}
          onSave={(f) => {
            const receivableDays = Number(get(f, "receivable")),
              payableDays = Number(get(f, "payable"));
            if (
              ![receivableDays, payableDays].every(
                (n) => Number.isInteger(n) && n >= 0 && n <= 365,
              )
            )
              throw Error("Informe prazos inteiros de 0 a 365 dias.");
            update((s) => {
              s.settings = { receivableDays, payableDays };
            });
            toast.success("Preferências salvas.");
          }}
        >
          <Grid>
            <Text
              name="receivable"
              label="Prazo a receber (dias)"
              type="number"
              initial={state.settings.receivableDays}
              min={0}
              max={365}
              required
            />
            <Text
              name="payable"
              label="Prazo a pagar (dias)"
              type="number"
              initial={state.settings.payableDays}
              min={0}
              max={365}
              required
            />
          </Grid>
        </FormDialog>
      )}
      {restore && (
        <FormDialog
          title="Restaurar dados de exemplo"
          description="As alterações feitas neste navegador serão substituídas pela amostra inicial."
          action="Restaurar amostra"
          onClose={() => setRestore(false)}
          onSave={() => {
            reset();
            toast.success("Dados de exemplo restaurados.");
          }}
        >
          <p>Confirme para reiniciar a demonstração.</p>
        </FormDialog>
      )}
    </>
  );
}
