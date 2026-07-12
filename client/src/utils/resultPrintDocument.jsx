import ReactDOMServer from "react-dom/server";
import ResultDocument from "../components/ResultDocument";
import AllResultsDocument from "../components/AllResultsDocument";

/**
 * All CSS the result printout needs, self-contained inside the standalone
 * print document (see buildResultPrintHtml / buildAllResultsPrintHtml below)
 * - nothing here depends on the main app's index.css, and nothing here
 * depends on the app's own #root/print-only/@media-print trick.
 *
 * That old in-app trick (rendering the result into a portal appended to
 * <body>, then hiding #root and calling window.print() after a couple of
 * animation frames) is exactly what usePrintVoucher.js already had to move
 * away from, for the same reason: a lot of mobile browsers/WebViews don't
 * apply an app's in-page @media print rules the same way desktop Chrome/
 * Firefox do when "print" goes through the OS share sheet instead of a real
 * print dialog, and the result comes out as a blank page. Opening a brand
 * new, fully standalone tab that contains ONLY the result - its own
 * <html>/<style>, an always-visible "Print / Save as PDF" button - sidesteps
 * that entirely instead of trying to patch around it.
 */
const RESULT_CSS = `
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body { font-family: Arial, Helvetica, sans-serif; color: #000; }

  .result-toolbar {
    display: flex;
    justify-content: center;
    padding: 14px 0 4px;
  }
  .result-toolbar button {
    font-size: 14px;
    font-weight: 700;
    padding: 10px 22px;
    border-radius: 8px;
    border: none;
    background: #0f766e;
    color: #fff;
    cursor: pointer;
  }
  .result-tip {
    text-align: center;
    font-size: 12px;
    color: #555;
    margin: 0 0 12px;
  }

  /* ---------- Student result printout ---------- */
  .result-print-sheet { padding: 6mm; }

  .result-print-header {
    display: flex;
    align-items: center;
    gap: 4mm;
    border-bottom: 2pt solid #000;
    padding-bottom: 4mm;
    margin-bottom: 5mm;
  }

  .result-print-logo { width: 16mm; height: 16mm; object-fit: contain; flex-shrink: 0; }

  .result-print-title { margin: 0; font-size: 16pt; font-weight: 700; text-transform: uppercase; }
  .result-print-subtitle { margin: 1mm 0 0; font-size: 10pt; font-weight: 600; }

  .result-print-info { width: 100%; margin-bottom: 5mm; font-size: 10pt; border-collapse: collapse; }
  .result-print-info td { padding: 1.5mm 0; width: 50%; }

  .result-print-table { width: 100%; border-collapse: collapse; font-size: 10pt; margin-bottom: 5mm; }
  .result-print-table th,
  .result-print-table td { border: 0.75pt solid #000; padding: 2mm 3mm; text-align: left; }
  .result-print-table th { background: #f0f0f0; text-transform: uppercase; font-weight: 700; }

  .result-print-summary { display: flex; gap: 10mm; font-size: 12pt; margin-bottom: 5mm; }
  .result-print-remarks { font-size: 10pt; margin-bottom: 10mm; }

  .result-print-signatures { margin-top: 20mm; display: flex; justify-content: space-between; font-size: 10pt; }
  .result-print-signatures span { border-top: 1pt solid #000; padding-top: 1.5mm; min-width: 45mm; text-align: center; }

  /* ---------- Combined "all semesters" transcript ---------- */
  .result-print-semester-block { margin-bottom: 6mm; break-inside: avoid; page-break-inside: avoid; }
  .result-print-semester-title {
    margin: 0 0 2mm; font-size: 12pt; font-weight: 700;
    border-bottom: 0.75pt solid #666; padding-bottom: 1mm;
  }
  .result-print-overall {
    display: flex; gap: 10mm; font-size: 13pt;
    border-top: 1.5pt solid #000; padding-top: 4mm; margin-top: 4mm; margin-bottom: 10mm;
  }

  @media print {
    .no-print { display: none !important; }
    .result-print-semester-block { page-break-inside: avoid; }
  }
  @page { size: A4 portrait; margin: 12mm; }
`;

function wrapHtml({ title, tip, markup }) {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<base href="${window.location.origin}/" />
<title>${title}</title>
<style>${RESULT_CSS}</style>
</head>
<body>
  <div class="result-toolbar no-print">
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <p class="result-tip no-print">${tip}</p>
  ${markup}
</body>
</html>`;
}

/** Builds a complete, standalone HTML document (as a string) for one semester's result. */
export function buildResultPrintHtml(record, student) {
  const markup = ReactDOMServer.renderToStaticMarkup(
    <ResultDocument record={record} student={student} />
  );
  return wrapHtml({
    title: `Semester ${record?.semester ?? ""} Result`,
    tip: "Tip: tap the button above, or use your browser/device's own Print option, to save or print this result.",
    markup,
  });
}

/** Builds a complete, standalone HTML document (as a string) for the full transcript. */
export function buildAllResultsPrintHtml(records, student) {
  const markup = ReactDOMServer.renderToStaticMarkup(
    <AllResultsDocument records={records} student={student} />
  );
  return wrapHtml({
    title: "Complete Academic Transcript",
    tip: "Tip: tap the button above, or use your browser/device's own Print option, to save or print this transcript.",
    markup,
  });
}
