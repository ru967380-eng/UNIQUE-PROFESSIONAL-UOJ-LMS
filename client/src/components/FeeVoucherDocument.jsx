import { LOGO_SRC } from "./Brand";

// Order matches the official Spring/Fall voucher PDFs: Department/DAS copy
// first, then Student, Treasurer Office, and Bank, left to right.
const COPY_LABELS = ["Department/ DAS Copy", "Student Copy", "Treasurer Office Copy", "Bank Copy"];

const pad2 = (n) => String(n).padStart(2, "0");

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
};

const VoucherCopy = ({ copyLabel, record, student }) => {
  const tuitionFee = Number(record.tuitionFee) || 0;
  const examinationFee = Number(record.examinationFee) || 0;
  const otherDues = Number(record.otherDues) || 0;
  const degreeVerificationFee = Number(record.degreeVerificationFee) || 0;
  const breakdownSum = tuitionFee + examinationFee + otherDues + degreeVerificationFee;
  const discount = Number(record.scholarshipDiscount) || 0;

  // Older records created before the fee breakdown existed only have a lump
  // totalAmount - show that under "Other Dues" instead of silently dropping it.
  const rows = breakdownSum > 0
    ? [
        ["Tuition Fee", tuitionFee],
        ["Examination Fee", examinationFee],
        ["Other Dues", otherDues],
        ["Degree Verification Fee", degreeVerificationFee],
      ]
    : [
        ["Tuition Fee", 0],
        ["Examination Fee", 0],
        ["Other Dues", Math.max(0, Number(record.totalAmount) || 0)],
        ["Degree Verification Fee", 0],
      ];
  const grossTotal = breakdownSum > 0 ? breakdownSum : Number(record.totalAmount) || 0;
  const netTotal = grossTotal - discount;

  const term = record.semesterTerm === "Fall" ? "Fall" : "Spring";
  const year = record.academicYear || new Date(record.createdAt || Date.now()).getFullYear();

  return (
    <div className="voucher-copy">
      <div className="voucher-head">
        <div>
          <p className="voucher-title">
            University
            <br />
            of Jhang
          </p>
          <p className="voucher-subtitle">Fee Voucher</p>
          <p className="voucher-term">
            for {term} Semester,{year}
          </p>
        </div>
        <img src={LOGO_SRC} alt="University of Jhang" className="voucher-logo" />
      </div>

      <p className="voucher-bank">
        BOP Nawaz Chowk Gojra Road, Jhang Branch
        <br />
        for Credited to A/C No: 6510198074500019
      </p>

      <div className="voucher-dates">
        <span>
          Issued Date <u>{formatDate(record.createdAt) || "\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"}</u>
        </span>
        <span>
          Due Date: <u>{formatDate(record.dueDate) || "\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"}</u>
        </span>
      </div>

      <p className="voucher-section-title">Personals Details</p>
      <div className="voucher-fields">
        <p>
          Name: <span>{student?.name || ""}</span>
        </p>
        <p>
          Father Name: <span>{record.fatherName || ""}</span>
        </p>
        <p>
          Roll No: <span>{student?.rollNumber || ""}</span>
        </p>
        <p>
          Program: <span>{record.program || ""}</span>
        </p>
        <p>
          Department: <span>{student?.department || ""}</span>
        </p>
        <div className="voucher-fields-row">
          <p>
            Semester: <span>{record.semester ?? ""}</span>
          </p>
          <p>
            Session: <span>{record.session || ""}</span>
          </p>
        </div>
      </div>

      <table className="voucher-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <td>{label}</td>
              <td>{value.toLocaleString()}</td>
            </tr>
          ))}
          {discount > 0 && (
            <tr>
              <td>Less: Scholarship / Discount</td>
              <td>-{discount.toLocaleString()}</td>
            </tr>
          )}
          <tr className="voucher-total-row">
            <td>Total/ Net Amount</td>
            <td>{netTotal.toLocaleString()}</td>
          </tr>
        </tbody>
      </table>

      <div className="voucher-signatures">
        <span>Issued by</span>
        <span>Received by</span>
      </div>

      <p className="voucher-copy-label">{copyLabel}</p>
      <p className="voucher-disclaimer">
        <strong>Disclaimer:</strong> In case of any variation of fee amount of current fee voucher as compared to
        previous semester fee, please contact Incharge fee section for rectification, otherwise, at the time of
        clearance, the student will have to deposit the balance amount along with fine for issuance of DMC/Degree.
      </p>
    </div>
  );
};

/**
 * Renders all four voucher copies (Department/DAS, Student, Treasurer
 * Office, Bank) side by side on one landscape sheet, matching the official
 * Spring/Fall fee voucher PDF layout exactly. `record` is a FeeRecord and
 * `student` is { name, rollNumber, department } for whoever the voucher is for.
 */
const FeeVoucherDocument = ({ record, student }) => {
  if (!record) return null;
  return (
    <div className="voucher-print">
      {COPY_LABELS.map((label) => (
        <VoucherCopy key={label} copyLabel={label} record={record} student={student} />
      ))}
    </div>
  );
};

export default FeeVoucherDocument;
