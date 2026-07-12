const Department = require("../models/Department");
const Semester = require("../models/Semester");
const Subject = require("../models/Subject");

/* ------------------------------- Departments ------------------------------ */

exports.createDepartment = async (req, res) => {
  try {
    const { name, code, description, hod } = req.body;
    if (!name || !code) {
      return res.status(400).json({ message: "Name and code are required" });
    }
    const dept = await Department.create({ name, code, description, hod: hod || null });
    res.status(201).json({ message: "Department created", department: dept });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "A department with this name or code already exists" });
    }
    res.status(500).json({ message: "Error creating department", error: err.message });
  }
};

exports.getAllDepartments = async (req, res) => {
  try {
    const departments = await Department.find().populate("hod", "name email").sort({ name: 1 });
    res.json({ departments });
  } catch (err) {
    res.status(500).json({ message: "Error fetching departments", error: err.message });
  }
};

exports.updateDepartment = async (req, res) => {
  try {
    const dept = await Department.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!dept) return res.status(404).json({ message: "Department not found" });
    res.json({ message: "Department updated", department: dept });
  } catch (err) {
    res.status(500).json({ message: "Error updating department", error: err.message });
  }
};

exports.deleteDepartment = async (req, res) => {
  try {
    const dept = await Department.findByIdAndDelete(req.params.id);
    if (!dept) return res.status(404).json({ message: "Department not found" });
    res.json({ message: "Department deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting department", error: err.message });
  }
};

/* -------------------------------- Semesters -------------------------------- */

exports.createSemester = async (req, res) => {
  try {
    const { number, name, department, session, startDate, endDate, status } = req.body;
    if (!number || !department) {
      return res.status(400).json({ message: "Semester number and department are required" });
    }
    const semester = await Semester.create({ number, name, department, session, startDate, endDate, status });
    res.status(201).json({ message: "Semester created", semester });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "This semester already exists for that department/session" });
    }
    res.status(500).json({ message: "Error creating semester", error: err.message });
  }
};

exports.getAllSemesters = async (req, res) => {
  try {
    const filter = {};
    if (req.query.department) filter.department = req.query.department;
    const semesters = await Semester.find(filter).populate("department", "name code").sort({ number: 1 });
    res.json({ semesters });
  } catch (err) {
    res.status(500).json({ message: "Error fetching semesters", error: err.message });
  }
};

exports.updateSemester = async (req, res) => {
  try {
    const semester = await Semester.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!semester) return res.status(404).json({ message: "Semester not found" });
    res.json({ message: "Semester updated", semester });
  } catch (err) {
    res.status(500).json({ message: "Error updating semester", error: err.message });
  }
};

exports.deleteSemester = async (req, res) => {
  try {
    const semester = await Semester.findByIdAndDelete(req.params.id);
    if (!semester) return res.status(404).json({ message: "Semester not found" });
    res.json({ message: "Semester deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting semester", error: err.message });
  }
};

/* -------------------------------- Subjects --------------------------------- */

exports.createSubject = async (req, res) => {
  try {
    const { title, code, department, semester, creditHours, isLab, prerequisites, syllabus, course } = req.body;
    if (!title || !code || !department || !semester) {
      return res.status(400).json({ message: "Title, code, department and semester are required" });
    }
    const subject = await Subject.create({
      title,
      code,
      department,
      semester,
      creditHours,
      isLab,
      prerequisites,
      syllabus,
      course: course || null,
    });
    res.status(201).json({ message: "Subject created", subject });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "A subject with this code already exists" });
    }
    res.status(500).json({ message: "Error creating subject", error: err.message });
  }
};

exports.getAllSubjects = async (req, res) => {
  try {
    const filter = {};
    if (req.query.department) filter.department = req.query.department;
    if (req.query.semester) filter.semester = req.query.semester;

    const subjects = await Subject.find(filter)
      .populate("department", "name code")
      .populate("prerequisites", "title code")
      .populate("course", "title code")
      .sort({ semester: 1, title: 1 });
    res.json({ subjects });
  } catch (err) {
    res.status(500).json({ message: "Error fetching subjects", error: err.message });
  }
};

exports.updateSubject = async (req, res) => {
  try {
    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!subject) return res.status(404).json({ message: "Subject not found" });
    res.json({ message: "Subject updated", subject });
  } catch (err) {
    res.status(500).json({ message: "Error updating subject", error: err.message });
  }
};

exports.deleteSubject = async (req, res) => {
  try {
    const subject = await Subject.findByIdAndDelete(req.params.id);
    if (!subject) return res.status(404).json({ message: "Subject not found" });
    res.json({ message: "Subject deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting subject", error: err.message });
  }
};
