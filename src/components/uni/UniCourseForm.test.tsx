import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { UniCourse } from "../../types";
import { UniCourseForm } from "./UniCourseForm";

const course: UniCourse = {
  abbreviation: "ASE",
  archived: false,
  color: "BLUE",
  deadlineCount: 0,
  exam: null,
  flags: [],
  iliasObjects: [],
  id: "ase",
  kinds: ["LECTURE"],
  noDeadlines: false,
  openDeadlineCount: 0,
  slots: [],
  title: "Advanced Software Engineering"
};

describe("UniCourseForm", () => {
  it("saves a new name when the field is left", () => {
    const onChange = jest.fn();
    render(<UniCourseForm course={course} onChange={onChange} />);

    fireEvent.changeText(screen.getByLabelText("Name"), "  Software Engineering  ");
    fireEvent(screen.getByLabelText("Name"), "blur");

    expect(onChange).toHaveBeenCalledWith({ title: "Software Engineering" });
  });

  it("puts the saved name back instead of saving an empty one", () => {
    const onChange = jest.fn();
    render(<UniCourseForm course={course} onChange={onChange} />);

    fireEvent.changeText(screen.getByLabelText("Name"), "   ");
    fireEvent(screen.getByLabelText("Name"), "blur");

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Name").props.value).toBe("Advanced Software Engineering");
  });
});
