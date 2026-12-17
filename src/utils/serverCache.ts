import { MonitoredService, ServerOverview, ServerView } from "../types";
import { removeById, replaceById } from "./listCache";
import { countServices } from "./server";

/**
 * The overview with the counts of the page and of every server worked out again from its backends. Mutations change a
 * backend or a server, this keeps the hero and the group headers right without asking the backend again.
 */
function recount(overview: ServerOverview): ServerOverview {
  return {
    ...overview,
    servers: overview.servers.map((server) => ({ ...server, counts: countServices(overview.services.filter((service) => service.serverId === server.id)) })),
    summary: countServices(overview.services)
  };
}

export function putService(overview: ServerOverview, service: MonitoredService) {
  return recount({ ...overview, services: replaceById(overview.services, service.id, service) });
}

export function dropService(overview: ServerOverview, id: string) {
  return recount({ ...overview, services: removeById(overview.services, id) });
}

export function putServer(overview: ServerOverview, server: ServerView) {
  return recount({ ...overview, servers: replaceById(overview.servers, server.id, server) });
}

/** The backends of a removed server go with it (the backend deletes them too). */
export function dropServer(overview: ServerOverview, id: string) {
  return recount({
    ...overview,
    servers: removeById(overview.servers, id),
    services: overview.services.filter((service) => service.serverId !== id)
  });
}

export function orderServers(overview: ServerOverview, ids: string[]) {
  const position = (id: string) => ids.indexOf(id);
  return { ...overview, servers: [...overview.servers].sort((a, b) => position(a.id) - position(b.id)) };
}

/** A withdrawn command leaves the waiting rows at once, before the overview push arrives. */
export function dropPending(overview: ServerOverview, connectId: string): ServerOverview {
  return { ...overview, pending: overview.pending.filter((entry) => entry.connectId !== connectId) };
}
