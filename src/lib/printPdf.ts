/** Opens the print dialog with a clean file name, e.g. "Alex-Morgan-CV". */
export function printAsPdf(fullName: string): void {
  const previous = document.title;
  document.title = `${fullName.trim().replace(/\s+/g, '-') || 'My'}-CV`;
  window.print();
  document.title = previous;
}
