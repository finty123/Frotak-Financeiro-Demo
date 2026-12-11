import { nameOf, sum, within, type Period, type State } from "./model";

export const profitDimensions = ["Caminhões", "Clientes", "Fretes"] as const;
export const emptyProfitFilters = {
  vehicle: "",
  partner: "",
  sender: "",
  recipient: "",
  product: "",
  mode: "",
  implement: "",
};
export function profitTotals(records: { amount: number }[]) {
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
export function profitabilityData(
  state: State,
  period: Period,
  filters = emptyProfitFilters,
) {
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
  const trips = entries.map((trip) => {
    const items = related.filter((record) => record.trip?.id === trip.id);
    return { ...trip, ...profitTotals(items), related: items };
  });
  return { titles, records, trips, vehicles, entries };
}

export function profitabilityRanking(
  state: State,
  { records, trips }: ReturnType<typeof profitabilityData>,
  dimension: string,
) {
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
  return [...groups].map(([key, freights]) => {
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
}

export const formatMargin = (amount: number) =>
  amount.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + "%";
