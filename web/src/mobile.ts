/**
 * Phone layout: the menu becomes a full-screen sheet opened from the time bar,
 * the time sliders follow the finger anywhere on the track, and panels above
 * the time bar move with its height.
 */

/** Keep in sync with the "compact" media queries in app.css. */
export const COMPACT_QUERY = "(max-width: 640px), (pointer: coarse) and (max-height: 500px)";

export function setupMobile() {
  const compact = window.matchMedia(COMPACT_QUERY);
  const menu = document.getElementById("menu")!;
  const toggle = document.getElementById("menu-toggle")!;
  const openers = document.querySelectorAll<HTMLButtonElement>("button.menu-open");

  const setOpen = (open: boolean) => {
    menu.classList.toggle("collapsed", !open);
    toggle.setAttribute("aria-expanded", String(open));
    openers.forEach((b) => b.setAttribute("aria-expanded", String(open)));
  };
  openers.forEach((b) => b.addEventListener("click", () => setOpen(true)));
  // the menu's own toggle closes the sheet (bound in main.ts); keep the openers' state in step
  new MutationObserver(() =>
    openers.forEach((b) => b.setAttribute("aria-expanded", String(!menu.classList.contains("collapsed")))),
  ).observe(menu, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape" && compact.matches && !menu.classList.contains("collapsed")) setOpen(false);
  });
  // buttons that move the map are pointless behind the sheet
  document.getElementById("future-fly")?.addEventListener("click", () => compact.matches && setOpen(false));

  // the sheet starts closed on a phone; animate only after that first state is set
  const apply = () => {
    if (compact.matches) setOpen(false);
  };
  apply();
  compact.addEventListener("change", apply);
  requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("sheet-ready")));

  touchScrub(document.getElementById("time") as HTMLInputElement);
  touchScrub(document.getElementById("recent-time") as HTMLInputElement);
  trackBarHeight();
}

/**
 * Touch: jump to and follow the finger anywhere on the slider. The thumb is a
 * 3 px line, which touch browsers (iOS in particular) will not let you grab.
 */
function touchScrub(input: HTMLInputElement) {
  const setFrom = (x: number) => {
    const rect = input.getBoundingClientRect();
    const min = Number(input.min);
    const max = Number(input.max);
    const step = Number(input.step) || 1;
    const t = Math.min(Math.max((x - rect.left) / rect.width, 0), 1);
    const value = Math.round((min + t * (max - min)) / step) * step;
    if (Number(input.value) === value) return;
    input.value = String(value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  // stop the browser's own touch handling of the slider; pointer events still arrive
  input.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
  input.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    input.setPointerCapture(e.pointerId);
    setFrom(e.clientX);
  });
  input.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" && input.hasPointerCapture(e.pointerId)) setFrom(e.clientX);
  });
  input.addEventListener("pointerup", (e) => {
    if (e.pointerType !== "mouse") input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

/** --bar-top: distance from the bottom of the window to the top of the visible time bar. */
function trackBarHeight() {
  const bars = ["timebar", "recentbar"].map((id) => document.getElementById(id)!);
  const update = () => {
    const bar = bars.find((b) => !b.hidden);
    if (!bar) return;
    const top = window.innerHeight - bar.getBoundingClientRect().top;
    document.documentElement.style.setProperty("--bar-top", `${Math.round(top)}px`);
  };
  const observer = new ResizeObserver(update);
  bars.forEach((b) => observer.observe(b));
  window.addEventListener("resize", update);
  update();
}
