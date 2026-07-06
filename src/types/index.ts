export type User = {
  id: string;
  email: string;
  displayName: string | null;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

export type Area = "PERSONAL" | "UNI" | "WORK";
export type PriorityLane = "MAIN" | "SIDE" | "UNI_WORK";
export type TodoStatus = "OPEN" | "DONE" | "ARCHIVED";
export type RecurrenceType = "DAILY" | "WEEKLY" | "MONTHLY" | "CUSTOM_INTERVAL";
export type MediaType = "ANIME" | "MOVIE" | "SERIES";
export type WatchStatus = "PLANNED" | "WATCHING" | "COMPLETED" | "PAUSED" | "DROPPED";

export type Category = {
  id: string;
  name: string;
  color: string | null;
  icon: string | null;
  area: Area;
};

export type Todo = {
  id: string;
  title: string;
  description: string | null;
  status: TodoStatus;
  priorityLane: PriorityLane;
  area: Area;
  startAt: string | null;
  endAt: string | null;
  reminderAt: string | null;
  calendarEnabled: boolean;
  completedAt: string | null;
  category: Category | null;
};

export type HouseholdTask = {
  id: string;
  title: string;
  description: string | null;
  icon: string | null;
  recurrenceType: RecurrenceType;
  interval: number | null;
  nextDueAt: string | null;
  lastCompletedAt: string | null;
};

export type Note = {
  id: string;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
};

export type ShoppingItem = {
  id: string;
  name: string;
  quantity: string | null;
  checked: boolean;
};

export type ShoppingList = {
  id: string;
  name: string;
  items: ShoppingItem[];
};

export type WatchItem = {
  id: string;
  title: string;
  mediaType: MediaType;
  status: WatchStatus;
  releaseDate: string | null;
  platform: string | null;
  progress: number | null;
  totalEpisodes: number | null;
  rating: number | null;
  notes: string | null;
  seasons: WatchSeason[];
};

export type WatchSeason = {
  id: string;
  seasonNumber: number;
  title: string | null;
  releaseDate: string | null;
  episodes: WatchEpisode[];
};

export type WatchEpisode = {
  id: string;
  episodeNumber: number;
  title: string;
  releaseDate: string | null;
  watched: boolean;
  watchedAt: string | null;
};

export type TodayDashboard = {
  date: string;
  todos: {
    main: Todo[];
    side: Todo[];
    uniWork: Todo[];
    overdue: Todo[];
    dueToday: Todo[];
  };
  household: {
    dueToday: HouseholdTask[];
    overdue: HouseholdTask[];
  };
  shopping: {
    preview: ShoppingList[];
  };
  notes: {
    pinned: Note[];
  };
  integrations: {
    weather: null;
    news: null;
    mensa: null;
    vvs: null;
    serverStatus: null;
  };
};
