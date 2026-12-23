import { Linking } from "react-native";
import * as alertStore from "../store/alert.store";
import { EXTERNAL_APPS, openExternalApp } from "./externalApps";

describe("openExternalApp", () => {
  let openURL: jest.SpyInstance;
  let alert: jest.SpyInstance;

  beforeEach(() => {
    openURL = jest.spyOn(Linking, "openURL");
    alert = jest.spyOn(alertStore, "showAlert").mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it("opens the app and its path", async () => {
    openURL.mockResolvedValue(true);

    await openExternalApp("coc", "war");

    expect(openURL).toHaveBeenCalledWith("coctracker://war");
    expect(alert).not.toHaveBeenCalled();
  });

  it("opens KiranfinStudy on a lecture", async () => {
    openURL.mockResolvedValue(true);

    await openExternalApp("study", "lecture/ase-v08?tab=read");

    expect(openURL).toHaveBeenCalledWith("kiranfinstudy://lecture/ase-v08?tab=read");
  });

  it("shows the fallback with a store button when the app is missing", async () => {
    openURL.mockRejectedValueOnce(new Error("no handler")).mockResolvedValue(true);

    await openExternalApp("coc");

    expect(alert).toHaveBeenCalledWith("CoC Tracker ist nicht installiert", expect.any(String), expect.arrayContaining([expect.objectContaining({ text: "Kiranfin Store öffnen" })]), { tone: "info" });
    const buttons = alert.mock.calls[0][2] as { onPress?: () => void; text: string }[];
    buttons.find((button) => button.text === "Kiranfin Store öffnen")?.onPress?.();
    expect(openURL).toHaveBeenLastCalledWith(EXTERNAL_APPS.coc.storeUrl);
  });

  it("only offers OK for an app without a store entry", async () => {
    openURL.mockRejectedValue(new Error("no handler"));

    await openExternalApp("tischtennis");

    expect(alert).toHaveBeenCalledWith("MyTTR Tracker ist nicht installiert", expect.any(String), [{ text: "OK" }], { tone: "info" });
  });

  it("does not crash when the store is missing as well", async () => {
    openURL.mockRejectedValue(new Error("no handler"));

    await openExternalApp("coc");
    const buttons = alert.mock.calls[0][2] as { onPress?: () => void; text: string }[];

    expect(() => buttons.find((button) => button.text === "Kiranfin Store öffnen")?.onPress?.()).not.toThrow();
  });
});
