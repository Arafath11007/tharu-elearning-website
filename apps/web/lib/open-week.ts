/** The lesson chart asks the syllabus to open a week. They sit in different parts of the page. */
const EVENT = "edufex:open-week";

export const openWeek = (slug: string) =>
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: slug }));

export function onOpenWeek(listener: (slug: string) => void): () => void {
  const handler = (event: Event) => listener((event as CustomEvent<string>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
