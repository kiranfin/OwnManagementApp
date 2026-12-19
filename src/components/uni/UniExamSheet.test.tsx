import { fireEvent, screen } from "@testing-library/react-native";
import * as alertStore from "../../store/alert.store";
import { renderWithProviders as render } from "../../test/render";
import { examToForm, NEW_EXAM_FORM } from "../../utils/uniExamForm";
import { UniExamSheet } from "./UniExamSheet";

const exam = { endAt: new Date(2027, 2, 4, 12, 0).toISOString(), id: "e1", location: "V 38.01", startAt: new Date(2027, 2, 4, 10, 0).toISOString() };

describe("UniExamSheet", () => {
  afterEach(() => jest.restoreAllMocks());

  it("saves the changed place with the unchanged times", () => {
    const onSave = jest.fn();
    render(<UniExamSheet initial={examToForm(exam)} onClose={jest.fn()} onRemove={jest.fn()} onSave={onSave} saving={false} title="Komplexität" />);

    fireEvent.changeText(screen.getByLabelText("Ort"), "Audimax");
    fireEvent.press(screen.getByText("Speichern"));

    expect(onSave).toHaveBeenCalledWith({ endAt: exam.endAt, location: "Audimax", startAt: exam.startAt });
  });

  it("asks before it removes the exam", () => {
    const alert = jest.spyOn(alertStore, "showAlert").mockImplementation(() => undefined);
    const onRemove = jest.fn();
    render(<UniExamSheet initial={examToForm(exam)} onClose={jest.fn()} onRemove={onRemove} onSave={jest.fn()} saving={false} title="Komplexität" />);

    fireEvent.press(screen.getByText("Prüfung entfernen"));
    expect(onRemove).not.toHaveBeenCalled();

    const buttons = alert.mock.calls[0][2] ?? [];
    buttons.find((button) => button.text === "Entfernen")?.onPress?.();

    expect(onRemove).toHaveBeenCalled();
  });

  it("cannot add a new exam before a day is chosen, and has no remove button", () => {
    const onSave = jest.fn();
    render(<UniExamSheet initial={NEW_EXAM_FORM} onClose={jest.fn()} onSave={onSave} saving={false} title="Komplexität" />);

    fireEvent.press(screen.getByText("Hinzufügen"));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.queryByText("Prüfung entfernen")).toBeNull();
  });
});
