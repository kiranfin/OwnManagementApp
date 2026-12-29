import { CommonActions, ParamListBase, StackActions, StackNavigationState } from "@react-navigation/native";
import { HistoryRouter, MAX_HISTORY } from "./history";
import { sectionOfRoute } from "./routes";

const router = HistoryRouter({});
const routeNames = ["TodayHome", "TodosList", "NotesList", "NoteDetail", "SettingsHome", "JoinHousehold", "NewsArticle"];
const config = { routeGetIdList: {}, routeNames, routeParamList: {} };
type State = StackNavigationState<ParamListBase>;

const start = () => router.getInitialState(config) as State;

function run(state: State, ...actions: Parameters<typeof router.getStateForAction>[1][]) {
  return actions.reduce((current, action) => router.getStateForAction(current, action, config) as State, state);
}

const open = (name: string, params?: object) => CommonActions.navigate(name, params);
const names = (state: State) => state.routes.map((route) => route.name);

it("remembers the way through the modules", () => {
  const state = run(start(), open("NotesList"), open("NoteDetail", { noteId: "1" }), open("TodosList"));

  expect(names(state)).toEqual(["TodayHome", "NotesList", "NoteDetail", "TodosList"]);
  expect(names(run(state, CommonActions.goBack()))).toEqual(["TodayHome", "NotesList", "NoteDetail"]);
});

it("brings the open start screen of a module to the front instead of a second one", () => {
  const before = run(start(), open("NotesList"), open("TodosList"));
  const after = run(before, open("NotesList"));

  expect(names(after)).toEqual(["TodayHome", "TodosList", "NotesList"]);
  expect(after.routes[2].key).toBe(before.routes[1].key);
});

it("gives the reused screen the new params", () => {
  const state = run(start(), open("TodosList", { create: true }), open("NotesList"), open("TodosList"));

  expect(state.routes[state.index].params).toBeUndefined();
});

it("goes to the start screen of the module on popToTop", () => {
  const state = run(start(), open("SettingsHome"), open("JoinHousehold"), StackActions.popToTop());

  expect(names(state)).toEqual(["TodayHome", "SettingsHome"]);
});

it("keeps pushed screens with the same name apart and drops the oldest beyond the limit", () => {
  const pushes = Array.from({ length: MAX_HISTORY + 5 }, (_, index) => StackActions.push("NewsArticle", { detailsUrl: `${index}` }));
  const state = run(start(), ...pushes);

  expect(state.routes).toHaveLength(MAX_HISTORY);
  expect(state.index).toBe(MAX_HISTORY - 1);
  expect(state.routes[state.index].params).toEqual({ detailsUrl: `${MAX_HISTORY + 4}` });
});

it("marks the module a screen belongs to", () => {
  expect(sectionOfRoute("NoteDetail")).toBe("NotesList");
  expect(sectionOfRoute("JoinHousehold")).toBe("SettingsHome");
  expect(sectionOfRoute("TodosList")).toBe("TodosList");
});
