import { screen, waitFor } from "@testing-library/react-native";
import { ApiError } from "../../api/client";
import { birthdaysApi } from "../../api/birthdays.api";
import { useAuthStore } from "../../store/auth.store";
import { createTestQueryClient, renderWithProviders as render } from "../../test/render";
import { Birthday } from "../../types";
import { BirthdaysScreen } from "./BirthdaysScreen";

jest.mock("../../notifications/pushRegistration", () => ({ unregisterPush: jest.fn() }));
jest.mock("../../api/birthdays.api", () => ({ birthdaysApi: { list: jest.fn() } }));
jest.mock("../../components/layout/Screen", () => ({ Screen: ({ children }: { children: React.ReactNode }) => children }));
jest.mock("../../components/birthdays/BirthdayCalendar", () => ({ BirthdayCalendar: () => null }));

const anna: Birthday = { day: 4, id: "b1", month: 5, name: "Anna", note: null, year: 1999 };

describe("BirthdaysScreen", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: "token", user: { displayName: "Kiran", email: "k@example.com", id: "u1" } });
  });

  it("keeps the cached list and shows the stale line when the refresh fails", async () => {
    jest.mocked(birthdaysApi.list).mockRejectedValue(new ApiError("Timeout after 10s (GET /birthdays)", 0));
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(["birthdays", "u1"], [anna]);

    render(<BirthdaysScreen />, { queryClient });

    expect(await screen.findByText(/nicht aktualisiert/)).toBeTruthy();
    expect(screen.queryByText("Geburtstage konnten nicht geladen werden")).toBeNull();
    expect(screen.getAllByText(/Anna/).length).toBeGreaterThan(0);
  });

  it("shows the error page when there is nothing cached", async () => {
    jest.mocked(birthdaysApi.list).mockRejectedValue(new ApiError("Server nicht erreichbar", 502));

    render(<BirthdaysScreen />);

    await waitFor(() => expect(screen.getByText("Geburtstage konnten nicht geladen werden")).toBeTruthy());
  });
});
