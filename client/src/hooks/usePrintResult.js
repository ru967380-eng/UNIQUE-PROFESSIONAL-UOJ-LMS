import { useCallback } from "react";
import { buildResultPrintHtml, buildAllResultsPrintHtml } from "../utils/resultPrintDocument";

/**
 * Prints an exam result reliably, including on mobile - same fix as
 * usePrintVoucher.js, applied here.
 *
 * The previous approach (usePrintDocument.js + PrintPortal.jsx) rendered the
 * result into a portal appended to <body> and relied on
 * `@media print { #root { display: none } }` to hide the app and reveal
 * just the result, then called `window.print()` after a couple of animation
 * frames. That works on most desktop browsers, but on a lot of phones/
 * tablets - especially when "Print" is triggered through the OS share sheet
 * rather than a real browser print dialog - the in-page @media print rules
 * never get applied the way they do on desktop, and the result prints as a
 * blank page.
 *
 * Fix: open a brand-new, fully standalone tab that contains ONLY the result
 * - its own <html>/<style>, nothing borrowed from the app - with an always
 * visible "Print / Save as PDF" button so there's a direct, reliable way to
 * trigger printing (rather than only an auto-triggered window.print() that
 * some mobile browsers silently ignore). window.open() happens synchronously
 * inside the click handler so it can't be blocked as a popup.
 */
export default function usePrintResult() {
  const openPrintTab = useCallback((html) => {
    // Must be called synchronously (no await before this) so mobile
    // browsers don't treat it as a blocked popup.
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      window.alert("Please allow pop-ups for this site, then tap \"Print / Download\" again.");
      return;
    }

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();

    // Best-effort auto-print once everything (including the university
    // logo) has actually loaded. If a mobile browser blocks this, the
    // always-visible "Print / Save as PDF" button in the new tab still
    // works, since that is a direct user tap.
    printWindow.addEventListener("load", () => {
      printWindow.focus();
      try {
        printWindow.print();
      } catch (err) {
        // Ignore - the on-page Print button covers this case.
      }
    });
  }, []);

  const printOne = useCallback(
    (record, student) => openPrintTab(buildResultPrintHtml(record, student)),
    [openPrintTab]
  );

  const printAll = useCallback(
    (records, student) => openPrintTab(buildAllResultsPrintHtml(records, student)),
    [openPrintTab]
  );

  return { printOne, printAll };
}
