const LiveClass = require("../models/LiveClass");

// @desc   Teacher schedules a live class for a course
// @route  POST /api/teacher/live-classes
exports.scheduleClass = async (req, res) => {
  try {
    const { title, course, scheduledFor } = req.body;
    const liveClass = await LiveClass.create({
      title,
      course,
      teacher: req.user._id,
      scheduledFor,
    });
    res.status(201).json({ message: "Live class scheduled", liveClass });
  } catch (err) {
    res.status(500).json({ message: "Error scheduling class", error: err.message });
  }
};

// @desc   Teacher's live classes (scheduled, live, or ended)
// @route  GET /api/teacher/live-classes
exports.getTeacherClasses = async (req, res) => {
  try {
    const classes = await LiveClass.find({ teacher: req.user._id })
      .populate("course", "title code")
      .sort({ scheduledFor: -1 });
    res.json({ classes });
  } catch (err) {
    res.status(500).json({ message: "Error fetching classes", error: err.message });
  }
};

// @desc   Teacher starts the class (marks it live so students can join)
// @route  PUT /api/teacher/live-classes/:id/start
exports.startClass = async (req, res) => {
  try {
    const liveClass = await LiveClass.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!liveClass) return res.status(404).json({ message: "Class not found" });

    liveClass.status = "live";
    liveClass.startedAt = new Date();
    await liveClass.save();

    res.json({ message: "Class is now live", liveClass });
  } catch (err) {
    res.status(500).json({ message: "Error starting class", error: err.message });
  }
};

// @desc   Teacher ends the class
// @route  PUT /api/teacher/live-classes/:id/end
exports.endClass = async (req, res) => {
  try {
    const liveClass = await LiveClass.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!liveClass) return res.status(404).json({ message: "Class not found" });

    liveClass.status = "ended";
    liveClass.endedAt = new Date();
    await liveClass.save();

    res.json({ message: "Class ended", liveClass });
  } catch (err) {
    res.status(500).json({ message: "Error ending class", error: err.message });
  }
};

// @desc   Student sees live/scheduled classes for their enrolled courses
// @route  GET /api/student/live-classes
exports.getAvailableClasses = async (req, res) => {
  try {
    const classes = await LiveClass.find({
      course: { $in: req.user.enrolledCourses },
      status: { $in: ["scheduled", "live"] },
    })
      .populate("course", "title code")
      .populate("teacher", "name")
      .sort({ scheduledFor: 1 });
    res.json({ classes });
  } catch (err) {
    res.status(500).json({ message: "Error fetching classes", error: err.message });
  }
};

// @desc   Get a single live class by id (used by the room page to verify access)
// @route  GET /api/live-classes/:id
exports.getClassById = async (req, res) => {
  try {
    const liveClass = await LiveClass.findById(req.params.id).populate("course", "title students teacher");
    if (!liveClass) return res.status(404).json({ message: "Class not found" });

    const isTeacher = liveClass.teacher.toString() === req.user._id.toString();
    const isEnrolledStudent = liveClass.course.students?.some(
      (s) => s.toString() === req.user._id.toString()
    );
    if (!isTeacher && !isEnrolledStudent) {
      return res.status(403).json({ message: "You don't have access to this class" });
    }

    res.json({ liveClass, isTeacher });
  } catch (err) {
    res.status(500).json({ message: "Error fetching class", error: err.message });
  }
};
