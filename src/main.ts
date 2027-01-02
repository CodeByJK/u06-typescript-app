import { fetchJson, urlFor, fetchAvailableStops } from "./api";
import { parseDepartures, parseStops } from "./parse";
import type { Departure, SavedStop, Stop } from "./types";
import "./style.css";
import { renderList, renderStopResults, renderSavedStops } from "./render";
import { loadStops as loadSavedStops, saveStops } from "./storage";

// Vilken data som laddas: ?source=events (standard) | trasig | sl | broken
// Vilken hållplats, när källan är sl: ?site=1002
// Hur långsamt nätet låtsas vara: ?latency=1500 (millisekunder, standard 800)
const params = new URLSearchParams(location.search);
const url = urlFor(params.get("source"), params.get("site") ?? "1002");
const latency = Number(params.get("latency") ?? 800);

// ---------- 1. el – alla delar av sidan som vi uppdaterar ----------

function find(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`Hittar inte ${selector} i index.html`);
  return found;
}

function findButton(selector: string): HTMLButtonElement {
  const found = document.querySelector(selector);
  if (!(found instanceof HTMLButtonElement))
    throw new Error(`${selector} är inte en knapp`);
  return found;
}

function findInput(selector: string): HTMLInputElement {
  const found = document.querySelector(selector);

  if (!(found instanceof HTMLInputElement)) {
    throw new Error(`${selector} är inte ett input-fält`);
  }

  return found;
}

const el = {
  loadButton: findButton("#load-button"),
  loadLabel: find(".load-button__label"),
  status: find("#status"),
  list: find("#list"),
  stopForm: find("#stop-form"),
  stopName: findInput("#stop-name"),
  walkingTime: findInput("#walking-time"),
  stopResults: find("#stop-results"),
  savedStops: find("#saved-stops"),
};

// ---------- 2. state – allt appen vet just nu ----------

// state innehåller bara appens egna typer, aldrig unknown.
// Exemplet vet väldigt lite. Vilka lägen kan din app vara i, och vad vet den i varje läge?
const state: {
  departures: Departure[];
  skipped: number;
  stops: SavedStop[];
  availableStops: Stop[];
  selectedStop: Stop | null;
} = {
  departures: [],
  skipped: 0,
  stops: loadSavedStops(),
  availableStops: [],
  selectedStop: null,
};

// ---------- 3. Actions – de enda funktionerna som ändrar något ----------

// Ritar det som finns i state just nu.
function render(): void {
  renderList(el.list, state.departures);

  renderSavedStops(
  el.savedStops,
  state.stops,
  selectSavedStop,
  removeStop,
);

  const skipped =
    state.skipped > 0 ? ` ${state.skipped} gick inte att använda.` : "";

  el.status.textContent = `Visar ${state.departures.length} avgångar.${skipped}`;
  el.status.textContent += ` ${state.stops.length} sparade hållplatser.`;
}

function searchStops(query: string): Stop[] {
  const search = query.toLowerCase().trim();

  if (search.length < 2) {
    return [];
  }

  return state.availableStops
    .filter((stop) => stop.name.toLowerCase().includes(search))
    .slice(0, 10);
}

function selectStop(stop: Stop): void {
  state.selectedStop = stop;
  el.stopName.value = stop.name;

  renderStopResults(el.stopResults, [], selectStop);
}

function removeStop(id: number): void {
  state.stops = state.stops.filter((stop) => stop.id !== id);

  saveStops(state.stops);
  renderSavedStops(
  el.savedStops,
  state.stops,
  selectSavedStop,
  removeStop,
);
}

function selectSavedStop(stop: SavedStop): void {
  void load(stop);
}

type ButtonState = "idle" | "loading" | "success" | "error";

const BUTTON_LABEL: Record<ButtonState, string> = {
  idle: "Ladda data",
  loading: "Laddar…",
  success: "Klart!",
  error: "Försök igen",
};

let resetTimer: number | undefined;

async function loadStops(): Promise<void> {
  try {
    const data = await fetchAvailableStops();
    state.availableStops = parseStops(data);
  } catch (error) {
    console.error("Fel vid hämtning av hållplatser:", error);
  }
}

// TypeScript säger bara vilket läge knappen är i. style.css bestämmer hur läget ser ut.
function setButtonState(buttonState: ButtonState): void {
  el.loadButton.dataset.state = buttonState;
  el.loadLabel.textContent = BUTTON_LABEL[buttonState];
  el.loadButton.disabled = buttonState === "loading";

  // "Klart!" är ett ögonblick: tillbaka till vila efter 1,5 sekunder.
  window.clearTimeout(resetTimer);
  if (buttonState === "success") {
    resetTimer = window.setTimeout(() => setButtonState("idle"), 1500);
  }
}

// Hela vägen, i tre rader: hämta utifrån, gå över gränsen, spara i state.
async function load(stop?: SavedStop): Promise<void> {
  setButtonState("loading");

  try {
    const selectedUrl = stop ? urlFor("sl", String(stop.id)) : url;
    const data = await fetchJson(selectedUrl, latency); // utifrån: unknown
    const parsed = parseDepartures(data); // gränsen: unknown in, appens typer ut
    state.departures = parsed.departures; // appen: härifrån litar vi på typerna
    state.skipped = parsed.skipped;

    render();
    setButtonState("success");
  } catch (error) {
    // Det som kastas är också unknown.
    const message = error instanceof Error ? error.message : String(error);
    setButtonState("error");
    el.status.textContent = `Kunde inte ladda data (${message}).`;
  }
}

// ---------- 4. Wiring – lyssna på vad användaren vill, anropa en action ----------

el.loadButton.addEventListener("click", () => void load());

void loadStops();

renderSavedStops(
  el.savedStops,
  state.stops,
  selectSavedStop,
  removeStop,
);

el.stopName.addEventListener("input", () => {
  const query = el.stopName.value;
  const results = searchStops(query);

  renderStopResults(el.stopResults, results, selectStop);
});

el.stopForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (state.selectedStop === null) {
    return;
  }

  const walkingMinutes = Number(el.walkingTime.value);

  if (!Number.isInteger(walkingMinutes) || walkingMinutes < 1) {
    return;
  }

  const savedStop: SavedStop = {
    id: state.selectedStop.id,
    name: state.selectedStop.name,
    walkingMinutes,
  };

  state.stops.push(savedStop);
  saveStops(state.stops);
  renderSavedStops(
  el.savedStops,
  state.stops,
  selectSavedStop,
  removeStop,
);
});
