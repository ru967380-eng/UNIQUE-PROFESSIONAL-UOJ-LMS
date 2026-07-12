import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import usePrintResult from "../hooks/usePrintResult";

const StudentResults = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const { printOne: printOneResult, printAll: printAllResults } = usePrintResult();

  useEffect(() => {
    api
      .get("/student/results")
      .then((res) => setRecords(res.data.records))
      .catch((err) => setErrorMsg(err.response?.data?.message || "Failed to load results"))
      .finally(() => setLoading(false));
  }, []);

  // Opens a standalone print tab - reliable on mobile (see usePrintResult.js).
  const printOne = (record) => printOneResult(record, user);
  const printAll = () => printAllResults(records, user);

  return (
    <DashboardLayout title="My Results">
      {errorMsg && <p className="mb-2 text-sm text-red-500">{errorMsg}</p>}

      {loading ? (
        <p className="text-sm text-gray-500">Loading results...</p>
      ) : records.length === 0 ? (
        <p className="text-sm text-gray-500">
          No results published for you yet. Once the Exam Branch uploads your semester result, it will appear here.
        </p>
      ) : (
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-campus-ink dark:text-slate-100">Semester Results</h2>
            <button onClick={printAll} className="campus-button text-sm">
              Print All Results (All Subjects)
            </button>
          </div>

          {records.map((r) => (
            <div key={r._id} className="campus-card rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-3">
                <div>
                  <p className="text-lg font-bold text-campus-ink">Semester {r.semester}</p>
                  <p className="text-sm text-gray-500">
                    {r.department || "—"} {r.program ? `• ${r.program}` : ""} {r.session ? `• ${r.session}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-400">GPA</p>
                  <p className="text-2xl font-black text-primary">{r.gpa || "—"}</p>
                  <p className="text-xs text-gray-400">CGPA: {r.cgpa || "—"}</p>
                </div>
              </div>

              {r.courses?.length > 0 && (
                <table className="mt-3 w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase text-gray-400">
                      <th className="py-1">Course</th>
                      <th className="py-1">Code</th>
                      <th className="py-1">Credit Hrs</th>
                      <th className="py-1">Marks</th>
                      <th className="py-1">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.courses.map((c, i) => (
                      <tr key={i} className="border-t">
                        <td className="py-1.5">{c.courseName}</td>
                        <td className="py-1.5">{c.courseCode}</td>
                        <td className="py-1.5">{c.creditHours}</td>
                        <td className="py-1.5">
                          {c.marksObtained} / {c.totalMarks}
                        </td>
                        <td className="py-1.5 font-semibold">{c.grade}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {r.remarks && <p className="mt-3 text-sm text-gray-500">Remarks: {r.remarks}</p>}

              <button
                onClick={() => printOne(r)}
                className="campus-button-secondary mt-4 text-sm print:hidden"
              >
                Print / Download
              </button>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentResults;
