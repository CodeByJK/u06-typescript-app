import type { SavedStop } from "./types";

const STORAGE_KEY = "saved-stops";

export function saveStops(stops: SavedStop[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stops));
}


function isSavedStop(value: unknown): value is SavedStop {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "name" in value &&
    typeof value.name === "string" &&
    "walkingMinutes" in value &&
    typeof value.walkingMinutes === "number"
  );
}

export function loadStops(): SavedStop[] {
  const stored = localStorage.getItem(STORAGE_KEY);

  if (stored === null) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(isSavedStop);
  } catch {
    return [];
  }
}


