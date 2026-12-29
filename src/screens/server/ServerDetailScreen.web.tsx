import { DesktopServer } from "../../components/server/desktop/DesktopServer";

/** A link to one server opens the server page of the window with that server selected. */
export function ServerDetailScreen({ route }: { route: { params: { serverId: string } } }) {
  return <DesktopServer initialServerId={route.params.serverId} key={route.params.serverId} />;
}
