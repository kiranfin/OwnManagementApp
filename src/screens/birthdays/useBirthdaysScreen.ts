import { useState } from "react";
import { BirthdaySaveInput } from "../../components/birthdays/BirthdaySheet";
import { useBirthdayActions, useBirthdays } from "../../hooks/useBirthdays";
import { useLinkAction } from "../../hooks/useLinkAction";
import { Birthday } from "../../types";
import { daysUntil, formatBirthdayDay, relativeLabel, sortByNext, turningAge } from "../../utils/birthdays";
import { giftCountLabel } from "../../utils/gifts";

/** "4. Mai, wird 25 · 2 Ideen". */
export function subLabel(birthday: Birthday, now: Date) {
  const age = turningAge(birthday, now);
  const day = age !== null && age > 0 ? `${formatBirthdayDay(birthday)}, wird ${age}` : formatBirthdayDay(birthday);
  return [day, giftCountLabel(birthday)].filter(Boolean).join(" · ");
}

function summary(next: Birthday | undefined, now: Date) {
  if (!next) return "Noch keine Einträge";
  const days = daysUntil(next, now);
  if (days === 0) return `Nächster: ${next.name}, heute`;
  if (days === 1) return `Nächster: ${next.name}, morgen`;
  return `Nächster: ${next.name} ${relativeLabel(days)}`;
}

/** `create` opens the form right away. */
export type BirthdaysRouteParams = { create?: boolean };

/** Everything Geburtstage knows apart from its layout: the people in the order of their next birthday and the sheet. */
export function useBirthdaysScreen(params: BirthdaysRouteParams | undefined) {
  const birthdays = useBirthdays();
  const actions = useBirthdayActions();
  // The id, not the object: the sheet reads the person from the list, so gift changes in the cache show at once.
  const [sheet, setSheet] = useState<{ id: string | null; open: boolean }>({ id: null, open: false });
  // The long press on the Heute widget opens the form right away.
  useLinkAction(params?.create ? params : null, () => setSheet({ id: null, open: true }));

  const now = new Date();
  const all = birthdays.data ?? [];
  const sorted = sortByNext(all, now);
  const nextDays = sorted.length ? daysUntil(sorted[0], now) : 0;
  const nextUp = sorted.filter((birthday) => daysUntil(birthday, now) === nextDays);

  const closeSheet = () => setSheet((current) => ({ ...current, open: false }));
  const openSheet = (birthday: Birthday | null) => setSheet({ id: birthday?.id ?? null, open: true });
  const sheetBirthday = sheet.id ? (all.find((birthday) => birthday.id === sheet.id) ?? null) : null;

  const save = (input: BirthdaySaveInput, editing: Birthday | null) => {
    if (editing) {
      actions.update(editing.id, input, closeSheet);
      return;
    }
    actions.create({ ...input, leadDays: input.leadDays ?? undefined, note: input.note ?? undefined, year: input.year ?? undefined }, closeSheet);
  };

  return {
    actions,
    all,
    birthdays,
    closeSheet,
    nextUp,
    now,
    openSheet,
    save,
    sheet,
    sheetBirthday,
    sorted,
    summary: summary(sorted[0], now)
  };
}

export type BirthdaysScreenState = ReturnType<typeof useBirthdaysScreen>;
