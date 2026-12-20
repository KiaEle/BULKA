import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { AppState } from "react-native";
import { dayKey } from "./db/diary";

// Reread SQLite on focus even when the calendar day hasn't changed.
export function useToday(byMinute = false) {
  const [, refresh] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout>;
      function update() {
        clearTimeout(timer);
        refresh((n) => n + 1);
        const midnight = new Date();
        if (byMinute) midnight.setSeconds(60, 0);
        else midnight.setHours(24, 0, 0, 0);
        timer = setTimeout(
          update,
          Math.max(100, midnight.getTime() - Date.now() + 100),
        );
      }
      update();
      const sub = AppState.addEventListener("change", (state) => {
        if (state === "active") update();
      });
      return () => {
        sub.remove();
        clearTimeout(timer);
      };
    }, [byMinute]),
  );
  return dayKey(new Date());
}
