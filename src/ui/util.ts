export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function mark(n: number): string {
  return `${Math.round(n).toLocaleString("de-DE")} Mark`;
}

export function num(n: number): string {
  return Math.round(n).toLocaleString("de-DE");
}
