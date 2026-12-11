import { useId, useState } from "react";
import { Link } from "react-router-dom";
import {
  RiArrowRightUpLine,
  RiCloseLine,
  RiNotification3Line,
} from "@remixicon/react";
import * as Popover from "@/components/alignui/popover";
import { QIconButton } from "@/components/ui/QorControls";
import type { Job } from "./model";

const storageKey = "frotak-financeiro-dismissed-integrations";

function readDismissed(): string[] {
  try {
    const value: unknown = JSON.parse(
      sessionStorage.getItem(storageKey) || "[]",
    );
    return Array.isArray(value)
      ? value.filter((key): key is string => typeof key === "string")
      : [];
  } catch {
    return [];
  }
}

function reviewPath(id: string) {
  return "/integracoes?registro=" + encodeURIComponent(id);
}

export function IntegrationNotifications({
  jobs,
  showAutomatically,
}: {
  jobs: Job[];
  showAutomatically: boolean;
}) {
  const heading = useId();
  const [openedByUser, setOpenedByUser] = useState(false);
  const [dismissed, setDismissed] = useState(readDismissed);
  const keys = jobs.map((job) => job.id + ":" + job.status);
  const open =
    openedByUser ||
    (showAutomatically && keys.some((key) => !dismissed.includes(key)));

  function close() {
    setOpenedByUser(false);
    const next = [...new Set([...dismissed, ...keys])];
    setDismissed(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Dismissal still lasts while this copy of the app is open.
    }
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(value) => (value ? setOpenedByUser(true) : close())}
    >
      <Popover.Trigger asChild>
        <QIconButton label="Notificações">
          <RiNotification3Line aria-hidden="true" />
          {jobs.length > 0 && (
            <span className="q-notification-dot" aria-hidden="true" />
          )}
        </QIconButton>
      </Popover.Trigger>
      <Popover.Content
        className="q-theme fin-notifications"
        aria-labelledby={heading}
        side="bottom"
        align="end"
        unstyled
        onOpenAutoFocus={(event) => {
          if (!openedByUser) event.preventDefault();
        }}
      >
        <div className="fin-notifications-header">
          <div role="status">
            <h2 id={heading}>
              {jobs.length ? "Integrações requerem atenção" : "Notificações"}
            </h2>
            <p>
              {jobs.length
                ? jobs.length +
                  (jobs.length === 1
                    ? " registro precisa"
                    : " registros precisam") +
                  " de revisão ou reprocessamento."
                : "Nenhuma pendência de integração."}
            </p>
          </div>
          <Popover.Close asChild unstyled>
            <QIconButton label="Fechar aviso">
              <RiCloseLine aria-hidden="true" />
            </QIconButton>
          </Popover.Close>
        </div>
        {jobs.length > 0 && (
          <>
            <div className="fin-notifications-list">
              {jobs.map((job) => (
                <Link
                  key={job.id}
                  className="q-notification"
                  to={reviewPath(job.id)}
                  onClick={close}
                >
                  <span>
                    {job.name}
                    <small>{job.status}</small>
                  </span>
                  <RiArrowRightUpLine aria-hidden="true" />
                </Link>
              ))}
            </div>
            <Link
              className="q-pill q-dark"
              to={jobs.length === 1 ? reviewPath(jobs[0].id) : "/integracoes"}
              onClick={close}
            >
              Revisar integrações
              <RiArrowRightUpLine aria-hidden="true" />
            </Link>
          </>
        )}
      </Popover.Content>
    </Popover.Root>
  );
}
