import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const StudentLiveClasses = () => {
  const [classes, setClasses] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    api
      .get("/student/live-classes")
      .then((res) => setClasses(res.data.classes))
      .catch((err) => setErrorMsg(err.response?.data?.message || "Failed to load classes"));
  }, []);

  return (
    <DashboardLayout title="Live Classes">
      {errorMsg && <p className="text-red-500 text-sm mb-2">{errorMsg}</p>}
      {classes.length === 0 ? (
        <p className="text-gray-500 text-sm">No live classes scheduled right now.</p>
      ) : (
        <div className="grid gap-3">
          {classes.map((c) => (
            <div key={c._id} className="bg-white border rounded-xl p-4 flex justify-between items-center">
              <div>
                <p className="font-medium">{c.title}</p>
                <p className="text-sm text-gray-500">
                  {c.course?.title} • {c.teacher?.name} • {new Date(c.scheduledFor).toLocaleString()}
                </p>
                <p className={`text-xs font-medium ${c.status === "live" ? "text-green-600" : "text-gray-500"}`}>
                  {c.status.toUpperCase()}
                </p>
              </div>
              {c.status === "live" ? (
                <Link to={`/live-class/${c._id}`} className="text-sm bg-primary text-white px-3 py-1.5 rounded-lg">
                  Join Now
                </Link>
              ) : (
                <span className="text-xs text-gray-400">Not started yet</span>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentLiveClasses;
