import * as alertStore from "./alert.store";
import { authApi } from "../api/auth.api";
import { User } from "../types";
import { useAuthStore } from "./auth.store";

jest.mock("../api/auth.api", () => ({ authApi: { removeAvatar: jest.fn(), uploadAvatar: jest.fn() } }));
jest.mock("../notifications/pushRegistration", () => ({ unregisterPush: jest.fn() }));
jest.mock("../offline/clearOfflineData", () => ({ clearOfflineData: jest.fn() }));
jest.mock("expo-secure-store", () => ({ deleteItemAsync: jest.fn(), getItemAsync: jest.fn(), setItemAsync: jest.fn() }));

const user: User = { avatarUrl: "/users/u1/avatar?v=1", displayName: "Anna", email: "anna@example.com", id: "u1" } as User;
const upload = { mimeType: "image/jpeg", name: "avatar.jpg", uri: "file:///avatar.jpg" };

describe("auth store profile picture", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(alertStore, "showAlert").mockImplementation(() => undefined);
    useAuthStore.setState({ accessToken: "token", avatarPreviewUri: null, refreshToken: "refresh", savedAccounts: [], user });
  });

  it("shows the chosen picture at once and keeps the answer of the backend", async () => {
    const saved = { ...user, avatarUrl: "/users/u1/avatar?v=2" };
    jest.mocked(authApi.uploadAvatar).mockResolvedValue(saved);

    const pending = useAuthStore.getState().setAvatar(upload);
    expect(useAuthStore.getState().avatarPreviewUri).toBe(upload.uri);
    await pending;

    expect(useAuthStore.getState().user).toEqual(saved);
  });

  it("puts the old picture back and tells the user when the upload fails", async () => {
    jest.mocked(authApi.uploadAvatar).mockRejectedValue(new Error("Netzwerk"));

    await useAuthStore.getState().setAvatar(upload);

    expect(useAuthStore.getState().user).toEqual(user);
    expect(useAuthStore.getState().avatarPreviewUri).toBeNull();
    expect(alertStore.showAlert).toHaveBeenCalledWith("Profilbild konnte nicht gespeichert werden", expect.any(String));
  });

  it("restores the picture when removing it fails", async () => {
    jest.mocked(authApi.removeAvatar).mockRejectedValue(new Error("Netzwerk"));

    await useAuthStore.getState().removeAvatar();

    expect(useAuthStore.getState().user?.avatarUrl).toBe(user.avatarUrl);
    expect(alertStore.showAlert).toHaveBeenCalledWith("Profilbild konnte nicht entfernt werden", expect.any(String));
  });
});
