import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Drawer } from "@/components/ui/Overlay";
import { useFinance, update } from "./store";
import {
  categoryNature,
  cents,
  id,
  labelDate,
  money,
  movements,
  nameOf,
  sum,
  today,
  type Kind,
  type AccountNature,
} from "./model";
import {
  Add,
  Button,
  Choice,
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
import { PartnerForm } from "./wallet";

type Registry = "accounts" | "categories" | "centers" | "partners";
const titles = {
  accounts: "Bancos e Caixas",
  categories: "Gerenciais",
  centers: "Apropriações",
  partners: "Parceiros",
};
const subtitles = {
  accounts: "Contas correntes, caixas e carteiras dos motoristas.",
  categories: "Plano de contas e classificação do resultado.",
  centers: "Centros de custo para receitas e despesas.",
  partners: "Clientes, fornecedores, remetentes e destinatários.",
};
const groups: Record<Kind, string> = {
  unclassified: "Sem classificação",
  discountsObtained: "Descontos obtidos",
  revenue: "Receita bruta",
  deduction: "Dedução da receita",
  cost: "Custo variável",
  expense: "Despesa operacional",
  financial: "Resultado financeiro",
  nonoperating: "Não operacional",
  tax: "Impostos sobre o lucro",
  depreciation: "Depreciação / amortização",
};
export function RegistryPage({ kind }: { kind: Registry }) {
  const state = useFinance(),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState(""),
    [editing, setEditing] = useState(""),
    [detail, setDetail] = useState("");
  const rows = state[kind].filter(
    (row) =>
      (row.name + ("code" in row ? " " + row.code : ""))
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (!status || String(row.active) === status),
  );
  const selected = state[kind].find((row) => row.id === detail);
  const moves = movements(state);
  const balance = (key: string) =>
    (state.accounts.find((a) => a.id === key)?.opening || 0) +
    sum(moves.filter((m) => m.account === key).map((m) => m.amount));
  return (
    <>
      <PageHeader
        eyebrow="Cadastros financeiros"
        title={titles[kind]}
        description={subtitles[kind]}
        actions={<Add onClick={() => setEditing("new")}>Adicionar</Add>}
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
                options={[
                  { id: "true", name: "Ativos" },
                  { id: "false", name: "Inativos" },
                ]}
                all="Todas"
              />
            </>
          ),
        }}
      />
      {kind === "accounts" && (
        <Metrics
          items={[
            {
              label: "Saldo de todas as contas",
              value: money(sum(state.accounts.map((a) => balance(a.id)))),
            },
            {
              label: "Contas ativas",
              value: String(state.accounts.filter((a) => a.active).length),
            },
            {
              label: "Caixa dos motoristas",
              value: money(
                sum(
                  state.accounts
                    .filter((a) => a.type === "Carteira do motorista")
                    .map((a) => balance(a.id)),
                ),
              ),
            },
          ]}
        />
      )}
      <Section title="Cadastros">
        <List
          rows={rows}
          columns={[
            {
              key: "name",
              header: "Nome",
              sortable: true,
              render: (r) => (
                <>
                  <strong>{r.name}</strong>
                  {"parent" in r && r.parent && (
                    <small>
                      {nameOf(
                        kind === "categories"
                          ? state.categories
                          : state.centers,
                        r.parent,
                      )}
                    </small>
                  )}
                </>
              ),
            },
            {
              key: "info",
              header:
                kind === "accounts"
                  ? "Tipo"
                  : kind === "partners"
                    ? "Papel"
                    : "Código",
              render: (r) =>
                "type" in r
                  ? r.type
                  : "role" in r
                    ? r.role
                    : "code" in r
                      ? r.code
                      : "—",
            },
            {
              key: "extra",
              header:
                kind === "accounts"
                  ? "Saldo"
                  : kind === "partners"
                    ? "Prazo"
                    : "Classificação",
              render: (r) =>
                kind === "accounts"
                  ? money(balance(r.id))
                  : "days" in r
                    ? r.days + " dias"
                    : "kind" in r
                      ? categoryNature(r) + " · " + groups[r.kind]
                      : "parent" in r
                        ? nameOf(state.centers, r.parent)
                        : "—",
            },
            {
              key: "active",
              header: "Situação",
              render: (r) => <Status value={r.active ? "Ativo" : "Inativo"} />,
            },
            {
              key: "actions",
              header: "",
              render: (r) => <Open onClick={() => setDetail(r.id)} />,
            },
          ]}
        />
      </Section>
      {selected && (
        <Drawer
          open
          onOpenChange={(v) => !v && setDetail("")}
          title={selected.name}
          description={titles[kind]}
        >
          <div className="fin-stack">
            <Status value={selected.active ? "Ativo" : "Inativo"} />
            {"type" in selected && (
              <>
                <Grid>
                  <div>
                    {selected.type}
                    <br />
                    <strong>{selected.bank || "Sem banco"}</strong>
                  </div>
                  <div>
                    Agência e conta
                    <br />
                    <strong>
                      {selected.agency || "—"} / {selected.number || "—"}
                    </strong>
                  </div>
                  <div>
                    Saldo inicial
                    <br />
                    <strong>{money(selected.opening)}</strong>
                  </div>
                  <div>
                    Data da abertura
                    <br />
                    <strong>{labelDate(selected.openingDate)}</strong>
                  </div>
                </Grid>
                <Link
                  className="q-pill"
                  to={"/fluxo-caixa?conta=" + selected.id}
                >
                  Consultar movimentos
                </Link>
              </>
            )}
            {"role" in selected && (
              <p>
                {selected.role} · {selected.document || "Sem documento"} · prazo{" "}
                {selected.days} dias
              </p>
            )}
            {"code" in selected && (
              <p>
                Código {selected.code}
                {"kind" in selected ? " · " + groups[selected.kind] : ""} ·
                Superior{" "}
                {nameOf(
                  kind === "categories" ? state.categories : state.centers,
                  selected.parent,
                )}
              </p>
            )}
            {"kind" in selected && (
              <p>
                Tipo {categoryNature(selected)} · Saldo normal{" "}
                {["Ativo", "Despesa"].includes(categoryNature(selected))
                  ? "devedor"
                  : "credor"}
              </p>
            )}
            {"system" in selected && selected.system ? (
              <p className="fin-muted">Cadastro estrutural do sistema.</p>
            ) : (
              <Button onClick={() => setEditing(selected.id)}>
                Editar cadastro
              </Button>
            )}
          </div>
        </Drawer>
      )}
      {editing &&
        (kind === "partners" ? (
          <PartnerForm
            role="Cliente"
            partnerId={editing}
            close={() => setEditing("")}
          />
        ) : (
          <RegistryForm
            kind={kind}
            edit={editing}
            close={() => setEditing("")}
          />
        ))}
    </>
  );
}
function RegistryForm({
  kind,
  edit,
  close,
}: {
  kind: Exclude<Registry, "partners">;
  edit: string;
  close: () => void;
}) {
  const state = useFinance(),
    old = state[kind].find((r) => r.id === edit);
  const account = state.accounts.find((r) => r.id === edit),
    category = state.categories.find((r) => r.id === edit),
    center = state.centers.find((r) => r.id === edit);
  return (
    <FormDialog
      title={old ? "Editar cadastro" : "Adicionar cadastro"}
      onClose={close}
      onSave={(f) => {
        const key = old?.id || id(),
          name = get(f, "name").trim(),
          active = f.has("active");
        if (!name) throw Error("Informe um nome.");
        update((s) => {
          if (kind === "accounts") {
            s.accounts = [
              ...s.accounts.filter((a) => a.id !== key),
              {
                id: key,
                name,
                active,
                type: get(f, "type"),
                bank: get(f, "bank"),
                agency: get(f, "agency"),
                number: get(f, "number"),
                opening: account?.opening ?? cents(f.get("opening")),
                openingDate: account?.openingDate || get(f, "openingDate"),
              },
            ];
            return;
          }
          const code = get(f, "code").trim(),
            parent = get(f, "parent");
          if (!code || s[kind].some((r) => r.id !== key && r.code === code))
            throw Error("Informe um código único.");
          let ancestor = parent;
          const visited = new Set([key]);
          while (ancestor) {
            if (visited.has(ancestor))
              throw Error("O cadastro superior criaria um ciclo.");
            visited.add(ancestor);
            ancestor = s[kind].find((r) => r.id === ancestor)?.parent || "";
          }
          const row = { id: key, name, active, code, parent, system: false };
          if (kind === "categories")
            s.categories = [
              ...s.categories.filter((r) => r.id !== key),
              {
                ...row,
                kind: get(f, "kind") as Kind,
                nature: get(f, "nature") as AccountNature,
              },
            ];
          else s.centers = [...s.centers.filter((r) => r.id !== key), row];
        });
        toast.success("Cadastro salvo.");
      }}
    >
      <Grid>
        <Text label="Nome" name="name" initial={old?.name} required />
        {kind === "accounts" ? (
          <>
            <Choice
              label="Tipo de conta"
              name="type"
              options={options([
                "Conta corrente",
                "Poupança",
                "Caixa",
                "Carteira do motorista",
                "Outra",
              ])}
              initial={account?.type || "Conta corrente"}
              required
            />
            <Text label="Banco" name="bank" initial={account?.bank} />
            <Text label="Agência" name="agency" initial={account?.agency} />
            <Text
              label="Número da conta"
              name="number"
              initial={account?.number}
            />
            {account ? (
              <div>
                <small>Saldo inicial em {labelDate(account.openingDate)}</small>
                <p>
                  <strong>{money(account.opening)}</strong>
                </p>
              </div>
            ) : (
              <>
                <Text
                  label="Saldo inicial (R$)"
                  name="opening"
                  type="number"
                  initial={0}
                  required
                />
                <Text
                  label="Data da abertura"
                  name="openingDate"
                  type="date"
                  initial={today}
                  required
                />
              </>
            )}
          </>
        ) : (
          <>
            <Text
              label="Código"
              name="code"
              initial={category?.code || center?.code}
              required
            />
            <Choice
              label="Cadastro superior"
              name="parent"
              initial={category?.parent || center?.parent}
              options={state[kind].filter((r) => r.id !== edit)}
            />
            {kind === "categories" && (
              <>
                <Choice
                  label="Tipo de gerencial"
                  name="nature"
                  initial={category ? categoryNature(category) : "Despesa"}
                  options={options(["Receita", "Despesa", "Ativo", "Passivo"])}
                  required
                />
                <Choice
                  label="Grupo da DRE"
                  name="kind"
                  initial={category?.kind || "expense"}
                  options={Object.entries(groups).map(([id, name]) => ({
                    id,
                    name,
                  }))}
                  required
                />
              </>
            )}
          </>
        )}
      </Grid>
      <label>
        <input
          type="checkbox"
          name="active"
          defaultChecked={old?.active ?? true}
        />{" "}
        Cadastro ativo
      </label>
    </FormDialog>
  );
}
