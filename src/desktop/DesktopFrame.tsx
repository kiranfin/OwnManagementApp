import { PropsWithChildren } from "react";

/** The window around the app. Only the Windows app draws one, see `DesktopFrame.web.tsx`. */
export function DesktopFrame({ children }: PropsWithChildren) {
  return <>{children}</>;
}
