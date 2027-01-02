// Gör om appens typer till element på sidan. Inget här hämtar, kontrollerar eller bestämmer. Det ritar bara.
//
// Filen tar emot ListItem, inte unknown. Den behöver inte fråga om titeln finns,
// för gränsen har redan lovat det.

import type { Departure, DepartureStatus, Stop, SavedStop } from "./types";

function getStatusText(status: DepartureStatus): string {
  switch (status) {
    case "on-time":
      return "I tid";

    case "delayed":
      return "Försenad";

    case "cancelled":
      return "Inställd";

    case "unknown":
      return "Okänd status";
  }
}

function departureToElement(departure: Departure): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "event";

  const time = new Date(departure.expectedTime);
  const formattedTime = time.toLocaleTimeString("sv-SE", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const title = document.createElement("h2");
  title.className = "event__title";
  title.textContent = `${formattedTime} – Linje ${departure.line} mot ${departure.destination}`;

  const status = document.createElement("span");
  status.className = `event__status event__status--${departure.status}`;
  status.textContent = getStatusText(departure.status);

  li.append(title, status);

  return li;
}

export function renderList(listEl: HTMLElement, departures: Departure[]): void {
  if (departures.length === 0) {
    const empty = document.createElement("li");
    empty.className = "events__empty";
    empty.textContent = "Inga avgångar att visa.";
    listEl.replaceChildren(empty);
    return;
  }

  listEl.replaceChildren(...departures.map(departureToElement));
}

export function renderStopResults(
  container: HTMLElement,
  results: Stop[],
  onSelect: (stop: Stop) => void,
): void {
  container.replaceChildren();

  results.forEach((stop) => {
    const li = document.createElement("li");
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = stop.name;

    button.addEventListener("click", () => onSelect(stop));

    li.append(button);
    container.append(li);
  });
}

export function renderSavedStops(
  container: HTMLElement,
  stops: SavedStop[],
  onSelect: (stop: SavedStop) => void,
  onRemove: (id: number) => void,
): void {
  container.replaceChildren();

  stops.forEach((stop) => {
    const li = document.createElement("li");

    const selectButton = document.createElement("button");

    selectButton.type = "button";
    selectButton.textContent = "Visa avgångar";

    selectButton.addEventListener("click", () => onSelect(stop));

    const removeButton = document.createElement("button");

    removeButton.type = "button";
    removeButton.textContent = "Ta bort";

    removeButton.addEventListener("click", () => onRemove(stop.id));
    li.textContent = `${stop.name} – ${stop.walkingMinutes} min gångtid `;

    li.append(selectButton, removeButton);

    container.append(li);
  });
}
