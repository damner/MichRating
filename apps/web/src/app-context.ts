import { createContext, useContext } from "react";
import type { RatingTable } from "@michrating/domain";
import type { AppData } from "./storage";

export type Role = "member" | "admin";

export interface AppContextValue {
  data: AppData;
  table: RatingTable;
  role: Role;
  setRole: (role: Role) => void;
  update: (updater: (data: AppData) => AppData) => void;
  replace: (data: AppData) => void;
  reset: () => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) {
    throw new Error("AppContext не подключён");
  }
  return value;
}