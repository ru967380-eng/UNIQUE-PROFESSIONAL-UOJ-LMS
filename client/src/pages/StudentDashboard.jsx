import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const StudentDashboard = () => {
  const [data, setData] = useState({ courses: [], assignments: [], attendanceSummary: [] });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get("/student/dashboard");
        setData(res.data);
      } catch (err) {
        setErrorMsg(err.response?.data?.message || "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const getAttendanceFor = (courseId) =>
    data.attendanceSummary.find((a) => a.courseId === courseId)?.percentage;

  return (
    <DashboardLayout title="Student Dashboard">
      {loading && <p className="text-gray-500">Loading your dashboard...</p>}
      {errorMsg && <p className="text-red-500">{errorMsg}</p>}

      {!loading && !errorMsg && (
        <div className="grid gap-6">
          <section>
            <h2 className="text-lg font-semibold mb-3">My Courses</h2>
            {data.courses.length === 0 ? (
              <p className="text-gray-500 text-sm">
                You aren't enrolled in any courses yet. Ask your admin to enroll you.
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.courses.map((course) => (
                  <div key={course._id} className="bg-white rounded-xl shadow-sm p-4 border">
                    <h3 className="font-semibold">{course.title}</h3>
                    <p className="text-sm text-gray-500">{course.code}</p>
                    <p className="text-sm mt-2">
                      Attendance:{" "}
                      <span className="font-medium">
                        {getAttendanceFor(course._id) != null
                          ? `${getAttendanceFor(course._id)}%`
                          : "No records yet"}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-3">Upcoming Assignments</h2>
            {data.assignments.length === 0 ? (
              <p className="text-gray-500 text-sm">No assignments right now.</p>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border divide-y">
                {data.assignments.map((a) => (
                  <div key={a._id} className="p-4 flex justify-between items-center">
                    <div>
                      <p className="font-medium">{a.title}</p>
                      <p className="text-sm text-gray-500">{a.course?.title}</p>
                    </div>
                    <span className="text-sm text-gray-500">
                      Due {new Date(a.deadline).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentDashboard;
