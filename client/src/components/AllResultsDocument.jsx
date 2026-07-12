import { LOGO_SRC } from "./Brand";

const AllResultsDocument = ({ records, student }) => {
  if (!records || records.length === 0) return null;

  // Records are expected sorted oldest-first for a natural transcript order;
  // sort defensively in case the caller passes them in a different order.
  const sorted = [...records].sort((a, b) => (a.semester || 0) - (b.semester || 0));
  const latest = sorted[sorted.length - 1];

  const totalCreditHours = sorted.reduce(
    (sum, r) => sum + (r.courses || []).reduce((s, c) => s + (Number(c.creditHours) || 0), 0),
    0
  );

  return (
    <div className="result-print-sheet">
      <div className="result-print-header">
        <img src={LOGO_SRC} alt="University of Jhang" className="result-print-logo" />
        <div>
          <p className="result-print-title">University of Jhang</p>
          <p className="result-print-subtitle">Complete Academic Transcript — All Semesters</p>
        </div>
      </div>

      <table className="result-print-info">
        <tbody>
          <tr>
            <td>
              <strong>Student Name:</strong> {student?.name || "—"}
            </td>
            <td>
              <strong>Roll Number:</strong> {student?.rollNumber || "—"}
            </td>
          </tr>
          <tr>
            <td>
              <strong>Department:</strong> {latest.department || "—"}
            </td>
            <td>
              <strong>Program:</strong> {latest.program || "—"}
            </td>
          </tr>
        </tbody>
      </table>

      {sorted.map((record, idx) => (
        <div key={record._id || idx} className="result-print-semester-block">
          <h3 className="result-print-semester-title">
            Semester {record.semester} {record.session ? `— ${record.session}` : ""}
          </h3>

          <table className="result-print-table">
            <thead>
              <tr>
                <th>Course</th>
                <th>Code</th>
                <th>Credit Hrs</th>
                <th>Marks</th>
                <th>Grade</th>
              </tr>
            </thead>
            <tbody>
              {(record.courses || []).map((c, i) => (
                <tr key={i}>
                  <td>{c.courseName}</td>
                  <td>{c.courseCode}</td>
                  <td>{c.creditHours}</td>
                  <td>
                    {c.marksObtained} / {c.totalMarks}
                  </td>
                  <td>{c.grade}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="result-print-summary">
            <div>
              <strong>Semester GPA:</strong> {record.gpa || "—"}
            </div>
            <div>
              <strong>CGPA (through this semester):</strong> {record.cgpa || "—"}
            </div>
          </div>
        </div>
      ))}

      <div className="result-print-overall">
        <div>
          <strong>Total Credit Hours Completed:</strong> {totalCreditHours}
        </div>
        <div>
          <strong>Final CGPA:</strong> {latest.cgpa || "—"}
        </div>
      </div>

      <div className="result-print-signatures">
        <span>Controller of Examinations</span>
        <span>Registrar</span>
      </div>
    </div>
  );
};

export default AllResultsDocument;
