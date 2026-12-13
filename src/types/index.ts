export type User = {
  id: string;
  email: string;
  displayName: string | null;
  /** Push messages about the other household member's changes. Missing counts as on. */
  pushSharedEnabled?: boolean;
};

/** A person as the backend names them on shared entries. */
export type PersonRef = {
  id: string;
  displayName: string;
};

export type HouseholdMember = {
  id: string;
  displayName: string;
  email: string;
  role: "MEMBER" | "OWNER";
};

/** The household of the signed in user, at most two members. */
export type Household = {
  id: string;
  members: HouseholdMember[];
};

/** A fresh invite code. The code is only returned once, the backend keeps a hash. */
export type HouseholdInvite = {
  code: string;
  expiresAt: string;
  link: string;
};

/** What a code shows before joining. */
export type HouseholdInvitePreview = {
  expiresAt: string;
  inviterName: string;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

export type Area = "PERSONAL" | "UNI" | "WORK";
export type PriorityLane = "MAIN" | "SIDE" | "UNI_WORK";
export type TodoStatus = "OPEN" | "DONE" | "ARCHIVED";
export type RecurrenceType = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY" | "CUSTOM_INTERVAL";
export type MediaType = "ANIME" | "MOVIE" | "SERIES";
export type WatchStatus = "PLANNED" | "WATCHING" | "COMPLETED" | "PAUSED" | "DROPPED";

export type WeatherLocation = {
  id: string;
  name: string;
  displayName: string;
  latitude: number;
  longitude: number;
  elevationM: number | null;
  timezone: string | null;
  country: string | null;
  countryCode: string | null;
  admin1: string | null;
  population: number | null;
  postcodes: string[];
};

export type WeatherCondition = {
  weatherCode: number | null;
  weatherLabel: string;
};

export type WeatherCurrent = WeatherCondition & {
  time: string;
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  relativeHumidityPercent: number | null;
  precipitationMm: number | null;
  cloudCoverPercent: number | null;
  windSpeedKmh: number | null;
  windDirectionDegrees: number | null;
  windGustsKmh: number | null;
  uvIndex: number | null;
  isDay: boolean | null;
};

export type WeatherHour = WeatherCondition & {
  time: string;
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  relativeHumidityPercent: number | null;
  precipitationProbabilityPercent: number | null;
  precipitationMm: number | null;
  rainMm: number | null;
  showersMm: number | null;
  snowfallCm: number | null;
  cloudCoverPercent: number | null;
  windSpeedKmh: number | null;
  windDirectionDegrees: number | null;
  windGustsKmh: number | null;
  uvIndex: number | null;
  isDay: boolean | null;
};

export type WeatherDay = WeatherCondition & {
  date: string;
  temperatureMaxC: number | null;
  temperatureMinC: number | null;
  sunrise: string | null;
  sunset: string | null;
  uvIndexMax: number | null;
  precipitationSumMm: number | null;
  precipitationProbabilityMaxPercent: number | null;
  windSpeedMaxKmh: number | null;
};

export type WeatherForecast = {
  provider: "open-meteo";
  generatedAt: string;
  location: {
    label: string | null;
    latitude: number;
    longitude: number;
    elevationM: number | null;
    timezone: string | null;
    timezoneAbbreviation: string | null;
  };
  units: {
    temperature: "celsius";
    windSpeed: "km/h";
    precipitation: "mm";
    snowfall: "cm";
    uvIndex: "index";
  };
  current: WeatherCurrent | null;
  hourly: WeatherHour[];
  daily: WeatherDay[];
};

export type WeatherLocationSearch = {
  provider: "open-meteo";
  query: string;
  locations: WeatherLocation[];
};

export type TransitStop = {
  id: string;
  name: string;
  shortName: string;
  parentName: string | null;
  latitude: number | null;
  longitude: number | null;
  matchQuality: number | null;
  stopId: string | null;
};

export type TransitStopSearch = {
  provider: "vvs";
  query: string;
  locations: TransitStop[];
};

export type TransitConnection = {
  id: string;
  name: string;
  icon: string | null;
  originId: string;
  originName: string;
  destinationId: string;
  destinationName: string;
  sortOrder: number;
  transitPlaceId: string;
};

export type TransitPlace = {
  id: string;
  name: string;
  icon: string | null;
  latitude: number;
  longitude: number;
  radiusKm: number;
  /** Minutes to walk to the stops of this place, null when not set. */
  walkMinutes: number | null;
  connections: TransitConnection[];
  distanceKm?: number;
};

export type TransitLeg = {
  delayMinutes: number | null;
  destinationName: string | null;
  direction: string | null;
  durationMinutes: number | null;
  lineName: string | null;
  originName: string | null;
  plannedArrival: string | null;
  plannedDeparture: string | null;
  platform: string | null;
  productClass: number | null;
  productName: string | null;
  realtimeArrival: string | null;
  realtimeDeparture: string | null;
};

export type TransitLiveJourney = {
  delayMinutes: number | null;
  direction: string | null;
  durationMinutes: number | null;
  interchanges: number;
  legs: TransitLeg[];
  lineName: string | null;
  lineNumber: string | null;
  plannedArrival: string | null;
  plannedDeparture: string | null;
  platform: string | null;
  productClass: number | null;
  productName: string | null;
  realtimeArrival: string | null;
  realtimeDeparture: string | null;
};

export type TransitActiveConnection = TransitConnection & {
  error: string | null;
  live: TransitLiveJourney | null;
};

export type TransitActive = {
  provider: "vvs";
  generatedAt: string;
  place: TransitPlace | null;
  connections: TransitActiveConnection[];
};

export type TransitOverviewPlace = Omit<TransitPlace, "connections" | "distanceKm"> & {
  connections: TransitActiveConnection[];
  distanceKm: number | null;
};

export type TransitOverview = {
  provider: "vvs";
  generatedAt: string;
  activePlaceId: string | null;
  places: TransitOverviewPlace[];
};

export type Category = {
  id: string;
  name: string;
  color: string | null;
  icon: string | null;
  area: Area;
};

/** Where a todo comes from. Missing means it is a normal todo of the app (backend). */
export type TodoSource = "samsung";

export type TodoSubtask = {
  id: string;
  title: string;
  done: boolean;
  position: number;
};

export type Todo = {
  id: string;
  /** Set for read-only entries imported from the device calendar. Never sent to the backend. */
  source?: TodoSource;
  /** Only set on imported entries: the event has no times, just days. */
  allDay?: boolean;
  title: string;
  description: string | null;
  status: TodoStatus;
  priorityLane: PriorityLane;
  area: Area;
  startAt: string | null;
  endAt: string | null;
  reminderAt: string | null;
  /** false = no notification for this todo. Missing counts as true. */
  reminderEnabled?: boolean;
  calendarEnabled: boolean;
  completedAt: string | null;
  category: Category | null;
  /**
   * Key of the device calendar event. On imported entries it identifies the event, on real todos it marks
   * the event the todo was taken over from (that event is then no longer shown).
   */
  externalKey?: string | null;
  /** Checklist of the todo in list order. Missing on device calendar entries and in caches from before 0.14.0. */
  subtasks?: TodoSubtask[];
  /** Repeat rule. Only the open occurrence of a series exists, completing it creates the next one. */
  recurrenceType?: RecurrenceType | null;
  /** Days between occurrences of a CUSTOM_INTERVAL rule. */
  recurrenceInterval?: number | null;
  /** Weekdays of a WEEKLY rule, 1 = Monday to 7 = Sunday. Empty = every 7 days. */
  recurrenceWeekdays?: number[];
  /** No occurrence after this instant. */
  recurrenceUntil?: string | null;
  /** Id of the first todo of the series. */
  seriesId?: string | null;
  /** Uni course of an imported or hand made submission. */
  uniCourseId?: string | null;
  /** Set while ILIAS no longer lists this imported deadline ("Nicht mehr in ILIAS"). */
  sourceMissingAt?: string | null;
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
  /** Null for a private routine, the household id for a shared one. */
  householdId: string | null;
  shared: boolean;
  /** Who has to do it. Null means both. */
  assignee: PersonRef | null;
  /** Switches the assignee after each completion. */
  rotate: boolean;
  lastCompletedBy: PersonRef | null;
};

/** One entry of the history of a routine: who finished it and when. */
export type HouseholdCompletion = {
  id: string;
  completedAt: string;
  user: PersonRef | null;
};

export type Note = {
  id: string;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Birthday = {
  id: string;
  name: string;
  day: number;
  month: number;
  year: number | null;
  note: string | null;
  /** Days before the birthday for the early reminder. null = the app's default, 0 = none. */
  leadDays?: number | null;
  /** Missing in caches from before 0.16.0. */
  giftIdeas?: GiftIdea[];
};

export type GiftIdea = {
  id: string;
  title: string;
  note: string | null;
  url: string | null;
  priceCents: number | null;
  /** true = bought. */
  done: boolean;
  doneAt: string | null;
  position: number;
};

export type ShoppingItem = {
  id: string;
  name: string;
  /** Free text like "2 Stück" or "500 g". */
  quantity: string | null;
  note: string | null;
  checked: boolean;
  /** Marked items stand at the top of their market and are highlighted. */
  marked: boolean;
  shoppingListId: string;
  createdAt: string;
  createdBy: PersonRef | null;
  checkedBy: PersonRef | null;
  checkedAt: string | null;
};

/** A market in the Einkauf module. Each one is its own section with its own items. */
export type ShoppingList = {
  id: string;
  name: string;
  /** #RRGGBB, null for markets created before colors existed. */
  color: string | null;
  position: number;
  householdId: string | null;
  shared: boolean;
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
  genres: string[];
  /** Link to a cover, or a relative backend path for an uploaded one. */
  coverUrl: string | null;
  seasons: WatchSeason[];
  /** Id of the lookup result the entry is linked to, e.g. "TVMAZE:44933". Missing before 0.15.0. */
  externalId?: string | null;
  /** false = the background sync skips this entry. */
  autoSync?: boolean;
  syncedAt?: string | null;
  /** Air time and label ("Folge 7") of the next episode known to the source. */
  nextEpisodeAt?: string | null;
  nextEpisodeLabel?: string | null;
};

export type WatchGenre = {
  id: string;
  mediaType: MediaType;
  name: string;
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
  /** true = title and date come from the source and the sync may change them. */
  synced?: boolean;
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
    weather: WeatherForecast | null;
    news: null;
    mensa: null;
    vvs: null;
    serverStatus: null;
  };
};

export type CanteenDiet = "vegan" | "vegetarian" | "meat" | "fish";

export type CanteenPriceGroup = "students" | "employees" | "guests";

export type CanteenNutrition = {
  per: string;
  energyKj: number | null;
  energyKcal: number | null;
  fat: number | null;
  saturatedFat: number | null;
  carbohydrates: number | null;
  sugar: number | null;
  protein: number | null;
  salt: number | null;
};

export type CanteenMeal = {
  id: string;
  category: string;
  subcategory: string | null;
  name: string;
  imageUrl: string | null;
  prices: Record<CanteenPriceGroup, number | null> & {
    /** Set for buffet items sold by weight, e.g. "100 g". */
    unit: string | null;
  };
  diet: CanteenDiet | null;
  /** Pictogram labels except vegan and vegetarian, e.g. "Veganer Renner", "Schwein". */
  labels: string[];
  allergens: string[];
  additives: string[];
  nutrition: CanteenNutrition | null;
};

export type CanteenCategory = {
  name: string;
  meals: CanteenMeal[];
};

export type CanteenDay = {
  locationId: number;
  locationName: string;
  /** "YYYY-MM-DD" */
  date: string;
  closed: boolean;
  categories: CanteenCategory[];
  fetchedAt: string;
};

export type CanteenLocation = {
  id: number;
  name: string;
};

// Server module. Mirrors OwnManagementBackend/src/server/server.types.ts and monitored-services.service.ts.

export type ServerMetricType = "cpu" | "network" | "disk";
export type ServerMetricRange = "1h" | "24h" | "7d";

export type ServerInfo = {
  id: number;
  name: string;
  status: string;
  created: string;
  type: { name: string; cores: number; memoryGb: number; diskGb: number };
  location: { city: string; code: string; country: string };
  ipv4: string | null;
  ipv6: string | null;
  image: string | null;
  traffic: { includedBytes: number | null; outgoingBytes: number | null; ingoingBytes: number | null };
};

export type ServerSystemStats = {
  platform: string;
  hostname: string;
  cpuCount: number;
  /** Whole machine, 0 to 100. */
  cpuPercent: number | null;
  load: [number, number, number] | null;
  uptimeSeconds: number;
  memory: { totalBytes: number; availableBytes: number } | null;
  disk: { path: string; totalBytes: number; freeBytes: number } | null;
};

export type ServerOverview = {
  hetznerConfigured: boolean;
  hetznerError: string | null;
  server: ServerInfo | null;
  system: ServerSystemStats;
  updatedAt: string;
};

export type ServerMetricSeriesKey = "cpu" | "in" | "out" | "read" | "write";

export type ServerMetrics = {
  type: ServerMetricType;
  range: ServerMetricRange;
  stepSeconds: number;
  unit: "percent" | "bytesPerSecond";
  /** points: [timestamp in ms, value]. */
  series: { key: ServerMetricSeriesKey; points: [number, number][] }[];
};

export type ServiceExpect = "2xx" | "200" | "json";
export type ServiceStatus = "online" | "slow" | "offline" | "unknown" | "paused";
export type ServiceReason = "process_missing" | "timeout" | "refused" | "http_status" | "unexpected_body" | "error";

export type MonitoredService = {
  id: string;
  name: string;
  healthUrl: string;
  expect: ServiceExpect;
  timeoutMs: number;
  enabled: boolean;
  source: "self" | "manual" | "discovered";
  status: ServiceStatus;
  reason: ServiceReason | null;
  lastCheck: {
    checkedAt: string;
    ok: boolean;
    statusCode: number | null;
    latencyMs: number | null;
    error: string | null;
    processRunning: boolean | null;
  } | null;
  lastOkAt: string | null;
  /** Start of the current outage, null while online. */
  failingSince: string | null;
  uptime24h: number | null;
  uptime7d: number | null;
  avgLatency24h: number | null;
  /** Oldest first, at most 40. */
  recent: { checkedAt: string; state: "ok" | "slow" | "fail"; latencyMs: number | null }[];
};

export type HealthCheckResult = {
  ok: boolean;
  slow: boolean;
  statusCode: number | null;
  latencyMs: number | null;
  error: string | null;
  reason: ServiceReason | null;
  processRunning: boolean | null;
  bodyPreview: string | null;
};

export type DiscoveredService = {
  key: string;
  via: "process" | "docker";
  name: string;
  port: number;
  command: string | null;
  directory: string | null;
  healthPath: string | null;
  statusCode: number | null;
  suggestedUrl: string;
};

export type NewsFeedId = "top" | "inland" | "ausland" | "wirtschaft" | "sport" | "wissen" | "region";

export type NewsItem = {
  id: string;
  /** Short line above the title, e.g. "Krieg gegen die Ukraine". */
  topline: string | null;
  title: string;
  /** One sentence summary. Sport items from sportschau.de come without it. */
  summary: string | null;
  publishedAt: string | null;
  ressort: string | null;
  breaking: boolean;
  /** Square thumbnail. */
  imageUrl: string | null;
  /** 16:9 image for the large first item. */
  wideImageUrl: string | null;
  /** Large square image for the stories. Missing on a backend that is not updated yet, then the other images are used. */
  storyImageUrl?: string | null;
  /** Web article, for sharing and as the browser fallback. */
  url: string;
  /** tagesschau JSON of the full article, opened in the article screen. Null when there is none. */
  detailsUrl: string | null;
};

export type NewsFeed = {
  feed: NewsFeedId;
  fetchedAt: string;
  items: NewsItem[];
};

/** A piece of a paragraph. `articleUrl` opens another article in the app, `webUrl` the browser. */
export type NewsSpan = {
  text: string;
  bold?: true;
  italic?: true;
  articleUrl?: string;
  webUrl?: string;
};

export type NewsBlock =
  | { type: "paragraph"; lead: boolean; spans: NewsSpan[] }
  | { type: "heading"; text: string }
  | { type: "quote"; text: string; author: string | null }
  | { type: "image"; url: string; caption: string | null; copyright: string | null }
  | {
      type: "teaser";
      topline: string | null;
      title: string;
      text: string | null;
      imageUrl: string | null;
      articleUrl: string | null;
      webUrl: string | null;
    }
  | { type: "info"; title: string; spans: NewsSpan[] };

export type NewsRelated = {
  id: string;
  topline: string | null;
  title: string;
  imageUrl: string | null;
  publishedAt: string | null;
  articleUrl: string;
  webUrl: string | null;
};

export type NewsArticle = {
  url: string;
  webUrl: string;
  topline: string | null;
  title: string;
  publishedAt: string | null;
  ressort: string | null;
  imageUrl: string | null;
  imageCopyright: string | null;
  blocks: NewsBlock[];
  related: NewsRelated[];
  /** Has videos or audios, which only the website shows. */
  hasMedia: boolean;
  fetchedAt: string;
};
export * from "./coc";
export * from "./nutrition";
export * from "./tischtennis";
export * from "./uni";
