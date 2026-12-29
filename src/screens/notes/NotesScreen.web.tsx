import { DesktopNotes } from "../../components/notes/desktop/DesktopNotes";
import { NotesNavigation } from "../../navigation/noteRoutes";

/** Notes in the Windows app: list and reading pane. */
export function NotesScreen({ navigation }: { navigation: NotesNavigation }) {
  return <DesktopNotes navigation={navigation} />;
}
