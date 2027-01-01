// Gränsen. Här går datan utifrån över till appens egna typer.
//
// In kommer unknown: svaret från fetch, och det som låg i localStorage.
// Ut kommer typerna från types.ts, eller ett besked om att datan inte gick att använda.
//
// Gränsen gör två saker:
//
//   1. Kontrollerar. Är det ett objekt? Finns fälten? Har de rätt typ?
//      Det är här dina type guards bor.
//
//   2. Översätter. Datan utifrån byggs om till appens språk.
//      Ta bara med det appen använder, och ge det appens egna namn.
//
// Ingen annan fil läser rådata. Allt innanför gränsen litar på typerna,
// och behöver därför inte kontrollera något en gång till.

// import type { ListItem, ParsedList } from "./types";

// ---------- Exemplet ----------
//
// Exemplet känner bara igen evenemang, och tar bara med id och titel.
// Prova ?source=trasig och ?source=sl och se vad gränsen säger.
//
// Två beslut är redan tagna här. Är de rätt för din app?
//   - Saknas hela listan kastas ett fel, och appen visar felläget.
//   - Är en enda rad trasig hoppas den över, och resten visas.

import type { Departure, ParsedDepartures, DepartureStatus, Stop } from "./types";

export function parseDepartures(data: unknown): ParsedDepartures {
  if (typeof data !== "object" || data === null) {
    throw new Error("Datan är inte ett objekt");
  }

  if (!("departures" in data) || !Array.isArray(data.departures)) {
    throw new Error("Datan innehåller ingen lista med avgångar");
  }

  const rawDepartures: unknown[] = data.departures;
  const departures: Departure[] = [];
  let skipped = 0;

  for (const raw of rawDepartures) {
    const departure = parseDeparture(raw);

    if (departure === null) {
      skipped += 1;
    } else {
      departures.push(departure);
    }
  }

  return { departures, skipped };
}

function parseDeparture(raw: unknown): Departure | null {
  if (typeof raw !== "object" || raw === null) return null;

  if (!("destination" in raw) || typeof raw.destination !== "string") {
    return null;
  }

  if (!("scheduled" in raw) || typeof raw.scheduled !== "string") {
    return null;
  }

  if (!("expected" in raw) || typeof raw.expected !== "string") {
    return null;
  }

  if (!("line" in raw) || typeof raw.line !== "object" || raw.line === null) {
    return null;
  }

  if (
    !("designation" in raw.line) ||
    typeof raw.line.designation !== "string"
  ) {
    return null;
  }

  if (
    !("journey" in raw) ||
    typeof raw.journey !== "object" ||
    raw.journey === null
  ) {
    return null;
  }

  if (!("id" in raw.journey) || typeof raw.journey.id !== "number") {
    return null;
  }

  if (!("state" in raw) || typeof raw.state !== "string") {
    return null;
  }

  const line = raw.line.designation;
  const scheduledTime = raw.scheduled;
  const expectedTime = raw.expected;

  let status: DepartureStatus;

  switch (raw.state) {
    case "CANCELLED":
      status = "cancelled";
      break;

    case "EXPECTED":
    case "ATSTOP":
    case "NORMALPROGRESS":
      status = scheduledTime === expectedTime ? "on-time" : "delayed";
      break;

    default:
      status = "unknown";
  }

  const id = String(raw.journey.id);

  return {
    id,
    line,
    destination: raw.destination,
    scheduledTime,
    expectedTime,
    status,
  };
}

function isStop(value: unknown): value is Stop {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "name" in value &&
    typeof value.name === "string"
  );
}

export function parseStops(data: unknown): Stop[] {
  if (!Array.isArray(data)) {
    return [];
  }

  return data.filter(isStop);
}