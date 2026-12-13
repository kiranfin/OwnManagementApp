import { contactToEntry, duplicateKey, importCandidates, importChunks } from "./contactImport";

const NOW = new Date(2026, 11, 13);

describe("contactToEntry", () => {
  it("maps a contact with a full birthday", () => {
    expect(contactToEntry({ birthday: { day: 4, month: 5, year: 1999 }, name: "  Lena   Meier " }, NOW)).toEqual({ day: 4, month: 5, name: "Lena Meier", year: 1999 });
  });

  it("drops a placeholder or future year but keeps the person", () => {
    expect(contactToEntry({ birthday: { day: 4, month: 5, year: 1604 }, name: "Lena" }, NOW)).toEqual({ day: 4, month: 5, name: "Lena" });
    expect(contactToEntry({ birthday: { day: 4, month: 5, year: 2030 }, name: "Lena" }, NOW)).toEqual({ day: 4, month: 5, name: "Lena" });
  });

  it("skips contacts without a name or a possible date", () => {
    expect(contactToEntry({ birthday: { day: 4, month: 5 }, name: " " }, NOW)).toBeNull();
    expect(contactToEntry({ name: "Ohne" }, NOW)).toBeNull();
    expect(contactToEntry({ birthday: { day: 31, month: 4 }, name: "Falsch" }, NOW)).toBeNull();
    expect(contactToEntry({ birthday: { day: 4, month: 13 }, name: "Falsch" }, NOW)).toBeNull();
  });

  it("allows 29 Feb without a year and in a leap year only", () => {
    expect(contactToEntry({ birthday: { day: 29, month: 2 }, name: "Schaltkind" }, NOW)).toMatchObject({ day: 29, month: 2 });
    expect(contactToEntry({ birthday: { day: 29, month: 2, year: 2001 }, name: "Falsch" }, NOW)).toBeNull();
    expect(contactToEntry({ birthday: { day: 29, month: 2, year: 2000 }, name: "Schaltkind" }, NOW)).toMatchObject({ year: 2000 });
  });
});

describe("importCandidates", () => {
  it("hides people who exist already and doubles inside the contacts, sorted by name", () => {
    const contacts = [
      { birthday: { day: 4, month: 5 }, name: "Zoe" },
      { birthday: { day: 1, month: 1 }, name: "Anna" },
      { birthday: { day: 1, month: 1 }, name: "anna " },
      { birthday: { day: 9, month: 9 }, name: "Ben" }
    ];

    const result = importCandidates(contacts, [{ day: 9, month: 9, name: "BEN" }], NOW);

    expect(result.map((entry) => entry.name)).toEqual(["Anna", "Zoe"]);
  });

  it("builds the duplicate key like the backend does for name and day", () => {
    expect(duplicateKey({ day: 1, month: 2, name: " Lena  Meier " })).toBe(duplicateKey({ day: 1, month: 2, name: "lena meier" }));
  });
});

describe("importChunks", () => {
  it("keeps to the limit of the backend", () => {
    const entries = Array.from({ length: 450 }, (_, index) => ({ day: 1, month: 1, name: `P${index}` }));

    expect(importChunks(entries).map((chunk) => chunk.length)).toEqual([200, 200, 50]);
    expect(importChunks([])).toEqual([]);
  });
});
