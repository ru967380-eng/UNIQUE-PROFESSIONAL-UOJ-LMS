const User = require("../models/User");
const Course = require("../models/Course");
const Assignment = require("../models/Assignment");
const Quiz = require("../models/Quiz");

// @desc   Admin dashboard summary stats
// @route  GET /api/admin/dashboard
exports.getDashboardStats = async (req, res) => {
  try {
    const [totalStudents, totalTeachers, libraryIncharges, feeManagers, totalCourses, totalAssignments, totalQuizzes, enrolledStudents] = await Promise.all([
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "teacher" }),
      User.countDocuments({ role: "library_incharge" }),
      User.countDocuments({ role: "fee_manager" }),
      Course.countDocuments(),
      Assignment.countDocuments(),
      Quiz.countDocuments(),
      User.countDocuments({ role: "student", enrolledCourses: { $exists: true, $not: { $size: 0 } } }),
    ]);

    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5).select("name email role createdAt");

    res.json({
      stats: { totalStudents, totalTeachers, libraryIncharges, feeManagers, totalCourses, totalAssignments, totalQuizzes, enrolledStudents },
      recentUsers,
    });
  } catch (err) {
    res.status(500).json({ message: "Error loading admin dashboard", error: err.message });
  }
};

// ---------------- USER MANAGEMENT ----------------

// @desc   Get all users, optionally filtered by role
// @route  GET /api/admin/users?role=student
exports.getAllUsers = async (req, res) => {
  try {
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: "i" } },
        { email: { $regex: req.query.search, $options: "i" } },
      ];
    }
    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: "Error fetching users", error: err.message });
  }
};

// @desc   Admin creates a user of any supported role
// @route  POST /api/admin/users
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role, rollNumber, department, semester, employeeId, staffCode } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: "Name, email, password and role are required" });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: "A user with this email already exists" });

    const user = await User.create({
      name,
      email,
      password,
      role,
      rollNumber,
      department,
      semester,
      employeeId,
      staffCode,
      isVerified: true, // admin-created accounts are pre-verified
    });

    res.status(201).json({ message: "User created", user });
  } catch (err) {
    res.status(500).json({ message: "Error creating user", error: err.message });
  }
};

// @desc   Update a user's profile fields or role
// @route  PUT /api/admin/users/:id
exports.updateUser = async (req, res) => {
  try {
    const { name, department, semester, role, rollNumber, employeeId, staffCode } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (name !== undefined) user.name = name;
    if (department !== undefined) user.department = department;
    if (semester !== undefined) user.semester = semester;
    if (role !== undefined) user.role = role;
    if (rollNumber !== undefined) user.rollNumber = rollNumber;
    if (employeeId !== undefined) user.employeeId = employeeId;
    if (staffCode !== undefined) user.staffCode = staffCode;

    await user.save();
    res.json({ message: "User updated", user });
  } catch (err) {
    res.status(500).json({ message: "Error updating user", error: err.message });
  }
};

// @desc   Activate or deactivate a user (soft delete / suspension)
// @route  PUT /api/admin/users/:id/status
exports.setUserStatus = async (req, res) => {
  try {
    const { isActive } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { isActive }, { new: true });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ message: `User ${isActive ? "activated" : "deactivated"}`, user });
  } catch (err) {
    res.status(500).json({ message: "Error updating user status", error: err.message });
  }
};

// @desc   Permanently delete a user
// @route  DELETE /api/admin/users/:id
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Clean up references so deleted users don't linger in course rosters
    await Course.updateMany({}, { $pull: { students: user._id } });

    res.json({ message: "User deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting user", error: err.message });
  }
};

// ---------------- COURSE MANAGEMENT ----------------

// @desc   Get all courses with teacher + student counts
// @route  GET /api/admin/courses
exports.getAllCourses = async (req, res) => {
  try {
    const courses = await Course.find()
      .populate("teacher", "name email employeeId")
      .populate("students", "name email rollNumber")
      .sort({ createdAt: -1 });
    res.json({ courses });
  } catch (err) {
    res.status(500).json({ message: "Error fetching courses", error: err.message });
  }
};

// @desc   Create a course as admin, optionally assigning a teacher immediately
// @route  POST /api/admin/courses
exports.createCourse = async (req, res) => {
  try {
    const { title, code, description, department, creditHours, semester, teacher } = req.body;

    const course = await Course.create({
      title,
      code,
      description,
      department,
      creditHours,
      semester,
      teacher: teacher || undefined,
    });

    res.status(201).json({ message: "Course created", course });
  } catch (err) {
    res.status(500).json({ message: "Error creating course", error: err.message });
  }
};

// @desc   Assign or reassign a teacher to a course
// @route  PUT /api/admin/courses/:id/assign-teacher
exports.assignTeacher = async (req, res) => {
  try {
    const { teacherId } = req.body;
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: "Course not found" });

    const teacher = await User.findOne({ _id: teacherId, role: "teacher" });
    if (!teacher) return res.status(404).json({ message: "Teacher not found" });

    course.teacher = teacher._id;
    await course.save();

    await User.findByIdAndUpdate(teacher._id, { $addToSet: { assignedCourses: course._id } });

    res.json({ message: "Teacher assigned", course });
  } catch (err) {
    res.status(500).json({ message: "Error assigning teacher", error: err.message });
  }
};

// @desc   Enroll a student into a course
// @route  POST /api/admin/courses/:id/enroll
exports.enrollStudent = async (req, res) => {
  try {
    const { studentId } = req.body;
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: "Course not found" });

    const student = await User.findOne({ _id: studentId, role: "student" });
    if (!student) return res.status(404).json({ message: "Student not found" });

    const updatedCourse = await Course.findByIdAndUpdate(
      course._id,
      { $addToSet: { students: student._id } },
      { new: true }
    )
      .populate("teacher", "name email employeeId")
      .populate("students", "name email rollNumber department semester");
    await User.findByIdAndUpdate(student._id, { $addToSet: { enrolledCourses: course._id }, isVerified: true });

    res.json({ message: `${student.name} enrolled in ${course.title}`, course: updatedCourse });
  } catch (err) {
    res.status(500).json({ message: "Error enrolling student", error: err.message });
  }
};

// @desc   Remove a student from a course
// @route  POST /api/admin/courses/:id/unenroll
exports.unenrollStudent = async (req, res) => {
  try {
    const { studentId } = req.body;
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: "Course not found" });

    const updatedCourse = await Course.findByIdAndUpdate(
      course._id,
      { $pull: { students: studentId } },
      { new: true }
    )
      .populate("teacher", "name email employeeId")
      .populate("students", "name email rollNumber department semester");
    await User.findByIdAndUpdate(studentId, { $pull: { enrolledCourses: course._id } });

    res.json({ message: "Student unenrolled successfully", course: updatedCourse });
  } catch (err) {
    res.status(500).json({ message: "Error unenrolling student", error: err.message });
  }
};

// @desc   Delete a course entirely
// @route  DELETE /api/admin/courses/:id
exports.deleteCourse = async (req, res) => {
  try {
    const course = await Course.findByIdAndDelete(req.params.id);
    if (!course) return res.status(404).json({ message: "Course not found" });

    await User.updateMany({}, { $pull: { enrolledCourses: course._id, assignedCourses: course._id } });

    res.json({ message: "Course deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting course", error: err.message });
  }
};
