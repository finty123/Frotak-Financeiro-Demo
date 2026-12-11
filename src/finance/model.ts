export type Direction = "receber" | "pagar";
export type Source =
  | "Manual"
  | "Frete"
  | "Abastecimento"
  | "Despesa de viagem"
  | "Vale"
  | "Diária"
  | "Folha"
  | "Recorrência";
export type Kind =
  | "revenue"
  | "deduction"
  | "discountsObtained"
  | "cost"
  | "expense"
  | "financial"
  | "nonoperating"
  | "tax"
  | "depreciation"
  | "unclassified";
export type AccountNature = "Receita" | "Despesa" | "Ativo" | "Passivo";
export interface Reference {
  id: string;
  name: string;
  active: boolean;
}
export interface Partner extends Reference {
  role: string;
  document: string;
  days: number;
}
export interface Category extends Reference {
  code: string;
  kind: Kind;
  nature?: AccountNature;
  parent: string;
  system: boolean;
}
export interface Center extends Reference {
  code: string;
  parent: string;
  system: boolean;
}
export interface Account extends Reference {
  type: string;
  bank: string;
  agency: string;
  number: string;
  opening: number;
  openingDate: string;
}
export interface Allocation {
  id: string;
  amount: number;
  category: string;
  center: string;
  vehicle: string;
  driver: string;
  product: string;
  freight: string;
  employee?: string;
}
export interface Part {
  id: string;
  due: string;
  amount: number;
}
export interface Settlement {
  id: string;
  part: string;
  account: string;
  date: string;
  principal: number;
  interest: number;
  penalty: number;
  discount: number;
  method: string;
  note: string;
  batch?: string;
  batchId?: string;
  adjustment?: Pick<Allocation, "center" | "vehicle" | "driver" | "employee">;
  reversed?: { date: string; reason: string };
}
export interface Audit {
  date: string;
  action: string;
}
export interface Title {
  id: string;
  name: string;
  number: string;
  direction: Direction;
  partner: string;
  source: Source;
  sourceId?: string;
  recurringRuleId?: string;
  occurrence?: number;
  recurringEvent?: string;
  competence: string;
  issue: string;
  entry: string;
  category: string;
  notes: string;
  stage: "draft" | "posted" | "void";
  parts: Part[];
  settlements: Settlement[];
  allocations: Allocation[];
  history: Audit[];
}
export interface Freight {
  id: string;
  name: string;
  vehicle: string;
  driver: string;
  partner: string;
  sender: string;
  recipient: string;
  product: string;
  mode: "CIF" | "FOB";
  date: string;
}
export interface Vehicle extends Reference {
  ownership: string;
  implement: string;
}
export interface Rule extends Reference {
  kind: string;
  employeeName?: string;
  direction: Direction;
  amount: number;
  partner: string;
  category: string;
  center: string;
  vehicle: string;
  driver: string;
  day: number;
  start: string;
  end: string;
  frequency: string;
  autoPost: boolean;
  status: "Ativa" | "Pausada" | "Encerrada";
  notes: string;
}
export interface Employee extends Reference {
  salary: number;
  job: string;
  driver: string;
  center: string;
  category: string;
  payDay: number;
  admission: string;
  notes: string;
}
export interface PayItem {
  id: string;
  name: string;
  type: string;
  amount: number;
  deduction: boolean;
  advance?: string;
}
export interface Payroll {
  id: string;
  employee: string;
  month: string;
  due: string;
  status: "Rascunho" | "Calculada" | "Aprovada" | "Lançada" | "Cancelada";
  items: PayItem[];
  title?: string;
}
export interface Advance {
  id: string;
  employee: string;
  date: string;
  amount: number;
  name: string;
  title?: string;
}
export interface Job {
  id: string;
  name: string;
  source: Source;
  sourceId?: string;
  direction: Direction;
  partner: string;
  category: string;
  amount: number;
  date: string;
  status: "Processado" | "Requer revisão" | "Falha" | "Pendente";
  attempts: number;
  reason: string;
  title?: string;
}
export interface State {
  titles: Title[];
  accounts: Account[];
  partners: Partner[];
  categories: Category[];
  centers: Center[];
  vehicles: Vehicle[];
  drivers: Reference[];
  products: Reference[];
  freights: Freight[];
  rules: Rule[];
  employees: Employee[];
  payroll: Payroll[];
  advances: Advance[];
  jobs: Job[];
  settings: { receivableDays: number; payableDays: number };
}
export const id = () => crypto.randomUUID();
export const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
export const money = (cents: number) => currency.format(cents / 100);
export const cents = (value: FormDataEntryValue | number | null) =>
  Math.round(Number(value || 0) * 100);
export const dateISO = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(date);
export const today = dateISO();
export const month = today.slice(0, 7);
export const labelDate = (date: string) =>
  date ? date.slice(0, 10).split("-").reverse().join("/") : "—";
export const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0);
export function shift(date: string, days: number) {
  const value = new Date(date + "T12:00:00Z");
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
export function monthShift(key: string, delta: number) {
  const value = new Date(key + "-01T12:00:00Z");
  value.setUTCMonth(value.getUTCMonth() + delta);
  return value.toISOString().slice(0, 7);
}
export function dueIn(key: string, day: number) {
  const limit = Number(shift(monthShift(key, 1) + "-01", -1).slice(8));
  return key + "-" + String(Math.min(day, limit)).padStart(2, "0");
}
export const defaultPeriod = { start: month + "-01", end: dueIn(month, 31) };
export type Period = typeof defaultPeriod & { custom?: boolean };
const quarterStart = monthShift(month, -((Number(month.slice(5)) - 1) % 3));
export const periods = {
  "Mês atual": defaultPeriod,
  "Trimestre atual": {
    start: quarterStart + "-01",
    end: dueIn(monthShift(quarterStart, 2), 31),
  },
  "Ano atual": {
    start: today.slice(0, 4) + "-01-01",
    end: today.slice(0, 4) + "-12-31",
  },
};
export function categoryNature(category: Category): AccountNature {
  return (
    category.nature ||
    (["revenue", "discountsObtained"].includes(category.kind)
      ? "Receita"
      : "Despesa")
  );
}
export const within = (date: string, period: Period) =>
  (!period.start || date >= period.start) &&
  (!period.end || date <= period.end);
export const nameOf = (list: { id: string; name: string }[], key?: string) =>
  list.find((item) => item.id === key)?.name ?? "—";
export const total = (title: Title) =>
  sum(title.parts.map((part) => part.amount));
export const net = (value: Settlement) =>
  value.principal + value.interest + value.penalty - value.discount;
export function partBalance(title: Title, part: Part) {
  if (title.stage === "void") return 0;
  return (
    part.amount -
    sum(
      title.settlements
        .filter((s) => s.part === part.id && !s.reversed)
        .map((s) => s.principal),
    )
  );
}
export const balance = (title: Title) =>
  sum(title.parts.map((part) => partBalance(title, part)));
export const open = (title: Title) =>
  title.stage === "posted" ? balance(title) : 0;
export const nextDue = (title: Title) =>
  [...title.parts]
    .sort((a, b) => a.due.localeCompare(b.due))
    .find((p) => partBalance(title, p) > 0)?.due ??
  title.parts[0]?.due ??
  title.competence;
export function titleStatus(title: Title) {
  if (title.stage === "void") return "Cancelado";
  if (title.stage === "draft") return "Rascunho";
  const remaining = balance(title);
  if (!remaining) return "Quitado";
  if (remaining < total(title)) return "Parcial";
  return nextDue(title) < today ? "Vencido" : "Em aberto";
}
export function split(amount: number, count: number, date: string): Part[] {
  const share = Math.floor(amount / count);
  return Array.from({ length: count }, (_, index) => ({
    id: id(),
    amount: index === count - 1 ? amount - share * (count - 1) : share,
    due: dueIn(monthShift(date.slice(0, 7), index), Number(date.slice(8))),
  }));
}
export function newTitle(
  input: Pick<Title, "name" | "direction" | "partner" | "category"> &
    Partial<Title>,
  amount: number,
  due: string,
): Title {
  return {
    id: id(),
    number: "",
    source: "Manual",
    competence: today,
    issue: today,
    entry: today,
    notes: "",
    stage: "posted",
    parts: split(amount, 1, due),
    settlements: [],
    allocations: [],
    history: [{ date: today, action: "Título criado" }],
    ...input,
  };
}
export const log = (title: Title, action: string) => {
  title.history.push({ date: today, action });
};
export interface Movement {
  id: string;
  title: Title;
  date: string;
  amount: number;
  account: string;
  kind: string;
  batch?: string;
  batchId?: string;
  part: string;
  settlement?: Settlement;
}
export function movements(state: State): Movement[] {
  return state.titles.flatMap((title) =>
    title.settlements.flatMap((s) => {
      const amount = net(s) * (title.direction === "receber" ? 1 : -1);
      const item = {
        id: s.id,
        title,
        date: s.date,
        amount,
        account: s.account,
        kind: "Baixa",
        batch: s.batch,
        batchId: s.batchId,
        part: s.part,
        settlement: s,
      };
      return s.reversed
        ? [
            item,
            {
              ...item,
              id: s.id + "-estorno",
              date: s.reversed.date,
              amount: -amount,
              kind: "Estorno",
            },
          ]
        : [item];
    }),
  );
}
export function pending(state: State) {
  return state.titles
    .filter((t) => t.stage === "posted")
    .flatMap((title) =>
      title.parts.map((part) => ({
        title,
        part,
        amount: partBalance(title, part),
      })),
    )
    .filter((row) => row.amount > 0);
}
export const ruleOf = (title: Title) =>
  title.recurringRuleId ||
  (title.source === "Recorrência" ? title.sourceId?.split("|")[0] : undefined);

export function dueOccurrences(state: State, rule: Rule, competence: string) {
  if (
    !competence ||
    competence < rule.start ||
    (rule.end && competence > rule.end) ||
    (rule.frequency === "Anual" && competence.slice(5) !== rule.start.slice(5))
  )
    return [];
  const start = competence + "-01";
  const weekly = rule.frequency === "Semanal";
  const periods = [start];
  if (weekly) {
    for (
      let day = shift(start, 7);
      day.startsWith(competence);
      day = shift(day, 7)
    )
      periods.push(day);
  }
  const existing = state.titles.filter((title) => ruleOf(title) === rule.id);
  const used = new Set(existing.map((title) => title.recurringEvent));
  const legacy = existing
    .filter(
      (title) =>
        !title.recurringEvent && title.competence.startsWith(competence),
    )
    .sort((a, b) => a.parts[0].due.localeCompare(b.parts[0].due));
  const legacySlots = new Set(
    legacy.map((title, index) => title.occurrence ?? index),
  );
  return periods.flatMap((date, index) => {
    const monday = weekly
      ? shift(date, -((new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7))
      : "";
    const event = weekly
      ? "semana:" + monday
      : rule.frequency === "Anual"
        ? "ano:" + competence.slice(0, 4)
        : "mes:" + competence;
    if (used.has(event) || legacySlots.has(index)) return [];
    const due = weekly
      ? shift(date, Math.min(rule.day, 7) - 1)
      : dueIn(competence, rule.day);
    return [{ date, due, event, index }];
  });
}

export function generate(
  state: State,
  until: string,
  mode: "month" | "due",
  ruleId?: string,
) {
  let count = 0;
  for (const rule of state.rules.filter(
    (r) => r.status === "Ativa" && (!ruleId || ruleId === r.id),
  )) {
    const first = mode === "due" ? rule.start : until;
    for (
      let cursor = first, index = 0;
      cursor <= until && index < 1200;
      cursor = monthShift(cursor, 1), index++
    ) {
      for (const { date, due, event, index } of dueOccurrences(
        state,
        rule,
        cursor,
      )) {
        const title = newTitle(
          {
            name: rule.name,
            direction: rule.direction,
            partner: rule.partner,
            category: rule.category,
            source: "Recorrência",
            sourceId: rule.id + "|" + due,
            recurringRuleId: rule.id,
            occurrence: index,
            recurringEvent: event,
            competence: date,
            stage: rule.autoPost ? "posted" : "draft",
            notes: rule.notes,
          },
          rule.amount,
          due,
        );
        title.allocations = [
          {
            id: id(),
            amount: rule.amount,
            category: rule.category,
            center: rule.center,
            vehicle: rule.vehicle,
            driver: rule.driver,
            product: "",
            freight: "",
          },
        ];
        state.titles.unshift(title);
        count++;
      }
    }
  }
  return count;
}
export function payrollTotals(pay: Payroll) {
  const gross = sum(pay.items.filter((i) => !i.deduction).map((i) => i.amount));
  const discounts = sum(
    pay.items.filter((i) => i.deduction).map((i) => i.amount),
  );
  return { gross, discounts, net: gross - discounts };
}
export function payrollStatus(pay: Payroll, state: State) {
  const title = state.titles.find((t) => t.id === pay.title);
  if (title?.stage === "void") return "Cancelada";
  return title && titleStatus(title) === "Quitado" ? "Paga" : pay.status;
}
export function createPayroll(
  state: State,
  employee: Employee,
  competence: string,
  due: string,
) {
  if (!employee.active || !due || !competence || employee.salary <= 0)
    throw Error("Confira o funcionário, o salário e a data de pagamento.");
  if (
    state.payroll.some(
      (p) =>
        p.employee === employee.id &&
        p.month === competence &&
        payrollStatus(p, state) !== "Cancelada",
    )
  )
    throw Error("Já existe folha para o funcionário nesta competência.");
  const entry: Payroll = {
    id: id(),
    employee: employee.id,
    month: competence,
    due,
    status: "Rascunho",
    items: [
      {
        id: id(),
        name: "Salário base",
        type: "Salário base",
        amount: employee.salary,
        deduction: false,
      },
    ],
  };
  state.payroll.unshift(entry);
  return entry;
}
export function postPayroll(state: State, entry: Payroll, employee: Employee) {
  const amount = payrollTotals(entry).net;
  if (entry.status !== "Aprovada" || entry.title || amount <= 0)
    throw Error("A folha precisa estar aprovada e ter valor líquido positivo.");
  const title = newTitle(
    {
      name: "Folha · " + employee.name + " · " + entry.month,
      direction: "pagar",
      partner: "",
      category: employee.category,
      source: "Folha",
      sourceId: entry.id,
      competence: entry.month + "-01",
    },
    amount,
    entry.due,
  );
  title.allocations = [
    {
      id: id(),
      amount,
      category: employee.category,
      center: employee.center,
      vehicle: "",
      driver: employee.driver,
      product: "",
      freight: "",
      employee: employee.id,
    },
  ];
  state.titles.unshift(title);
  entry.title = title.id;
  entry.status = "Lançada";
}
