import { useCallback } from "react";
import { buildVoucherPrintHtml } from "../utils/voucherPrintDocument";

/**
 * Prints a fee voucher reliably, including on mobile.
 *
 * Earlier versions rendered the voucher into a hidden part of the SPA's own
 * page (either a portal appended to <body>, or - in one place - a div left
 * *inside* #root) and relied on `@media print { #root { display: none } }`
 * to hide the app and reveal just the voucher, then called `window.print()`
 * after a couple of animation frames. That is fragile in a few ways that
 * mainly show up on phones/tablets and in-app browsers:
 *   - if the printable node is ever left as a descendant of #root (as it
 *     was on the admin Finance page), hiding #root hides the voucher too -
 *     a parent's `display: none` cannot be undone by a child, so the
 *     voucher prints as a totally blank page every time, not just on mobile;
 *   - a lot of mobile browsers/WebViews don't apply the app's in-page
 *     `@media print` rules the same way desktop Chrome/Firefox do when the
 *     "print" action goes through the OS share sheet instead of a real
 *     print dialog;
 *   - the voucher is sized for an A4 *landscape* sheet; mobile browsers
 *     almost always force portrait, and the old fixed-height +
 *     `overflow: hidden` (added to stop a blank 2nd page on desktop)
 *     clipped nearly the whole voucher out of view as a result.
 *
 * Fix: print the voucher from a brand-new, fully standalone tab that
 * contains ONLY the voucher - its own <html>/<style>, nothing borrowed
 * from the app, no #root/print-only trick to depend on - with an always
 * visible "Print / Save as PDF" button so the user has a direct, reliable
 * way to trigger printing themselves (rather than relying on an
 * auto-triggered window.print() that some mobile browsers ignore when it
 * doesn't come from a direct tap). window.open() happens synchronously
 * inside the click handler so it can't be blocked as a popup. The 4
 * voucher copies always sit in one row on one page - their sizing uses
 * `vw` units (relative to the actual printed page width) instead of fixed
 * mm/pt, so they scale to fit whatever page width the browser ends up
 * using (landscape or portrait) instead of ever getting clipped.
 */
export default function usePrintVoucher() {
  const printVoucher = useCallback((record, student) => {
    // Must be called synchronously (no await before this) so mobile
    // browsers don't treat it as a blocked popup.
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      window.alert("Please allow pop-ups for this site, then tap \"Print Voucher\" again.");
      return;
    }

    const html = buildVoucherPrintHtml(record, student);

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

  // Kept only so any old code destructuring these still works; the voucher
  // no longer renders inside the app's own DOM.
  return { printRecord: null, printVoucher, containerRef: { current: null } };
}
