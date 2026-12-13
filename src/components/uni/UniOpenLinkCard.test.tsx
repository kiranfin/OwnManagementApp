import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { UniCourse } from "../../types";
import { LinkGroup } from "../../utils/uni";
import { UniOpenLinkCard } from "./UniOpenLinkCard";

function makeCourse(overrides: Partial<UniCourse>): UniCourse {
  return {
    abbreviation: "KTA",
    archived: false,
    color: "BLUE",
    deadlineCount: 0,
    exam: null,
    flags: [],
    id: "c1",
    iliasObjects: [],
    kinds: [],
    noDeadlines: false,
    openDeadlineCount: 0,
    slots: [],
    title: "Kommunikationstechnik",
    ...overrides
  };
}

const KTA = makeCourse({});
const SIM = makeCourse({ abbreviation: "SIM", color: "PLUM", id: "c2", title: "Simulation" });

const GROUP: LinkGroup = {
  assignedBy: null,
  count: 2,
  courseId: null,
  ignored: false,
  key: "ilias-1",
  label: "Übung 6",
  links: [],
  nextDueAt: null,
  objectKeys: ["exc_1", "exc_2"],
  suggestedCourseId: "c1",
  suggestion: "GUESS"
};

function renderCard(group: LinkGroup = GROUP) {
  const handlers = { onAssign: jest.fn(), onOpen: jest.fn() };
  render(<UniOpenLinkCard courses={[KTA, SIM]} group={group} {...handlers} />);
  return handlers;
}

describe("UniOpenLinkCard", () => {
  it("preselects the suggested course and says the guess needs confirmation", () => {
    renderCard();

    expect(screen.getByText("Zu KTA")).toBeTruthy();
    expect(screen.getByText("Geraten, bitte bestätigen")).toBeTruthy();
  });

  it("changes the button to the chosen course and assigns nothing before the press", () => {
    const { onAssign } = renderCard();

    fireEvent.press(screen.getByText("SIM"));

    expect(screen.getByText("Zu SIM")).toBeTruthy();
    expect(onAssign).not.toHaveBeenCalled();
  });

  it("assigns the group to the chosen course on press", () => {
    const { onAssign } = renderCard();

    fireEvent.press(screen.getByText("SIM"));
    fireEvent.press(screen.getByText("Zu SIM"));

    expect(onAssign).toHaveBeenCalledWith(GROUP, "c2", false);
  });

  it("ignores the group when Ignorieren is chosen", () => {
    const { onAssign } = renderCard();

    fireEvent.press(screen.getByText("Ignorieren"));
    fireEvent.press(screen.getAllByText("Ignorieren")[1]);

    expect(onAssign).toHaveBeenCalledWith(GROUP, null, true);
  });

  it("shows no button without a suggestion until a chip is chosen", () => {
    renderCard({ ...GROUP, suggestedCourseId: null, suggestion: null });

    expect(screen.queryByText("Zu KTA")).toBeNull();
  });

  it("opens the object in ILIAS", () => {
    const { onOpen } = renderCard();

    fireEvent.press(screen.getByLabelText("In ILIAS öffnen"));

    expect(onOpen).toHaveBeenCalledWith(GROUP);
  });
});
