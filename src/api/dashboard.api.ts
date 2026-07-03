import { apiRequest } from "./client";
import { TodayDashboard } from "../types";

export const dashboardApi = {
  today: (token: string) => apiRequest<TodayDashboard>("/dashboard/today", { token })
};
