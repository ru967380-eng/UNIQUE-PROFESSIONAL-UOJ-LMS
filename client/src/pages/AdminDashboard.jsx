import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const TABS = ["Overview", "Users", "Courses"];

const AdminDashboard = () => {
  const [tab, setTab] = useState("Overview");
  const [stats, setStats] = useState(null);
  const [recentUsers, setRecentUsers] = useState([]);
  const [users, setUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]); // unfiltered, used for the assign/enroll dropdowns
  const [courses, setCourses] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
    rollNumber: "",
    department: "",
    semester: "",
    employeeId: "",
    staffCode: "",
  });
  const [courseForm, setCourseForm] = useState({ title: "", code: "", department: "", creditHours: 3, semester: "" });
  const [roleFilter, setRoleFilter] = useState("");

  const loadOverview = async () => {
    const res = await api.get("/admin/dashboard");
    setStats(res.data.stats);
    setRecentUsers(res.data.recentUsers);
  };

  const loadUsers = async (role = "") => {
    const res = await api.get(`/admin/users${role ? `?role=${role}` : ""}`);
    setUsers(res.data.users);
  };

  const loadCourses = async () => {
    const res = await api.get("/admin/courses");
    setCourses(res.data.courses);
  };

  const loadAllUsers = async () => {
    const res = await api.get("/admin/users");
    setAllUsers(res.data.users);
  };

  useEffect(() => {
    Promise.all([loadOverview(), loadAllUsers(), loadCourses()]).catch((e) =>
      setErrorMsg(e.response?.data?.message || "Failed to load")
    );
  }, []);

  useEffect(() => {
    if (tab === "Users") loadUsers(roleFilter).catch((e) => setErrorMsg(e.response?.data?.message));
    if (tab === "Courses") {
      loadCourses().catch((e) => setErrorMsg(e.response?.data?.message));
      loadAllUsers().catch((e) => setErrorMsg(e.response?.data?.message));
    }
  }, [tab, roleFilter]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      setErrorMsg("");
      await api.post("/admin/users", userForm);
      setUserForm({
        name: "",
        email: "",
        password: "",
        role: "student",
        rollNumber: "",
        department: "",
        semester: "",
        employeeId: "",
        staffCode: "",
      });
      setSuccessMsg("User account created successfully.");
      await Promise.all([loadUsers(roleFilter), loadAllUsers(), loadOverview()]);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to create user");
    }
  };

  const toggleUserStatus = async (user) => {
    await api.put(`/admin/users/${user._id}/status`, { isActive: !user.isActive });
    await loadUsers(roleFilter);
  };

  const removeUser = async (user) => {
    if (!window.confirm(`Permanently delete ${user.name}?`)) return;
    await api.delete(`/admin/users/${user._id}`);
    await loadUsers(roleFilter);
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      setErrorMsg("");
      await api.post("/admin/courses", courseForm);
      setCourseForm({ title: "", code: "", department: "", creditHours: 3, semester: "" });
      setSuccessMsg("Course created successfully.");
      await Promise.all([loadCourses(), loadOverview()]);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to create course");
    }
  };

  const handleAssignTeacher = async (courseId, teacherId) => {
    if (!teacherId) return;
    setErrorMsg("");
    await api.put(`/admin/courses/${courseId}/assign-teacher`, { teacherId });
    setSuccessMsg("Teacher assigned successfully.");
    await loadCourses();
  };

  const handleEnroll = async (courseId, studentId) => {
    if (!studentId) return;
    try {
      setErrorMsg("");
      const res = await api.post(`/admin/courses/${courseId}/enroll`, { studentId });
      setSuccessMsg(res.data.message || "Student enrolled successfully.");
      await Promise.all([loadCourses(), loadOverview(), loadAllUsers()]);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Student enrollment failed");
    }
  };

  const handleUnenroll = async (courseId, studentId) => {
    try {
      setErrorMsg("");
      await api.post(`/admin/courses/${courseId}/unenroll`, { studentId });
      setSuccessMsg("Student removed from the course.");
      await Promise.all([loadCourses(), loadOverview(), loadAllUsers()]);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Unable to remove student");
    }
  };

  const teachers = allUsers.filter((u) => u.role === "teacher");
  const students = allUsers.filter((u) => u.role === "student");

  return (
    <DashboardLayout title="Admin Dashboard">
      {errorMsg && <p className="text-red-500 mb-4">{errorMsg}</p>}
      {successMsg && <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">{successMsg}</p>}

      <div className="flex gap-2 mb-6 border-b">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 ${
              tab === t ? "border-primary text-primary" : "border-transparent text-gray-500"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && stats && (
        <div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
            {[
              ["Students", stats.totalStudents],
              ["Teachers", stats.totalTeachers],
              ["Library Staff", stats.libraryIncharges],
              ["Fee Managers", stats.feeManagers],
              ["Courses", stats.totalCourses],
              ["Enrolled", stats.enrolledStudents],
              ["Assignments", stats.totalAssignments],
              ["Quizzes", stats.totalQuizzes],
            ].map(([label, val]) => (
              <div key={label} className="bg-white border rounded-xl p-4 text-center shadow-sm">
                <p className="text-2xl font-bold text-primary">{val}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </div>
            ))}
          </div>
          <h2 className="text-lg font-semibold mb-3">Recently Registered</h2>
          <div className="bg-white rounded-xl border divide-y">
            {recentUsers.map((u) => (
              <div key={u._id} className="p-3 flex justify-between text-sm">
                <span>
                  {u.name} <span className="text-gray-400">({u.role})</span>
                </span>
                <span className="text-gray-500">{u.email}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "Users" && (
        <div className="grid gap-6">
          <form onSubmit={handleCreateUser} className="bg-white border rounded-xl p-4 grid sm:grid-cols-2 gap-3">
            <h2 className="sm:col-span-2 font-semibold">Create New User</h2>
            <input
              required
              placeholder="Full Name"
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              className="border rounded-lg px-3 py-2"
            />
            <input
              required
              type="email"
              placeholder="Email"
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
              className="border rounded-lg px-3 py-2"
            />
            <input
              required
              type="password"
              placeholder="Password"
              value={userForm.password}
              onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
              className="border rounded-lg px-3 py-2"
            />
            <select
              value={userForm.role}
              onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
              className="border rounded-lg px-3 py-2"
            >
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
              <option value="library_incharge">Library Incharge</option>
              <option value="fee_manager">Fee Manager</option>
              <option value="admin">Admin</option>
              <option value="parent">Parent</option>
            </select>
            {userForm.role === "student" && (
              <>
                <input
                  placeholder="Roll Number"
                  value={userForm.rollNumber}
                  onChange={(e) => setUserForm({ ...userForm, rollNumber: e.target.value })}
                  className="border rounded-lg px-3 py-2"
                />
                <input
                  placeholder="Department"
                  value={userForm.department}
                  onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                  className="border rounded-lg px-3 py-2"
                />
                <input
                  type="number"
                  min="1"
                  max="8"
                  placeholder="Semester"
                  value={userForm.semester}
                  onChange={(e) => setUserForm({ ...userForm, semester: e.target.value })}
                  className="border rounded-lg px-3 py-2"
                />
              </>
            )}
            {userForm.role === "teacher" && (
              <>
                <input
                  placeholder="Employee ID"
                  value={userForm.employeeId}
                  onChange={(e) => setUserForm({ ...userForm, employeeId: e.target.value })}
                  className="border rounded-lg px-3 py-2"
                />
                <input
                  placeholder="Department"
                  value={userForm.department}
                  onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                  className="border rounded-lg px-3 py-2"
                />
              </>
            )}
            {(userForm.role === "library_incharge" || userForm.role === "fee_manager") && (
              <input
                placeholder="Staff Code"
                value={userForm.staffCode}
                onChange={(e) => setUserForm({ ...userForm, staffCode: e.target.value })}
                className="border rounded-lg px-3 py-2 sm:col-span-2"
              />
            )}
            <button type="submit" className="sm:col-span-2 bg-primary text-white rounded-lg py-2 font-medium">
              Create User
            </button>
          </form>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold">All Users</h2>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="border rounded-lg px-2 py-1 text-sm"
              >
                <option value="">All Roles</option>
                <option value="student">Students</option>
                <option value="teacher">Teachers</option>
                <option value="library_incharge">Library Incharges</option>
                <option value="fee_manager">Fee Managers</option>
                <option value="admin">Admins</option>
                <option value="parent">Parents</option>
              </select>
            </div>
            <div className="bg-white rounded-xl border divide-y">
              {users.map((u) => (
                <div key={u._id} className="p-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">
                      {u.name} <span className="text-gray-400 font-normal">({u.role})</span>
                    </p>
                    <p className="text-gray-500">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${u.isActive ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"}`}>
                      {u.isActive ? "Active" : "Inactive"}
                    </span>
                    <button onClick={() => toggleUserStatus(u)} className="text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded-lg">
                      {u.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button onClick={() => removeUser(u)} className="text-xs bg-red-50 text-red-600 hover:bg-red-100 px-2 py-1 rounded-lg">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "Courses" && (
        <div className="grid gap-6">
          <div className="grid gap-3 rounded-xl border bg-white p-4 text-sm text-slate-600 md:grid-cols-4">
            {[
              "1. Create student and teacher accounts in Users.",
              "2. Create the course below.",
              "3. Assign a teacher to the course.",
              "4. Select an available student to enroll.",
            ].map((step) => (
              <div key={step} className="rounded-lg bg-slate-50 p-3 font-semibold text-campus-ink">
                {step}
              </div>
            ))}
          </div>
          <form onSubmit={handleCreateCourse} className="bg-white border rounded-xl p-4 grid sm:grid-cols-2 gap-3">
            <h2 className="sm:col-span-2 font-semibold">Create New Course</h2>
            <input
              required
              placeholder="Course Title"
              value={courseForm.title}
              onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
              className="border rounded-lg px-3 py-2"
            />
            <input
              required
              placeholder="Course Code"
              value={courseForm.code}
              onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
              className="border rounded-lg px-3 py-2"
            />
            <input
              placeholder="Department"
              value={courseForm.department}
              onChange={(e) => setCourseForm({ ...courseForm, department: e.target.value })}
              className="border rounded-lg px-3 py-2"
            />
            <input
              type="number"
              min="1"
              placeholder="Credit Hours"
              value={courseForm.creditHours}
              onChange={(e) => setCourseForm({ ...courseForm, creditHours: e.target.value })}
              className="border rounded-lg px-3 py-2"
            />
            <input
              type="number"
              min="1"
              max="8"
              placeholder="Semester"
              value={courseForm.semester}
              onChange={(e) => setCourseForm({ ...courseForm, semester: e.target.value })}
              className="border rounded-lg px-3 py-2"
            />
            <button type="submit" className="sm:col-span-2 bg-primary text-white rounded-lg py-2 font-medium">
              Create Course
            </button>
          </form>

          <div className="grid gap-4">
            {courses.length === 0 && (
              <div className="rounded-xl border bg-white p-5 text-sm text-slate-500">
                No course exists yet. Create a course first, then the teacher and student enrollment options will appear.
              </div>
            )}
            {courses.map((c) => (
              <div key={c._id} className="bg-white border rounded-xl p-4">
                {(() => {
                  const enrolledIds = new Set((c.students || []).map((s) => s._id));
                  const availableStudents = students.filter((s) => !enrolledIds.has(s._id));
                  return (
                    <>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold">{c.title}</h3>
                    <p className="text-sm text-gray-500">{c.code} • {c.department}</p>
                  </div>
                  <span className="text-xs text-gray-500">{c.students?.length || 0} students</span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <label className="text-xs text-gray-500">Assigned Teacher: {c.teacher?.name || "None"}</label>
                    <select
                      defaultValue=""
                      onChange={(e) => handleAssignTeacher(c._id, e.target.value)}
                      className="w-full border rounded-lg px-2 py-1 mt-1"
                    >
                      <option value="">{teachers.length ? "Assign a teacher..." : "Create a teacher first"}</option>
                      {teachers.map((t) => (
                        <option key={t._id} value={t._id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Enroll a student</label>
                    <select
                      key={`${c._id}-${c.students?.length || 0}`}
                      defaultValue=""
                      onChange={(e) => handleEnroll(c._id, e.target.value)}
                      className="w-full border rounded-lg px-2 py-1 mt-1"
                    >
                      <option value="">
                        {students.length === 0
                          ? "Create a student first"
                          : availableStudents.length
                            ? "Select student..."
                            : "All students enrolled"}
                      </option>
                      {availableStudents.map((s) => (
                        <option key={s._id} value={s._id}>{s.name} ({s.rollNumber || "no roll #"})</option>
                      ))}
                    </select>
                  </div>
                </div>

                {c.students?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {c.students.map((s) => (
                      <span key={s._id} className="text-xs bg-gray-100 px-2 py-1 rounded-full flex items-center gap-1">
                        {s.name}
                        <button onClick={() => handleUnenroll(c._id, s._id)} className="text-red-500 font-bold">×</button>
                      </span>
                    ))}
                  </div>
                )}
                    </>
                  );
                })()}
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminDashboard;
