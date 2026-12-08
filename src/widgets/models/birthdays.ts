import { Birthday } from "../../types";
import { daysUntil, MONTH_NAMES, nextOccurrence, sortByNext, turningAge } from "../../utils/birthdays";

export type BirthdayRow = {
  /** "wird 24", empty without a birth year. */
  age: string;
  days: number;
  /** "Sa, 12. Dez." */
  date: string;
  /** "Sa, 12. Dez., wird 31" for the long list. */
  dateLine: string;
  id: string;
  /** "Heute", "Morgen", "in 5 Tagen" or the month for dates far away. */
  label: string;
  name: string;
};

export type BirthdayView = {
  /** "Lea wird 24", or "Lea, Tom" when several people have it the same day. */
  headline: string;
  /** "Heute" or "Morgen, Di 8. Dez." above the headline. */
  headlineLabel: string;
  /** People after the ones in the headline. */
  later: BirthdayRow[];
  /** The people of the first day, there can be more than one. */
  next: BirthdayRow[];
};

const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const MONTHS_SHORT = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];
/** Beyond this many days the countdown names the month, "in 61 Tagen" says little. */
const COUNTDOWN_DAYS = 30;

const shortDate = (date: Date) => `${WEEKDAYS[date.getDay()]}, ${date.getDate()}. ${MONTHS_SHORT[date.getMonth()]}`;

/** "Heute", "Morgen", "in 5 Tagen", then the month ("Januar"). */
export function countdownLabel(days: number, date: Date) {
  if (days <= 0) return "Heute";
  if (days === 1) return "Morgen";
  return days <= COUNTDOWN_DAYS ? `in ${days} Tagen` : MONTH_NAMES[date.getMonth()];
}

function rowFor(birthday: Birthday, now: Date): BirthdayRow {
  const date = nextOccurrence(birthday, now);
  const days = daysUntil(birthday, now);
  const years = turningAge(birthday, now);
  const age = years !== null && years > 0 ? `wird ${years}` : "";
  const day = shortDate(date);
  return { age, date: day, dateLine: age ? `${day}, ${age}` : day, days, id: birthday.id, label: countdownLabel(days, date), name: birthday.name };
}

/** "Lea wird 24" for one person, "Lea, Tom" for several. */
function headlineFor(people: BirthdayRow[]) {
  if (people.length === 1) return people[0].age ? `${people[0].name} ${people[0].age}` : people[0].name;
  return people.map((person) => person.name).join(", ");
}

/** What the Geburtstage widget shows: the next day with birthdays and the ones after it. Null without any birthday. */
export function buildBirthdayView(birthdays: Birthday[], now: Date): BirthdayView | null {
  const rows = sortByNext(birthdays, now).map((birthday) => rowFor(birthday, now));
  if (!rows.length) return null;

  const next = rows.filter((row) => row.days === rows[0].days);
  const first = next[0];
  return {
    headline: headlineFor(next),
    headlineLabel: first.days <= 0 ? "Heute" : first.days === 1 ? `Morgen, ${first.date.replace(", ", " ")}` : first.date,
    later: rows.slice(next.length),
    next
  };
}

/** "Dann Tom in 4 Tagen", "Dann Tom morgen" or "Dann Tom im Januar" below the headline, empty when nobody follows. */
export function thenLine(view: BirthdayView) {
  const [following] = view.later;
  if (!following) return "";
  const { days, label } = following;
  const when = days <= 1 ? label.toLowerCase() : days <= COUNTDOWN_DAYS ? label : `im ${label}`;
  return `Dann ${following.name} ${when}`;
}
