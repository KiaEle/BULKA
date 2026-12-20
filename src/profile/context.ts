import { createContext, useContext } from "react";
import type { Profile } from "./model";
export const ProfileContext = createContext<{
  profile: Profile | null;
  save: (p: Profile) => void;
  reload: () => void;
  hasHistory: boolean;
} | null>(null);
export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw Error("Missing ProfileContext");
  return ctx;
}
