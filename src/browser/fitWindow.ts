/** The smallest window the game is laid out for. */
const WIDTH = 1088;
const HEIGHT = 720;
/** Any smaller and the small print is hard to read, so the page scrolls instead. */
const SMALLEST = 0.75;

/** How much smaller the game is drawn just now. 1 is full size. */
export const currentFit = () =>
  Number(document.documentElement.style.getPropertyValue('--fit')) || 1;

/** Draws the whole game smaller in a window too small for it, so that nothing is out of view. */
export function fitWindow() {
  const root = document.documentElement;
  const apply = () => {
    const fit = Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT, 1);
    // Rounded down, as a fraction of a pixel over would bring a scrollbar.
    const scale = Math.max(Math.floor(fit * 1000) / 1000, SMALLEST);
    // Read by .app. Menus and tooltips are drawn outside it at full size, as the browser
    // would put them in the wrong place if they were scaled as well.
    root.style.setProperty('--fit', String(scale));
  };
  apply();
  window.addEventListener('resize', apply);
}
