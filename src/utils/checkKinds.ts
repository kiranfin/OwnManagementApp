import { Box, Globe, LucideIcon, Plug, SquareTerminal } from "../components/ui/icons";
import { CheckKind } from "../types";

type KindMeta = {
  icon: LucideIcon;
  /** "Webseite", the name of the type tile and of the title in the detail sheet. */
  label: string;
  /** One line under the label on the type tile. */
  hint: string;
  /** "Webseite auf oracle": the line under the title of the detail sheet, without the server. */
  noun: string;
  /** Label of the target field. */
  targetLabel: string;
  placeholder: string;
};

/** The four type tiles of the form. "Dienst" stands for both `systemd` and `docker`, a switch below the tile picks one. */
export const KIND_TILES: readonly CheckKind[] = ["http", "minecraft", "tcp", "systemd"];

/** Kinds that name a unit or container on the server instead of an address. */
export function isServiceKind(kind: CheckKind) {
  return kind === "systemd" || kind === "docker";
}

const KINDS: Record<CheckKind, KindMeta> = {
  docker: {
    hint: "Läuft die Unit?",
    icon: SquareTerminal,
    label: "Dienst",
    noun: "Container",
    placeholder: "mein-container",
    targetLabel: "Containername"
  },
  http: {
    hint: "Antwortet die Seite?",
    icon: Globe,
    label: "Webseite",
    noun: "Webseite",
    placeholder: "http://localhost:3000/api/health",
    targetLabel: "Adresse"
  },
  minecraft: {
    hint: "Spieler und Version",
    icon: Box,
    label: "Minecraft",
    noun: "Minecraft",
    placeholder: "localhost:25565",
    targetLabel: "Adresse mit Port"
  },
  systemd: {
    hint: "Läuft die Unit?",
    icon: SquareTerminal,
    label: "Dienst",
    noun: "Dienst",
    placeholder: "nginx.service",
    targetLabel: "Unit-Name"
  },
  tcp: {
    hint: "Nimmt der Port an?",
    icon: Plug,
    label: "Port",
    noun: "Port",
    placeholder: "localhost:5432",
    targetLabel: "Adresse mit Port"
  }
};

/** Icon, wording and field texts of a check kind. Every kind has one, so callers never branch on a missing kind. */
export function kindMeta(kind: CheckKind): KindMeta {
  return KINDS[kind];
}
