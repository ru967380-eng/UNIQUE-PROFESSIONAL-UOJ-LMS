const express = require("express");
const router = express.Router();
const { protect, requireRole } = require("../middleware/auth");
const auditLogger = require("../middleware/auditLogger");
const {
  getDashboardStats,
  getAllUsers,
  createUser,
  updateUser,
  setUserStatus,
  deleteUser,
  getAllCourses,
  createCourse,
  assignTeacher,
  enrollStudent,
  unenrollStudent,
  deleteCourse,
} = require("../controllers/adminController");
const {
  createDepartment,
  getAllDepartments,
  updateDepartment,
  deleteDepartment,
  createSemester,
  getAllSemesters,
  updateSemester,
  deleteSemester,
  createSubject,
  getAllSubjects,
  updateSubject,
  deleteSubject,
} = require("../controllers/academicController");
const {
  upsertTimetable,
  getAllTimetables,
  deleteSlot,
} = require("../controllers/timetableController");
const { getAuditLogs } = require("../controllers/auditController");
const { exportBackup, restoreBackup } = require("../controllers/backupController");
const {
  addBook,
  updateBook,
  issueBook,
  returnBook,
  getAllRecords,
  getLibraryReport,
} = require("../controllers/libraryController");
const {
  createFeeRecord,
  getAllFeeRecords,
  recordPayment,
  verifyStudentFeeStatus,
  getFinanceReport,
} = require("../controllers/financeController");
const {
  uploadResult,
  getAllResults,
  deleteResult,
} = require("../controllers/resultController");

router.use(protect, requireRole("admin", "superadmin", "library_incharge", "fee_manager", "exam_branch"));
router.use(auditLogger());

router.get("/dashboard", getDashboardStats);

// Users
router.get("/users", getAllUsers);
router.post("/users", createUser);
router.put("/users/:id", updateUser);
router.put("/users/:id/status", setUserStatus);
router.delete("/users/:id", deleteUser);

// Courses
router.get("/courses", getAllCourses);
router.post("/courses", createCourse);
router.put("/courses/:id/assign-teacher", assignTeacher);
router.post("/courses/:id/enroll", enrollStudent);
router.post("/courses/:id/unenroll", unenrollStudent);
router.delete("/courses/:id", deleteCourse);

// Academic core: Departments, Semesters, Subjects
router.get("/departments", getAllDepartments);
router.post("/departments", requireRole("admin", "superadmin"), createDepartment);
router.put("/departments/:id", requireRole("admin", "superadmin"), updateDepartment);
router.delete("/departments/:id", requireRole("admin", "superadmin"), deleteDepartment);

router.get("/semesters", getAllSemesters);
router.post("/semesters", requireRole("admin", "superadmin"), createSemester);
router.put("/semesters/:id", requireRole("admin", "superadmin"), updateSemester);
router.delete("/semesters/:id", requireRole("admin", "superadmin"), deleteSemester);

router.get("/subjects", getAllSubjects);
router.post("/subjects", requireRole("admin", "superadmin"), createSubject);
router.put("/subjects/:id", requireRole("admin", "superadmin"), updateSubject);
router.delete("/subjects/:id", requireRole("admin", "superadmin"), deleteSubject);

// Timetables
router.get("/timetables", getAllTimetables);
router.post("/timetables", requireRole("admin", "superadmin"), upsertTimetable);
router.delete("/timetables/:timetableId/slots/:slotId", requireRole("admin", "superadmin"), deleteSlot);

// Security: audit logs
router.get("/audit-logs", requireRole("admin", "superadmin"), getAuditLogs);

// Backup & restore (superadmin only - restore can overwrite live data)
router.get("/backup", requireRole("superadmin"), exportBackup);
router.post("/backup/restore", requireRole("superadmin"), restoreBackup);

// Library
router.post("/library/books", requireRole("admin", "superadmin", "library_incharge"), addBook);
router.put("/library/books/:id", requireRole("admin", "superadmin", "library_incharge"), updateBook);
router.post("/library/issue", requireRole("admin", "superadmin", "library_incharge"), issueBook);
router.post("/library/return", requireRole("admin", "superadmin", "library_incharge"), returnBook);
router.get("/library/records", requireRole("admin", "superadmin", "library_incharge"), getAllRecords);
router.get("/library/report", requireRole("admin", "superadmin", "library_incharge"), getLibraryReport);

// Finance
router.post("/finance/fees", requireRole("admin", "superadmin", "fee_manager"), createFeeRecord);
router.get("/finance/fees", requireRole("admin", "superadmin", "fee_manager", "library_incharge"), getAllFeeRecords);
router.get("/finance/report", requireRole("admin", "superadmin", "fee_manager"), getFinanceReport);
router.get("/finance/students/:studentId/status", requireRole("admin", "superadmin", "fee_manager", "library_incharge"), verifyStudentFeeStatus);
router.post("/finance/fees/:id/pay", requireRole("admin", "superadmin", "fee_manager"), recordPayment);

// Exam Branch - Results
router.post("/results", requireRole("admin", "superadmin", "exam_branch"), uploadResult);
router.get("/results", requireRole("admin", "superadmin", "exam_branch"), getAllResults);
router.delete("/results/:id", requireRole("admin", "superadmin", "exam_branch"), deleteResult);

module.exports = router;
