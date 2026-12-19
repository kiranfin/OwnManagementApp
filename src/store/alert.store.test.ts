import { showAlert, useAlertStore } from "./alert.store";

describe("showAlert", () => {
  beforeEach(() => useAlertStore.setState({ queue: [] }));

  it("gets one OK button and the error tone without buttons", () => {
    showAlert("Speichern fehlgeschlagen", "Keine Verbindung.");

    expect(useAlertStore.getState().queue[0]).toMatchObject({ buttons: [{ text: "OK" }], message: "Keine Verbindung.", title: "Speichern fehlgeschlagen", tone: "error" });
  });

  it("asks a warning question when a button is destructive and an info question otherwise", () => {
    showAlert("Löschen?", undefined, [{ style: "cancel", text: "Abbrechen" }, { style: "destructive", text: "Löschen" }]);
    showAlert("Verknüpfen?", undefined, [{ style: "cancel", text: "Abbrechen" }, { text: "Verknüpfen" }]);

    expect(useAlertStore.getState().queue.map((request) => request.tone)).toEqual(["warning", "info"]);
  });

  it("takes the tone that was asked for", () => {
    showAlert("Import fertig", undefined, undefined, { tone: "success" });

    expect(useAlertStore.getState().queue[0].tone).toBe("success");
  });

  it("does not stack the same dialog twice", () => {
    showAlert("Fehler", "Gleicher Text");
    showAlert("Fehler", "Gleicher Text");
    showAlert("Fehler", "Anderer Text");

    expect(useAlertStore.getState().queue).toHaveLength(2);
  });

  it("shows the dialogs one after another", () => {
    showAlert("Erste");
    showAlert("Zweite");

    useAlertStore.getState().close();

    expect(useAlertStore.getState().queue.map((request) => request.title)).toEqual(["Zweite"]);
  });
});
