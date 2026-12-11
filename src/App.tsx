import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  RiArrowDownSLine,
  RiArrowRightUpLine,
  RiArrowLeftDownLine,
  RiBankLine,
  RiBarChartBoxLine,
  RiDashboardLine,
  RiFundsLine,
  RiMenuLine,
  RiMoonLine,
  RiNotification3Line,
  RiRepeatLine,
  RiSearchLine,
  RiSettings3Line,
  RiSunLine,
  RiTeamLine,
  RiWallet3Line,
  RiPriceTag3Line,
  RiBuildingLine,
  RiLinkM,
  RiUser3Line,
  RiFileList3Line,
} from "@remixicon/react";
import { QDialog, QIconButton } from "./components/ui/QorControls";
import { useTheme } from "./components/theme/ThemeContext";
import { ThemedToaster } from "./components/theme/ThemedToaster";
import { useFinance } from "./finance/store";
import { Search } from "./finance/ui";
import { Card, CardBody } from "./components/ui/Card";
import { Overview, CashFlow, Dre, Profitability } from "./finance/reports";
import { Wallet, TitleDetail } from "./finance/wallet";
import { RegistryPage } from "./finance/registry";
import { PayrollPage } from "./finance/payroll";
import { Recurring } from "./finance/recurring";
import { Integrations, Settings } from "./finance/settings";

const navigation = [
  {
    name: "Visão geral",
    icon: RiDashboardLine,
    items: [{ name: "Visão geral", path: "/", icon: RiDashboardLine }],
  },
  {
    name: "Caixa",
    icon: RiWallet3Line,
    items: [
      { name: "Fluxo de Caixa", path: "/fluxo-caixa", icon: RiWallet3Line },
      { name: "A Receber", path: "/receber", icon: RiArrowLeftDownLine },
      { name: "A Pagar", path: "/pagar", icon: RiArrowRightUpLine },
      { name: "Bancos e Caixas", path: "/contas", icon: RiBankLine },
    ],
  },
  {
    name: "Resultados",
    icon: RiBarChartBoxLine,
    items: [
      { name: "DRE Gerencial", path: "/dre", icon: RiBarChartBoxLine },
      { name: "Rentabilidade", path: "/rentabilidade", icon: RiFundsLine },
    ],
  },
  {
    name: "Gestão",
    icon: RiTeamLine,
    items: [
      { name: "Salários", path: "/salarios", icon: RiTeamLine },
      { name: "Recorrências", path: "/recorrencias", icon: RiRepeatLine },
      { name: "Gerenciais", path: "/gerenciais", icon: RiPriceTag3Line },
      { name: "Apropriações", path: "/apropriacoes", icon: RiBuildingLine },
      { name: "Parceiros", path: "/parceiros", icon: RiUser3Line },
      { name: "Integrações", path: "/integracoes", icon: RiLinkM },
      { name: "Configurações", path: "/configuracoes", icon: RiSettings3Line },
    ],
  },
];
export function App() {
  const { pathname } = useLocation(),
    navigate = useNavigate(),
    state = useFinance(),
    { resolved, setPreference } = useTheme();
  const [panel, setPanel] = useState<
      "menu" | "search" | "notifications" | null
    >(null),
    [query, setQuery] = useState(""),
    [titleId, setTitleId] = useState("");
  const group =
    navigation.find((g) => g.items.some((i) => i.path === pathname)) ||
    navigation[0];
  const attention = state.jobs.filter((j) =>
    ["Falha", "Requer revisão"].includes(j.status),
  );
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPanel("search");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  const filtered = navigation
    .flatMap((g) => g.items)
    .filter((i) => i.name.toLowerCase().includes(query.toLowerCase()));
  const titleResults = query.trim()
    ? state.titles
        .filter((t) =>
          (t.name + " " + t.number).toLowerCase().includes(query.toLowerCase()),
        )
        .slice(0, 8)
    : [];
  const go = (to: string) => {
    navigate(to);
    setPanel(null);
  };
  return (
    <div className="q-shell">
      <a
        className="q-skip"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Ir para o conteúdo
      </a>
      <header className="q-topbar">
        <div className="q-brand-row">
          <QIconButton
            className="q-mobile-toggle"
            label="Abrir menu"
            onClick={() => setPanel("menu")}
          >
            <RiMenuLine />
          </QIconButton>
          <Link
            className="q-brand"
            to="/"
            aria-label="FrotaK Financeiro · início"
          >
            <img
              className="q-compact-mark"
              src="/brand/frotak-mark.png"
              alt=""
              width="1122"
              height="1122"
            />
            <img
              className="q-wordmark q-wordmark-light"
              src="/brand/frotak-wordmark-black.png"
              alt="FrotaK"
              width="818"
              height="218"
            />
            <img
              className="q-wordmark q-wordmark-dark"
              src="/brand/frotak-wordmark-white.png"
              alt="FrotaK"
              width="818"
              height="218"
            />
            <span className="q-brand-product">Financeiro</span>
          </Link>
        </div>
        <nav className="q-topnav" aria-label="Atalhos principais">
          {navigation.map((g) => (
            <Link
              to={g.items[0].path}
              className={g === group ? "active" : undefined}
              aria-current={g === group ? "page" : undefined}
              key={g.name}
            >
              {g.name}
            </Link>
          ))}
        </nav>
        <div className="q-account-actions">
          <QIconButton label="Busca global" onClick={() => setPanel("search")}>
            <RiSearchLine />
          </QIconButton>
          <QIconButton
            label="Notificações"
            onClick={() => setPanel("notifications")}
          >
            <RiNotification3Line />
            {attention.length > 0 && <span className="q-notification-dot" />}
          </QIconButton>
          <QIconButton
            label={
              resolved === "dark" ? "Ativar tema claro" : "Ativar tema escuro"
            }
            onClick={() =>
              setPreference(resolved === "dark" ? "light" : "dark")
            }
          >
            {resolved === "dark" ? <RiSunLine /> : <RiMoonLine />}
          </QIconButton>
          <Menu.Root>
            <Menu.Trigger asChild>
              <button
                className="q-profile fin-profile"
                aria-label="Menu do ambiente"
              >
                <span className="q-avatar">F</span>
                <span className="q-profile-copy">
                  <strong>Transportadora Exemplo</strong>
                  <small>Ambiente local</small>
                </span>
                <RiArrowDownSLine />
              </button>
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content
                className="q-menu q-theme"
                align="end"
                sideOffset={12}
              >
                <Menu.Label className="q-menu-label">Demonstração</Menu.Label>
                <Menu.Item
                  className="q-menu-item"
                  onSelect={() => go("/configuracoes")}
                >
                  <RiSettings3Line />
                  Configurações
                </Menu.Item>
                <Menu.Item
                  className="q-menu-item"
                  onSelect={() => setPreference("system")}
                >
                  Usar tema do sistema
                </Menu.Item>
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
        </div>
      </header>
      <aside className="q-sidebar">
        <nav className="q-rail" aria-label="Módulos">
          {navigation.map((g) => (
            <Menu.Root key={g.name}>
              <Menu.Trigger asChild>
                <QIconButton
                  className={group === g ? "is-active" : ""}
                  label={g.name}
                >
                  <g.icon />
                </QIconButton>
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Content
                  className="q-menu q-theme"
                  side="right"
                  align="start"
                  sideOffset={12}
                >
                  <Menu.Label className="q-menu-label">{g.name}</Menu.Label>
                  {g.items.map((i) => (
                    <Menu.Item
                      className="q-menu-item"
                      key={i.path}
                      onSelect={() => go(i.path)}
                    >
                      <i.icon />
                      {i.name}
                    </Menu.Item>
                  ))}
                </Menu.Content>
              </Menu.Portal>
            </Menu.Root>
          ))}
        </nav>
        <div className="q-rail q-rail-bottom">
          <QIconButton
            label="Configurações"
            onClick={() => go("/configuracoes")}
          >
            <RiSettings3Line />
          </QIconButton>
        </div>
      </aside>
      <main
        id="main-content"
        tabIndex={-1}
        className="q-main q-workspace fin-main"
      >
        {group.items.length > 1 && (
          <nav className="q-segments fin-subnav" aria-label={group.name}>
            {group.items.map((item) => (
              <NavLink key={item.path} to={item.path}>
                {item.name}
              </NavLink>
            ))}
          </nav>
        )}
        <div className="fin-page page-enter" key={pathname}>
          {attention.length > 0 && pathname !== "/integracoes" && (
            <Card className="fin-health">
              <CardBody className="fin-health-body">
                <RiNotification3Line size={18} aria-hidden="true" />
                <div role="status">
                  <strong>Integrações requerem atenção</strong>
                  <small>
                    {attention.length}{" "}
                    {attention.length === 1
                      ? "registro precisa"
                      : "registros precisam"}{" "}
                    de revisão ou reprocessamento.
                  </small>
                </div>
                <Link className="q-pill" to="/integracoes">
                  Revisar integrações
                </Link>
              </CardBody>
            </Card>
          )}
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/fluxo-caixa" element={<CashFlow />} />
            <Route
              path="/receber"
              element={<Wallet key="receber" direction="receber" />}
            />
            <Route
              path="/pagar"
              element={<Wallet key="pagar" direction="pagar" />}
            />
            <Route
              path="/contas"
              element={<RegistryPage key="accounts" kind="accounts" />}
            />
            <Route path="/dre" element={<Dre />} />
            <Route path="/rentabilidade" element={<Profitability />} />
            <Route path="/salarios" element={<PayrollPage />} />
            <Route path="/recorrencias" element={<Recurring />} />
            <Route
              path="/gerenciais"
              element={<RegistryPage key="categories" kind="categories" />}
            />
            <Route
              path="/apropriacoes"
              element={<RegistryPage key="centers" kind="centers" />}
            />
            <Route
              path="/parceiros"
              element={<RegistryPage key="partners" kind="partners" />}
            />
            <Route path="/integracoes" element={<Integrations />} />
            <Route path="/configuracoes" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
      <QDialog
        open={panel !== null}
        onOpenChange={(v) => !v && setPanel(null)}
        title={
          panel === "menu"
            ? "Navegação"
            : panel === "search"
              ? "Busca global"
              : "Notificações"
        }
        description={
          panel === "search"
            ? "Encontre uma tela ou um título."
            : "Financeiro da demonstração"
        }
      >
        {panel === "menu" && (
          <nav className="q-mobile-links">
            {navigation.map((g) => (
              <section key={g.name}>
                <h3>{g.name}</h3>
                {g.items.map((i) => (
                  <NavLink
                    key={i.path}
                    to={i.path}
                    onClick={() => setPanel(null)}
                  >
                    <i.icon />
                    {i.name}
                  </NavLink>
                ))}
              </section>
            ))}
          </nav>
        )}
        {panel === "search" && (
          <>
            <Search value={query} onChange={setQuery} />
            <div className="q-search-results">
              {filtered.map((i) => (
                <button key={i.path} onClick={() => go(i.path)}>
                  <i.icon />
                  <span>{i.name}</span>
                  <RiArrowRightUpLine />
                </button>
              ))}
              {titleResults.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setPanel(null);
                    setTitleId(t.id);
                  }}
                >
                  <RiFileList3Line />
                  <span>{t.name}</span>
                  <RiArrowRightUpLine />
                </button>
              ))}
              {!filtered.length && !titleResults.length && (
                <p>Nenhum resultado.</p>
              )}
            </div>
          </>
        )}
        {panel === "notifications" &&
          (attention.length ? (
            attention.map((item) => (
              <button
                key={item.id}
                className="q-notification"
                onClick={() => go("/integracoes")}
              >
                <span>
                  {item.name}
                  <small>{item.status}</small>
                </span>
                <RiArrowRightUpLine />
              </button>
            ))
          ) : (
            <p>Nenhuma pendência de integração.</p>
          ))}
      </QDialog>
      {titleId && (
        <TitleDetail titleId={titleId} onClose={() => setTitleId("")} />
      )}
      <ThemedToaster />
    </div>
  );
}
