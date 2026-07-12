import { LOGO_SRC } from "./Brand";

const ResultDocument = ({ record, student }) => {
  if (!record) return null;

  return (
    <div className="result-print-sheet">
      <div className="result-print-header">
        <img src={LOGO_SRC} alt="University of Jhang" className="result-print-logo" />
        <div>
          <p className="result-print-title">University of Jhang</p>
          <p className="result-print-subtitle">Official Semester Result</p>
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
              <strong>Department:</strong> {record.department || "—"}
            </td>
            <td>
              <strong>Program:</strong> {record.program || "—"}
            </td>
          </tr>
          <tr>
            <td>
              <strong>Semester:</strong> {record.semester}
            </td>
            <td>
              <strong>Session:</strong> {record.session || "—"}
            </td>
          </tr>
        </tbody>
      </table>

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
          <strong>GPA:</strong> {record.gpa || "—"}
        </div>
        <div>
          <strong>CGPA:</strong> {record.cgpa || "—"}
        </div>
      </div>

      {record.remarks && (
        <p className="result-print-remarks">
          <strong>Remarks:</strong> {record.remarks}
        </p>
      )}

      <div className="result-print-signatures">
        <span>Controller of Examinations</span>
        <span>Registrar</span>
      </div>
    </div>
  );
};

export default ResultDocument;
