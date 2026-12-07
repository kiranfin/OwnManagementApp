import { Note } from "../types";
import { collectTags, editedLabel, parseTags, previewText, relativeDate, sortNotes, splitChecklist, tagTone, toggleChecklistItem } from "./notes";

function note(overrides: Partial<Note>): Note {
  return { content: "", createdAt: "2026-12-01T10:00:00", id: "1", pinned: false, tags: [], title: "Titel", updatedAt: "2026-12-01T10:00:00", ...overrides };
}

describe("previewText", () => {
  it("strips markdown syntax and joins lines", () => {
    const content = "# Titel\n\nText mit **fett** und [Link](https://example.com).\n\n- [ ] Aufgabe\n- Punkt";
    expect(previewText(content)).toBe("Titel Text mit fett und Link. Aufgabe Punkt");
  });

  it("drops images, table separators and code fences", () => {
    const content = "![Bild](https://x.de/a.png)\n| A | B |\n| --- | --- |\n| 1 | 2 |\n```\ncode\n```";
    expect(previewText(content)).toBe("A B 1 2 code");
  });

  it("cuts long text with an ellipsis", () => {
    const text = previewText("wort ".repeat(100), 20);
    expect(text.endsWith("…")).toBe(true);
    expect(text.length).toBeLessThanOrEqual(21);
  });

  it("returns an empty string for empty content", () => {
    expect(previewText("")).toBe("");
  });
});

describe("parseTags", () => {
  it("splits on commas and newlines, trims and lowercases", () => {
    expect(parseTags(" Uni, #Rezepte\nServer ")).toEqual(["uni", "rezepte", "server"]);
  });

  it("removes empty entries and duplicates", () => {
    expect(parseTags("a,, A ,b,a")).toEqual(["a", "b"]);
  });

  it("limits a tag to 48 characters", () => {
    expect(parseTags("x".repeat(60))[0]).toHaveLength(48);
  });
});

describe("collectTags", () => {
  it("returns unique tags sorted alphabetically", () => {
    const notes = [note({ tags: ["uni", "ideen"] }), note({ id: "2", tags: ["uni", "rezepte"] })];
    expect(collectTags(notes)).toEqual(["ideen", "rezepte", "uni"]);
  });
});

describe("tagTone", () => {
  it("gives the same tag the same color", () => {
    expect(tagTone("uni")).toBe(tagTone("uni"));
  });
});

describe("sortNotes", () => {
  it("puts pinned notes first, then the latest change", () => {
    const old = note({ id: "old", updatedAt: "2026-11-01T10:00:00" });
    const recent = note({ id: "recent", updatedAt: "2026-12-05T10:00:00" });
    const pinned = note({ id: "pinned", pinned: true, updatedAt: "2026-10-01T10:00:00" });
    expect(sortNotes([old, recent, pinned]).map((entry) => entry.id)).toEqual(["pinned", "recent", "old"]);
  });
});

describe("splitChecklist", () => {
  it("separates markdown blocks from checklist items with their line index", () => {
    const content = "Intro\n- [x] Erledigt\n- [ ] Offen\nOutro";
    expect(splitChecklist(content)).toEqual([
      { kind: "markdown", text: "Intro" },
      { checked: true, kind: "check", lineIndex: 1, text: "Erledigt" },
      { checked: false, kind: "check", lineIndex: 2, text: "Offen" },
      { kind: "markdown", text: "Outro" }
    ]);
  });

  it("ignores checklist syntax inside code fences", () => {
    const content = "```\n- [ ] kein Punkt\n```";
    expect(splitChecklist(content)).toEqual([{ kind: "markdown", text: content }]);
  });

  it("accepts uppercase X and other bullet characters", () => {
    expect(splitChecklist("* [X] Gross")).toEqual([{ checked: true, kind: "check", lineIndex: 0, text: "Gross" }]);
  });

  it("handles Windows line endings", () => {
    expect(splitChecklist("- [ ] Eins\r\n- [x] Zwei")).toEqual([
      { checked: false, kind: "check", lineIndex: 0, text: "Eins" },
      { checked: true, kind: "check", lineIndex: 1, text: "Zwei" }
    ]);
  });
});

describe("toggleChecklistItem", () => {
  it("ticks an open item and leaves other lines alone", () => {
    expect(toggleChecklistItem("Text\n- [ ] Eins\n- [ ] Zwei", 1)).toBe("Text\n- [x] Eins\n- [ ] Zwei");
  });

  it("unticks a done item", () => {
    expect(toggleChecklistItem("- [x] Eins", 0)).toBe("- [ ] Eins");
    expect(toggleChecklistItem("- [X] Eins", 0)).toBe("- [ ] Eins");
  });

  it("keeps the content when the line is no checklist item or does not exist", () => {
    expect(toggleChecklistItem("Text\n- Punkt", 1)).toBe("Text\n- Punkt");
    expect(toggleChecklistItem("Text", 5)).toBe("Text");
  });

  it("keeps a second bracket pair in the item text", () => {
    expect(toggleChecklistItem("- [ ] Lies [x] im Text", 0)).toBe("- [x] Lies [x] im Text");
  });

  it("keeps Windows line endings", () => {
    expect(toggleChecklistItem("- [ ] Eins\r\n- [ ] Zwei", 0)).toBe("- [x] Eins\r\n- [ ] Zwei");
  });
});

describe("relativeDate", () => {
  const now = new Date(2026, 11, 7, 12, 0);

  it("uses words for today and yesterday", () => {
    expect(relativeDate(new Date(2026, 11, 7, 8, 0).toISOString(), now)).toBe("Heute");
    expect(relativeDate(new Date(2026, 11, 6, 23, 0).toISOString(), now)).toBe("Gestern");
  });

  it("adds the weekday within the last week", () => {
    expect(relativeDate(new Date(2026, 11, 2, 9, 0).toISOString(), now)).toBe("Mi, 2. Dez.");
  });

  it("uses a short date for older notes and adds the year for other years", () => {
    expect(relativeDate(new Date(2026, 10, 28, 9, 0).toISOString(), now)).toBe("28. Nov.");
    expect(relativeDate(new Date(2025, 10, 28, 9, 0).toISOString(), now)).toBe("28. Nov. 2025");
  });
});

describe("editedLabel", () => {
  const now = new Date(2026, 11, 7, 12, 0);

  it("shows the time for today and yesterday", () => {
    expect(editedLabel(new Date(2026, 11, 7, 9, 5).toISOString(), now)).toBe("Bearbeitet heute, 09:05");
    expect(editedLabel(new Date(2026, 11, 6, 21, 14).toISOString(), now)).toBe("Bearbeitet gestern, 21:14");
  });

  it("shows the date for older changes", () => {
    expect(editedLabel(new Date(2026, 10, 28, 9, 0).toISOString(), now)).toBe("Bearbeitet am 28. Nov.");
  });
});
