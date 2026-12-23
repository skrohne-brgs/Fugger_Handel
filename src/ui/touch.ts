// Bedienung mit dem Finger: Was die Maus beim Darüberfahren zeigt, erscheint hier bei langem Drücken.

/** Wird das Gerät vor allem mit dem Finger bedient? */
export function isTouch(): boolean {
  return typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
}

const HOLD = 420;    // Millisekunden bis zum Hinweis
const SLIP = 10;     // so viele Pixel darf der Finger dabei wandern

/** Gesperrte Knöpfe nehmen selbst keine Berührung an, deshalb zählt hier die Fläche */
function hintAt(target: Element, x: number, y: number): HTMLElement | undefined {
  const inside = (el: Element) => {
    const r = el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  const box = target.closest("td, .panel, .topbar, .dialog, .message, .side-body") ?? target;
  const locked = [...box.querySelectorAll<HTMLElement>("button:disabled[title]")].find((b) => b.title && inside(b));
  const el = locked ?? target.closest<HTMLElement>("[title]") ?? undefined;
  return el?.title && el.dataset.hint !== "aus" ? el : undefined;
}

export function touchHints(root: HTMLElement): void {
  const bubble = document.createElement("div");
  bubble.className = "hint-bubble";
  bubble.setAttribute("role", "tooltip");
  document.body.append(bubble);

  let timer = 0;
  let hide = 0;
  let from: { x: number; y: number; id: number; el: HTMLElement } | undefined;
  let shown = false;

  const show = (el: HTMLElement) => {
    window.clearTimeout(hide);
    bubble.textContent = el.title;
    bubble.classList.add("show");
    const r = el.getBoundingClientRect();
    const b = bubble.getBoundingClientRect();
    const left = Math.max(8, Math.min(innerWidth - b.width - 8, r.left + r.width / 2 - b.width / 2));
    const above = r.top - b.height - 12;
    bubble.style.left = `${left}px`;
    bubble.style.top = `${above > 8 ? above : r.bottom + 12}px`;
  };
  const fadeOut = (ms: number) => {
    window.clearTimeout(hide);
    hide = window.setTimeout(() => bubble.classList.remove("show"), ms);
  };
  const cancel = () => {
    window.clearTimeout(timer);
    from = undefined;
  };

  root.addEventListener("pointerdown", (e) => {
    cancel();
    shown = false;
    fadeOut(0);
    if (e.pointerType !== "touch" || !e.isPrimary) return;
    const el = hintAt(e.target as Element, e.clientX, e.clientY);
    if (!el) return;
    from = { x: e.clientX, y: e.clientY, id: e.pointerId, el };
    timer = window.setTimeout(() => {
      shown = true;
      show(el);
    }, HOLD);
  }, true);
  root.addEventListener("pointermove", (e) => {
    if (from?.id === e.pointerId && !shown && Math.hypot(e.clientX - from.x, e.clientY - from.y) > SLIP) cancel();
  }, true);
  root.addEventListener("pointercancel", () => {
    cancel();
    if (shown) fadeOut(300);
    shown = false;
  }, true);
  root.addEventListener("pointerup", (e) => {
    if (from?.id !== e.pointerId) return;
    // Ein kurzer Tipp auf einen gesperrten Knopf erklärt, warum er gesperrt ist
    if (!shown && from.el.matches("button:disabled")) show(from.el);
    if (bubble.classList.contains("show")) fadeOut(1800);
    cancel();
  }, true);
  // Wer nur nachsehen wollte, soll nichts auslösen
  root.addEventListener("click", (e) => {
    if (!shown) return;
    shown = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);
  document.addEventListener("contextmenu", (e) => {
    if (isTouch() && !(e.target as Element).closest?.("input")) e.preventDefault();
  });
}
