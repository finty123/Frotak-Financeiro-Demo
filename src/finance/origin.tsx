import { useState } from "react";
import { toast } from "sonner";
import { Drawer } from "@/components/ui/Overlay";
import { useFinance } from "./store";
import { labelDate, money, nameOf, total, type Title } from "./model";
import { Button, Grid, Section } from "./ui";

export function Origin({ title }: { title: Title }) {
  const state = useFinance();
  const [preview, setPreview] = useState(false);
  const freight = state.freights.find(
    (f) =>
      f.id ===
      (title.allocations.find((a) => a.freight)?.freight || title.sourceId),
  );
  const job = state.jobs.find((j) => j.title === title.id);
  const partner = nameOf(state.partners, title.partner);
  const proof = [
    "Abastecimento",
    "Despesa de viagem",
    "Vale",
    "Diária",
  ].includes(title.source);
  if (title.source === "Manual") return null;
  const rows = [
    ["Tipo", title.source],
    [
      "Referência",
      title.sourceId?.split("|")[0] || title.number || title.id.slice(0, 8),
    ],
    ["Parceiro", partner],
    ["Data do registro", labelDate(title.issue)],
    ["Valor", money(total(title))],
    ...(freight
      ? [
          ["Rota", freight.sender + " → " + freight.recipient],
          ["Caminhão", nameOf(state.vehicles, freight.vehicle)],
          ["Motorista", nameOf(state.drivers, freight.driver)],
          ["Produto", nameOf(state.products, freight.product)],
          ["Modalidade", freight.mode],
        ]
      : []),
    ...(job ? [["Integração", job.status]] : []),
  ];
  async function download() {
    const { jsPDF } = await import("jspdf");
    const file = new jsPDF();
    file.setFontSize(17);
    file.text("FrotaK Financeiro", 16, 22);
    file.setFontSize(12);
    file.text("Comprovante de demonstração", 16, 32);
    file.setFontSize(10);
    file.text(
      rows.map(([label, value]) => label + ": " + value.replace("→", "para")),
      16,
      49,
    );
    file.text("Registro fictício para visualização local.", 16, 129);
    file.save("comprovante-demonstracao.pdf");
  }
  return (
    <>
      <Section
        title="Registro de origem"
        actions={
          proof ? (
            <Button size="sm" onClick={() => setPreview(true)}>
              Ver comprovante
            </Button>
          ) : undefined
        }
      >
        <Grid>
          {rows.map(([label, value]) => (
            <div key={label}>
              <small>{label}</small>
              <br />
              <strong>{value}</strong>
            </div>
          ))}
        </Grid>
      </Section>
      {preview && (
        <Drawer
          open
          onOpenChange={(value) => !value && setPreview(false)}
          title="Comprovante de demonstração"
          description="Documento fictício da operação selecionada."
        >
          <Section
            title={title.name}
            actions={
              <Button
                onClick={() =>
                  void download().catch(() =>
                    toast.error("Não foi possível gerar o comprovante."),
                  )
                }
              >
                Baixar PDF
              </Button>
            }
          >
            {rows.map(([label, value]) => (
              <div key={label} className="fin-line">
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </Section>
        </Drawer>
      )}
    </>
  );
}
