/** Uni module: the answers of `/api/uni`. Times are ISO strings, days are worked out on the phone. */

export type UniSource = "CAMPUS" | "ILIAS";
export type UniColor = "BLUE" | "PLUM" | "AMBER" | "TEAL" | "RED" | "STONE" | "GREEN";
export type UniReminder = "EVENING_BEFORE" | "DAY_BEFORE" | "THREE_HOURS" | "OFF";
export type UniEventKind = "LECTURE" | "EXERCISE" | "SEMINAR" | "EXAM" | "OTHER";
export type UniSuggestionLevel = "SURE" | "GUESS";
export type UniAssignedBy = "USER" | "AUTO";

/** A personal calendar link as the app may see it. The link itself never leaves the server. */
export type UniFeedStatus = {
  failingSince: string | null;
  host: string;
  lastError: string | null;
  lastEventCount: number | null;
  lastSuccessAt: string | null;
  source: UniSource;
  /** The last characters of the link ("…a3f9"), enough to tell two links apart. */
  urlHint: string;
};

export type UniSettings = {
  autoAssign: boolean;
  pushNewDeadline: boolean;
  pushSyncProblem: boolean;
  reminder: UniReminder;
};

export type UniSlot = {
  endTime: string;
  everyWeeks: 1 | 2;
  groupName: string | null;
  kind: UniEventKind;
  room: string | null;
  startTime: string;
  /** 1 = Monday to 7 = Sunday. */
  weekday: number;
};

export type UniCourseFlag = "NO_DEADLINES_FROM_ILIAS" | "NO_EXAM" | "RELATIVE_DEADLINE";

export type UniCourse = {
  abbreviation: string;
  archived: boolean;
  color: UniColor;
  deadlineCount: number;
  exam: { endAt: string; id: string; location: string | null; startAt: string } | null;
  flags: UniCourseFlag[];
  id: string;
  iliasObjects: { assignedBy: UniAssignedBy | null; label: string; objectKey: string }[];
  kinds: UniEventKind[];
  noDeadlines: boolean;
  openDeadlineCount: number;
  slots: UniSlot[];
  title: string;
};

/** The tile of a course: what a row needs to draw it. */
export type UniCourseRef = Pick<UniCourse, "abbreviation" | "color">;

export type UniEvent = {
  abbreviation: string | null;
  color: UniColor | null;
  courseId: string | null;
  endAt: string;
  groupName: string | null;
  id: string;
  kind: UniEventKind;
  location: string | null;
  possibleDeadline: boolean;
  source: UniSource;
  startAt: string;
  title: string;
  /** Topic of the ILIAS session of that date ("Übung 02"). */
  topic: string | null;
};

export type UniEventsAnswer = { events: UniEvent[]; examCandidates: UniEvent[] };

/** An ILIAS object (exercise, course, group or session) waiting for a course, or already assigned. */
export type UniIliasLink = {
  assignedBy: UniAssignedBy | null;
  count: number;
  courseId: string | null;
  ignored: boolean;
  label: string;
  nextDueAt: string | null;
  objectKey: string;
  suggestedCourseId: string | null;
  suggestion: UniSuggestionLevel | null;
};

export type UniTodayDeadline = {
  abbreviation: string | null;
  color: UniColor | null;
  courseId: string;
  dueAt: string;
  sourceMissingAt: string | null;
  title: string;
  todoId: string;
};

export type UniToday = {
  deadlines: UniTodayDeadline[];
  nextEvent: UniEvent | null;
  nextExam: UniEvent | null;
  openAssignments: number;
  status: { failing: boolean; feeds: number; lastSuccessAt: string | null };
  todayEvents: UniEvent[];
  upcomingExams: UniEvent[];
};
