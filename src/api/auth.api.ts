import { apiRequest } from "./client";
import { AuthResponse, User } from "../types";

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = LoginInput & {
  displayName?: string;
};

export const authApi = {
  login: (input: LoginInput) => apiRequest<AuthResponse>("/auth/login", { body: input, method: "POST" }),
  register: (input: RegisterInput) => apiRequest<AuthResponse>("/auth/register", { body: input, method: "POST" }),
  logout: (token: string) => apiRequest<{ success: true }>("/auth/logout", { method: "POST", token }),
  me: (token: string) => apiRequest<User>("/auth/me", { token }),
  /** Sets the name the other household member sees and whether their changes are pushed to this account. */
  updateMe: (token: string, input: { displayName?: string; pushSharedEnabled?: boolean }) => apiRequest<User>("/auth/me", { body: input, method: "PATCH", token }),
  refresh: (refreshToken: string) =>
    apiRequest<AuthResponse>("/auth/refresh", { body: { refreshToken }, method: "POST", skipAuthRefresh: true })
};
