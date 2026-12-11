/** Opens the print dialog with a clean file name, e.g. "Alex Morgan - CV".
 *
 * The browser offers to name the saved file after the page title, so the title is set
 * to "<Full name> - CV" for the moment of printing and then restored. The ".pdf" part
 * is added by the browser's "Save as PDF", so it is not included here.
 */
export function printAsPdf(fullName: string): void {
  const previous = document.title;
  const name = fullName.trim() || 'My';
  document.title = `${name} - CV`;
  try {
    window.print();
  } finally {
    document.title = previous;
  }
}
