import type { SavedStop } from "./types";

const STORAGE_KEY = "saved-stops";

export function saveStops(stops: SavedStop[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stops));
}



