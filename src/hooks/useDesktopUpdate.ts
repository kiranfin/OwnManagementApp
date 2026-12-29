import { useIsMutating, useMutation, useQuery } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { version } from "../../package.json";
import { desktopUpdateApi } from "../api/desktopUpdate.api";
import { showAlert } from "../store/alert.store";
import { useAuthStore } from "../store/auth.store";
import { getApiUrl } from "../store/backend.store";
import { isDesktop } from "../web/desktop";

const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
const INSTALL_KEY = ["desktop-update-install"];

const currentToken = () => useAuthStore.getState().accessToken ?? "";

async function install() {
  // A normal request first: it replaces a token that has ended, the download is made by Rust and cannot do that.
  await desktopUpdateApi.check(currentToken(), version);
  await invoke("update_install", { apiUrl: getApiUrl(), token: currentToken() });
}

/**
 * Updates of the Windows app: looks for a newer version at the start and every 6 hours, also while the window is hidden,
 * and installs it on demand. The installer ends the app and starts the new one.
 */
export function useDesktopUpdate() {
  const signedIn = useAuthStore((state) => Boolean(state.accessToken));

  const check = useQuery({
    enabled: isDesktop && signedIn,
    queryFn: () => desktopUpdateApi.check(currentToken(), version),
    queryKey: ["desktop-update"],
    refetchInterval: CHECK_EVERY_MS,
    refetchIntervalInBackground: true,
    staleTime: CHECK_EVERY_MS
  });

  const installation = useMutation({
    mutationFn: install,
    mutationKey: INSTALL_KEY,
    onError: (error) => {
      console.warn("Update konnte nicht installiert werden", error);
      showAlert("Update nicht installiert", "Die neue Version konnte nicht geladen oder geprüft werden. Versuche es später noch einmal.");
    }
  });
  // Also true for an installation that was started before the settings were opened again.
  const installing = useIsMutating({ mutationKey: INSTALL_KEY }) > 0;

  return {
    checkedAt: check.dataUpdatedAt,
    checking: check.isFetching,
    checkNow: () => void check.refetch(),
    failed: check.isError,
    install: () => installation.mutate(),
    installing,
    update: check.data ?? null,
    version
  };
}
