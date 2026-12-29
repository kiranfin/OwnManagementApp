import { BirthdaysScreenState } from "../../screens/birthdays/useBirthdaysScreen";
import { BirthdaySheet } from "./BirthdaySheet";

/** The sheet of the Geburtstage page, wired to its state. */
export function BirthdaysSheet({ screen }: { screen: BirthdaysScreenState }) {
  const { actions, closeSheet, save, sheet, sheetBirthday } = screen;

  return (
    <BirthdaySheet
      birthday={sheetBirthday}
      onClose={closeSheet}
      onDelete={(birthday) => actions.remove(birthday, closeSheet)}
      onSave={save}
      saving={actions.saving}
      visible={sheet.open}
    />
  );
}
