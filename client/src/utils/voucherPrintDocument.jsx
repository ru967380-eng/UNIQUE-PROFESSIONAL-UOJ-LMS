import ReactDOMServer from "react-dom/server";
import FeeVoucherDocument from "../components/FeeVoucherDocument";

/**
 * All CSS the voucher needs, self-contained inside the standalone print
 * document (see buildVoucherPrintHtml below) - nothing here depends on the
 * main app's index.css, so it can never be affected by app layout, other
 * pages' styles, or the app's own print rules.
 *
 * The 4 tear-off copies always sit side-by-side on one page, on every
 * device. Instead of fixed mm/pt sizes (which assumed a landscape page and
 * broke on mobile browsers that force portrait printing) every size here
 * is in `vw`, which for a printed page resolves relative to the actual
 * page width the browser ends up using - landscape or portrait, desktop or
 * mobile. So the 4 columns always divide the real page width and never get
 * clipped; on a narrower (portrait) page the text just scales down with
 * everything else, exactly like a responsive layout would.
 */
const VOUCHER_CSS = `
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body {
    font-family: Arial, Helvetica, sans-serif;
    color: #000;
    padding: 1.2vw;
  }

  .voucher-toolbar {
    display: flex;
    justify-content: center;
    margin-bottom: 12px;
  }
  .voucher-toolbar button {
    font-size: 14px;
    font-weight: 700;
    padding: 10px 22px;
    border-radius: 8px;
    border: none;
    background: #0f766e;
    color: #fff;
    cursor: pointer;
  }
  .voucher-tip {
    text-align: center;
    font-size: 12px;
    color: #555;
    margin: 0 0 12px;
  }

  /* ---------- Fee voucher print sheet (4 tear-off copies, always in one row) ---------- */
  /* Mirrors the official Spring/Fall Semester Fee Voucher PDF: Department/
     DAS, Student, Treasurer Office and Bank copies side by side. */
  .voucher-print {
    display: flex;
    flex-direction: row;
    flex-wrap: nowrap;
    gap: 1vw;
    width: 100%;
  }

  .voucher-copy {
    flex: 1 1 0;
    min-width: 0;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    border: 0.15vw solid #000;
    padding: 0.9vw;
    font-size: 0.8vw;
    line-height: 1.3;
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .voucher-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.4vw;
    border-bottom: 0.15vw solid #000;
    padding-bottom: 0.4vw;
  }
  .voucher-title { margin: 0; font-size: 1.3vw; font-weight: 700; text-transform: uppercase; line-height: 1.05; }
  .voucher-subtitle { margin: 0.2vw 0 0; font-size: 1vw; font-weight: 700; text-transform: uppercase; }
  .voucher-term { margin: 0.15vw 0 0; font-size: 0.85vw; font-weight: 700; }
  .voucher-logo { width: 3.8vw; height: 3.8vw; object-fit: contain; flex-shrink: 0; }

  .voucher-bank {
    margin: 0.5vw 0;
    padding-bottom: 0.5vw;
    border-bottom: 0.15vw solid #000;
    text-align: center;
    font-weight: 700;
    font-size: 0.8vw;
  }

  .voucher-dates {
    display: flex;
    justify-content: space-between;
    gap: 0.4vw;
    border-bottom: 0.15vw solid #000;
    padding-bottom: 0.35vw;
    margin-bottom: 0.55vw;
    font-weight: 700;
    font-size: 0.8vw;
    white-space: nowrap;
  }
  .voucher-dates u { text-underline-offset: 1.5px; }

  .voucher-section-title {
    margin: 0 0 0.55vw;
    text-align: center;
    font-weight: 700;
    text-decoration: underline;
    text-transform: uppercase;
    font-size: 0.9vw;
  }

  .voucher-fields p { margin: 0 0 0.45vw; white-space: nowrap; overflow: hidden; }
  .voucher-fields span { display: inline-block; min-width: 62%; border-bottom: 0.1vw solid #000; padding-left: 0.3vw; font-weight: 400; }
  .voucher-fields-row { display: flex; gap: 0.6vw; }
  .voucher-fields-row p { flex: 1; min-width: 0; }
  .voucher-fields-row span { min-width: 45%; }

  .voucher-table { margin-top: 0.55vw; width: 100%; border-collapse: collapse; font-size: 0.8vw; }
  .voucher-table th, .voucher-table td { border: 0.1vw solid #000; padding: 0.28vw 0.4vw; }
  .voucher-table th { background: #ffc000; text-transform: uppercase; font-weight: 700; text-align: left; }
  .voucher-table th:last-child, .voucher-table td:last-child { text-align: right; }
  .voucher-total-row td { font-weight: 700; border-top: 0.15vw solid #000; border-bottom: 0.15vw solid #000; }

  .voucher-signatures { margin-top: auto; padding-top: 1.8vw; display: flex; justify-content: space-between; gap: 1.2vw; font-size: 0.8vw; }
  .voucher-signatures span { display: block; padding-top: 0.3vw; border-top: 0.1vw solid #000; text-align: center; min-width: 20%; }

  .voucher-copy-label { margin: 0.6vw 0 0.3vw; text-align: center; font-weight: 700; font-size: 0.9vw; }
  .voucher-disclaimer { margin: 0; font-size: 0.6vw; line-height: 1.35; text-align: justify; }

  @media print {
    body { padding: 0.6vw; }
    .no-print { display: none !important; }
    .voucher-print { page-break-inside: avoid; }
  }
  @page { size: A4 landscape; margin: 8mm; }
`;

/**
 * Builds a complete, standalone HTML document (as a string) containing just
 * the fee voucher and nothing else from the app - no shared app CSS, no
 * app router/layout, no dependency on the app's #root/print-only trick.
 * The 4 copies always sit in one row on one page (see VOUCHER_CSS above).
 */
export function buildVoucherPrintHtml(record, student) {
  const markup = ReactDOMServer.renderToStaticMarkup(
    <FeeVoucherDocument record={record} student={student} />
  );

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<base href="${window.location.origin}/" />
<title>Fee Voucher</title>
<style>${VOUCHER_CSS}</style>
</head>
<body>
  <div class="voucher-toolbar no-print">
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <p class="voucher-tip no-print">Tip: if your device's print dialog offers a "Landscape" option, choosing it gives the clearest result - but Portrait works fine too, all 4 copies still fit on one page.</p>
  <div class="voucher-print">
    ${markup}
  </div>
</body>
</html>`;
}
