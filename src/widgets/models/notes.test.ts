import { Note } from "../../types";
import { buildNotesView } from "./notes";

const NOW = new Date(2026, 11, 7, 12, 0, 0);

function note(id: string, content: string, patch: Partial<Note> = {}): Note {
  return { content, createdAt: "2026-12-01T10:00:00", id, pinned: true, tags: [], title: id, updatedAt: new Date(2026, 11, 6, 21, 14).toISOString(), ...patch };
}

const packing = note("Packliste", "Was mit muss\n- [ ] Skibrille\n- [x] Skipass\n- [ ] Sonnencreme", { tags: ["urlaub", "listen"] });
const wifi = note("WLAN", "Netz: **Gast** Zuhause", { updatedAt: new Date(2026, 11, 7, 8, 0).toISOString() });

describe("buildNotesView", () => {
  it("keeps the pinned notes, the newest edit first", () => {
    const view = buildNotesView([packing, wifi, note("Lose", "x", { pinned: false })], NOW);
    expect(view.pinned.map((card) => card.id)).toEqual(["WLAN", "Packliste"]);
  });

  it("focuses the first pinned note that has a checklist", () => {
    const view = buildNotesView([wifi, packing], NOW);
    expect(view.focus?.card.id).toBe("Packliste");
    expect(view.focus?.position).toBe(2);
  });

  it("lists open items first and keeps the line a tap changes", () => {
    const card = buildNotesView([packing], NOW).pinned[0];
    expect(card.checks.map((check) => [check.text, check.checked, check.lineIndex])).toEqual([
      ["Skibrille", false, 1],
      ["Sonnencreme", false, 3],
      ["Skipass", true, 2]
    ]);
    expect(card.done).toBe(1);
  });

  it("writes the progress and when the note was edited", () => {
    expect(buildNotesView([packing], NOW).pinned[0].footer).toBe("1 von 3 erledigt, bearbeitet gestern, 21:14");
    expect(buildNotesView([wifi], NOW).pinned[0].footer).toBe("bearbeitet heute, 08:00");
  });

  it("strips the markdown for the preview and keeps the tags with a tone", () => {
    const [card] = buildNotesView([wifi, packing], NOW).pinned;
    expect(card.preview).toBe("Netz: Gast Zuhause");
    expect(buildNotesView([packing], NOW).pinned[0].tags.map((tag) => tag.name)).toEqual(["urlaub", "listen"]);
  });

  it("has no focus without pinned notes", () => {
    expect(buildNotesView([note("Lose", "x", { pinned: false })], NOW)).toEqual({ focus: null, pinned: [] });
  });
});
