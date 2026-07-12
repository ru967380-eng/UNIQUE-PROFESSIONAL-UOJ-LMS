import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";
import ResendVerification from "./pages/ResendVerification";
import Announcements from "./pages/Announcements";
import StudentDashboard from "./pages/StudentDashboard";
import StudentAssignments from "./pages/StudentAssignments";
import TeacherDashboard from "./pages/TeacherDashboard";
import TeacherAssignments from "./pages/TeacherAssignments";
import AdminDashboard from "./pages/AdminDashboard";
import TeacherAttendance from "./pages/TeacherAttendance";
import TeacherMaterials from "./pages/TeacherMaterials";
import TeacherQuizzes from "./pages/TeacherQuizzes";
import TeacherLiveClasses from "./pages/TeacherLiveClasses";
import StudentQuizzes from "./pages/StudentQuizzes";
import StudentQuizTake from "./pages/StudentQuizTake";
import StudentQuizResult from "./pages/StudentQuizResult";
import StudentLibrary from "./pages/StudentLibrary";
import StudentFees from "./pages/StudentFees";
import StudentLiveClasses from "./pages/StudentLiveClasses";
import AdminLibrary from "./pages/AdminLibrary";
import AdminFinance from "./pages/AdminFinance";
import ExamBranchResults from "./pages/ExamBranchResults";
import StudentResults from "./pages/StudentResults";
import AIAssistant from "./pages/AIAssistant";
import LiveClassRoom from "./pages/LiveClassRoom";
import Certificates from "./pages/Certificates";
import Calendar from "./pages/Calendar";
import Internships from "./pages/Internships";
import Placements from "./pages/Placements";
import Projects from "./pages/Projects";
import Alumni from "./pages/Alumni";
import Feedback from "./pages/Feedback";
import Complaints from "./pages/Complaints";
import ProtectedRoute from "./routes/ProtectedRoute";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/verify-email/:token" element={<VerifyEmail />} />
      <Route path="/resend-verification" element={<ResendVerification />} />

      {/* Student */}
      <Route path="/student/dashboard" element={<ProtectedRoute allowedRoles={["student"]}><StudentDashboard /></ProtectedRoute>} />
      <Route path="/student/assignments" element={<ProtectedRoute allowedRoles={["student"]}><StudentAssignments /></ProtectedRoute>} />
      <Route path="/student/quizzes" element={<ProtectedRoute allowedRoles={["student"]}><StudentQuizzes /></ProtectedRoute>} />
      <Route path="/student/quizzes/:id" element={<ProtectedRoute allowedRoles={["student"]}><StudentQuizTake /></ProtectedRoute>} />
      <Route path="/student/quizzes/:id/result" element={<ProtectedRoute allowedRoles={["student"]}><StudentQuizResult /></ProtectedRoute>} />
      <Route path="/student/library" element={<ProtectedRoute allowedRoles={["student"]}><StudentLibrary /></ProtectedRoute>} />
      <Route path="/student/fees" element={<ProtectedRoute allowedRoles={["student"]}><StudentFees /></ProtectedRoute>} />
      <Route path="/student/live-classes" element={<ProtectedRoute allowedRoles={["student"]}><StudentLiveClasses /></ProtectedRoute>} />
      <Route path="/student/results" element={<ProtectedRoute allowedRoles={["student"]}><StudentResults /></ProtectedRoute>} />

      {/* Teacher */}
      <Route path="/teacher/dashboard" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherDashboard /></ProtectedRoute>} />
      <Route path="/teacher/assignments" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherAssignments /></ProtectedRoute>} />
      <Route path="/teacher/attendance" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherAttendance /></ProtectedRoute>} />
      <Route path="/teacher/materials" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherMaterials /></ProtectedRoute>} />
      <Route path="/teacher/quizzes" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherQuizzes /></ProtectedRoute>} />
      <Route path="/teacher/live-classes" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherLiveClasses /></ProtectedRoute>} />

      {/* Admin */}
      <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={["admin", "superadmin"]}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/library" element={<ProtectedRoute allowedRoles={["admin", "superadmin"]}><AdminLibrary /></ProtectedRoute>} />
      <Route path="/admin/finance" element={<ProtectedRoute allowedRoles={["admin", "superadmin"]}><AdminFinance /></ProtectedRoute>} />
      <Route path="/admin/results" element={<ProtectedRoute allowedRoles={["admin", "superadmin"]}><ExamBranchResults /></ProtectedRoute>} />
      <Route path="/library/dashboard" element={<ProtectedRoute allowedRoles={["library_incharge"]}><AdminLibrary /></ProtectedRoute>} />
      <Route path="/finance/dashboard" element={<ProtectedRoute allowedRoles={["fee_manager"]}><AdminFinance /></ProtectedRoute>} />
      <Route path="/exam/dashboard" element={<ProtectedRoute allowedRoles={["exam_branch"]}><ExamBranchResults /></ProtectedRoute>} />

      {/* Shared */}
      <Route path="/ai-assistant" element={<ProtectedRoute allowedRoles={["student", "teacher"]}><AIAssistant /></ProtectedRoute>} />
      <Route path="/live-class/:id" element={<ProtectedRoute allowedRoles={["student", "teacher"]}><LiveClassRoom /></ProtectedRoute>} />
      <Route path="/certificates" element={<ProtectedRoute allowedRoles={["student", "teacher", "admin", "superadmin"]}><Certificates /></ProtectedRoute>} />
      <Route
        path="/announcements"
        element={
          <ProtectedRoute
            allowedRoles={["student", "teacher", "admin", "superadmin", "library_incharge", "fee_manager", "exam_branch", "parent"]}
          >
            <Announcements />
          </ProtectedRoute>
        }
      />
      <Route path="/calendar" element={<ProtectedRoute allowedRoles={["student", "teacher", "admin", "superadmin"]}><Calendar /></ProtectedRoute>} />
      <Route path="/internships" element={<ProtectedRoute allowedRoles={["student", "teacher", "admin", "superadmin"]}><Internships /></ProtectedRoute>} />
      <Route path="/placements" element={<ProtectedRoute allowedRoles={["student", "admin", "superadmin"]}><Placements /></ProtectedRoute>} />
      <Route path="/projects" element={<ProtectedRoute allowedRoles={["student", "teacher", "admin", "superadmin"]}><Projects /></ProtectedRoute>} />
      <Route path="/alumni" element={<ProtectedRoute allowedRoles={["student", "teacher", "admin", "superadmin"]}><Alumni /></ProtectedRoute>} />
      <Route path="/feedback" element={<ProtectedRoute allowedRoles={["student", "teacher", "admin", "superadmin"]}><Feedback /></ProtectedRoute>} />
      <Route path="/complaints" element={<ProtectedRoute allowedRoles={["student", "teacher", "admin", "superadmin"]}><Complaints /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
