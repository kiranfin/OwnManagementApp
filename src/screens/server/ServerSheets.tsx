import { BackendDetailSheet } from "../../components/server/BackendDetailSheet";
import { BackendFormSheet } from "../../components/server/BackendFormSheet";
import { ConnectSheet } from "../../components/server/ConnectSheet";
import { Toast } from "../../components/ui/Toast";
import { useDiscoveredServices } from "../../hooks/useServer";
import { ServerOverview } from "../../types";
import { ServerFlows } from "./useServerFlows";

type ServerSheetsProps = {
  flows: ServerFlows;
  overview: ServerOverview;
  /** A server page adds backends to its own server, so the form shows no "Läuft auf" chips. */
  serverLocked?: boolean;
};

/** The sheets both server pages share: backend details, backend form, connect and the toast. */
export function ServerSheets({ flows, overview, serverLocked = false }: ServerSheetsProps) {
  const { actions } = flows;
  const detail = overview.services.find((service) => service.id === flows.detailId) ?? null;
  const formServerId = flows.formServerId ?? overview.servers[0]?.id ?? null;
  const formServer = overview.servers.find((server) => server.id === formServerId) ?? null;
  const formFound = useDiscoveredServices(formServerId, formServer?.agent.state === "online");

  return (
    <>
      <BackendDetailSheet
        checking={actions.checking}
        onCheck={() => detail && actions.check(detail.id)}
        onClose={flows.closeDetail}
        onEdit={() => detail && flows.openBackend(detail)}
        onReinstallAgent={() => {
          const host = overview.servers.find((server) => server.id === detail?.serverId);
          flows.closeDetail();
          if (host) flows.openConnect(host);
        }}
        onRemove={() => detail && flows.confirmRemoveBackend(detail)}
        onToggleEnabled={(enabled) => detail && actions.updateService(detail.id, { enabled })}
        saving={actions.saving}
        server={overview.servers.find((server) => server.id === detail?.serverId) ?? null}
        service={detail}
        visible={Boolean(detail)}
      />

      <BackendFormSheet
        defaultServerId={formServerId ?? ""}
        discovered={formFound.data ?? []}
        key={`backend-${flows.backend.key}`}
        onClose={flows.closeBackend}
        onSave={(input) => {
          if (flows.backend.service) {
            const { kind: _kind, source: _source, ...update } = input;
            actions.updateService(flows.backend.service.id, update, flows.closeBackend);
            return;
          }
          actions.createService(input, flows.closeBackend);
        }}
        onServerChange={flows.setFormServerId}
        onTest={actions.test}
        prefill={flows.backend.prefill}
        saving={actions.saving}
        serverLocked={serverLocked}
        servers={overview.servers}
        service={flows.backend.service}
        testError={actions.testError}
        testResult={actions.testResult}
        testing={actions.testing}
        visible={flows.backend.open}
      />

      <ConnectSheet
        adding={actions.saving}
        initial={flows.connect.initial}
        key={`connect-${flows.connect.key}`}
        onAdd={(serverId, items) => flows.addBackends(serverId, items, flows.closeConnect)}
        onAddCustom={flows.addCustomBackend}
        onCancelConnect={flows.cancelConnect}
        onClose={flows.closeConnect}
        server={flows.connect.server}
        servers={overview.servers}
        visible={flows.connect.open}
      />
      <Toast onHide={() => flows.setToast(null)} toast={flows.toast} />
    </>
  );
}
