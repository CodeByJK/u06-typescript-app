// Gör om appens typer till element på sidan. Inget här hämtar, kontrollerar eller bestämmer. Det ritar bara.
//
// Filen tar emot ListItem, inte unknown. Den behöver inte fråga om titeln finns,
// för gränsen har redan lovat det.

import type { Departure } from "./types";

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

  li.append(title);

  return li;
}

export function renderList(
  listEl: HTMLElement,
  departures: Departure[],
): void {
  if (departures.length === 0) {
    const empty = document.createElement("li");
    empty.className = "events__empty";
    empty.textContent = "Inga avgångar att visa.";
    listEl.replaceChildren(empty);
    return;
  }

  listEl.replaceChildren(...departures.map(departureToElement));
}
