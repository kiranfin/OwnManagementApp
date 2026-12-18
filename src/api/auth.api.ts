import { Platform } from "react-native";
import { apiRequest } from "./client";
import { AuthResponse, User } from "../types";

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = LoginInput & {
  displayName?: string;
};

/** Uploading a picture takes longer than a normal request on a slow connection. */
export const AVATAR_UPLOAD_TIMEOUT_MS = 30_000;

export type AvatarUpload = { mimeType: string; name: string; uri: string };

export const authApi = {
  login: (input: LoginInput) => apiRequest<AuthResponse>("/auth/login", { body: input, method: "POST" }),
  register: (input: RegisterInput) => apiRequest<AuthResponse>("/auth/register", { body: input, method: "POST" }),
  logout: (token: string) => apiRequest<{ success: true }>("/auth/logout", { method: "POST", token }),
  me: (token: string) => apiRequest<User>("/auth/me", { token }),
  /** Sets the name the other household member sees and whether their changes are pushed to this account. */
  updateMe: (token: string, input: { displayName?: string; pushSharedEnabled?: boolean }) => apiRequest<User>("/auth/me", { body: input, method: "PATCH", token }),
  /** Sets the profile picture (JPEG, PNG or WebP up to 2 MB) and returns the user with the new `avatarUrl`. */
  uploadAvatar: async (token: string, file: AvatarUpload) => {
    const formData = new FormData();

    if (Platform.OS === "web") {
      formData.append("file", await (await fetch(file.uri)).blob(), file.name);
    } else {
      formData.append("file", { name: file.name, type: file.mimeType, uri: file.uri } as unknown as Blob);
    }

    return apiRequest<User>("/auth/me/avatar", { formData, method: "POST", timeoutMs: AVATAR_UPLOAD_TIMEOUT_MS, token });
  },
  removeAvatar: (token: string) => apiRequest<User>("/auth/me/avatar", { method: "DELETE", token }),
  refresh: (refreshToken: string) =>
    apiRequest<AuthResponse>("/auth/refresh", { body: { refreshToken }, method: "POST", skipAuthRefresh: true })
};
