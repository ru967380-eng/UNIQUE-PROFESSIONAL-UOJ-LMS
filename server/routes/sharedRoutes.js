const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const { getBooks } = require("../controllers/libraryController");
const { getClassById } = require("../controllers/liveClassController");
const { getAllDepartments, getAllSemesters, getAllSubjects } = require("../controllers/academicController");
const { searchUsers } = require("../controllers/userController");

router.use(protect);

// Anyone logged in can browse/search the library catalog
router.get("/library/books", getBooks);

// Access-checked inside the controller (must be the teacher or an enrolled student)
router.get("/live-classes/:id", getClassById);

// Read-only academic reference data (used for dropdowns, filters, etc.)
router.get("/departments", getAllDepartments);
router.get("/semesters", getAllSemesters);
router.get("/subjects", getAllSubjects);

// Searchable user picker (name/email/roll/employee ID), any authenticated role
router.get("/users/search", searchUsers);

module.exports = router;
