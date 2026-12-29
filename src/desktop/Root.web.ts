import { getCurrentWindow } from "@tauri-apps/api/window";
import { App } from "../App";
import { isDesktop } from "../web/desktop";
import { QuickEntry } from "./QuickEntry";
import { QUICK_LABEL } from "./quickEntryEvents";

/** The windows of the Windows app load the same build: the quick entry shows only its input, never the app. */
export const Root = isDesktop && getCurrentWindow().label === QUICK_LABEL ? QuickEntry : App;
