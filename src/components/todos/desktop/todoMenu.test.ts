import { Todo } from "../../../types";
import { todoMenuItems } from "./todoMenu";

const open = { id: "a", status: "OPEN", title: "Steuer" } as Todo;
const actions = { moveToTomorrow: jest.fn(), remove: jest.fn(), toggle: jest.fn() };
const labels = (todo: Todo) => todoMenuItems(todo, actions).map((item) => item.label);

describe("todoMenuItems", () => {
  it("offers Erledigt, tomorrow and delete for an open todo", () => {
    expect(labels(open)).toEqual(["Erledigt", "Auf morgen verschieben", "Löschen"]);
  });

  it("offers to reopen a done todo and does not move it", () => {
    expect(labels({ ...open, status: "DONE" })).toEqual(["Wieder öffnen", "Löschen"]);
  });

  it("has no menu for read only entries and todos still being created", () => {
    expect(labels({ ...open, source: "tischtennis" })).toEqual([]);
    expect(labels({ ...open, id: "temp-1" })).toEqual([]);
  });

  it("runs the action on that todo", () => {
    todoMenuItems(open, actions)[2].onSelect();

    expect(actions.remove).toHaveBeenCalledWith(open);
  });
});
