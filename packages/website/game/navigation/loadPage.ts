// A full page load, so the server renders the game's shell again for the session the browser has
// now; a client navigation keeps the layout it rendered before.
export function loadPage(url: string): void {
  window.location.assign(url);
}
