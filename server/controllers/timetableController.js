const Timetable = require("../models/Timetable");
const User = require("../models/User");

// @desc   Admin: create or replace a timetable for a department+semester
// @route  POST /api/admin/timetables
exports.upsertTimetable = async (req, res) => {
  try {
    const { department, semester, session, slots } = req.body;
    if (!department || !semester) {
      return res.status(400).json({ message: "Department and semester are required" });
    }

    const timetable = await Timetable.findOneAndUpdate(
      { department, semester, session: session || "" },
      { department, semester, session: session || "", slots: slots || [], createdBy: req.user._id },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
      .populate("slots.subject", "title code")
      .populate("slots.teacher", "name")
      .populate("department", "name code");

    res.status(201).json({ message: "Timetable saved", timetable });
  } catch (err) {
    res.status(500).json({ message: "Error saving timetable", error: err.message });
  }
};

// @desc   Admin: list/filter timetables
// @route  GET /api/admin/timetables?department=&semester=
exports.getAllTimetables = async (req, res) => {
  try {
    const filter = {};
    if (req.query.department) filter.department = req.query.department;
    if (req.query.semester) filter.semester = req.query.semester;

    const timetables = await Timetable.find(filter)
      .populate("slots.subject", "title code")
      .populate("slots.teacher", "name")
      .populate("department", "name code");

    res.json({ timetables });
  } catch (err) {
    res.status(500).json({ message: "Error fetching timetables", error: err.message });
  }
};

// @desc   Admin: delete one slot from a timetable
// @route  DELETE /api/admin/timetables/:timetableId/slots/:slotId
exports.deleteSlot = async (req, res) => {
  try {
    const { timetableId, slotId } = req.params;
    const timetable = await Timetable.findByIdAndUpdate(
      timetableId,
      { $pull: { slots: { _id: slotId } } },
      { new: true }
    );
    if (!timetable) return res.status(404).json({ message: "Timetable not found" });
    res.json({ message: "Slot removed", timetable });
  } catch (err) {
    res.status(500).json({ message: "Error removing slot", error: err.message });
  }
};

// @desc   Student: view own class timetable, based on their department+semester
// @route  GET /api/student/timetable
exports.getMyTimetable = async (req, res) => {
  try {
    const student = await User.findById(req.user._id);
    const timetable = await Timetable.findOne({
      department: student.department,
      semester: student.semester,
    })
      .populate("slots.subject", "title code")
      .populate("slots.teacher", "name")
      .populate("department", "name code");

    if (!timetable) return res.json({ timetable: null, message: "No timetable published yet" });
    res.json({ timetable });
  } catch (err) {
    res.status(500).json({ message: "Error fetching timetable", error: err.message });
  }
};

// @desc   Teacher: view all slots across timetables where they are assigned
// @route  GET /api/teacher/timetable
exports.getTeacherTimetable = async (req, res) => {
  try {
    const timetables = await Timetable.find({ "slots.teacher": req.user._id })
      .populate("slots.subject", "title code")
      .populate("slots.teacher", "name")
      .populate("department", "name code");

    // Flatten to just this teacher's own slots, with department/semester context
    const mySlots = [];
    timetables.forEach((tt) => {
      tt.slots.forEach((slot) => {
        if (slot.teacher && slot.teacher._id.toString() === req.user._id.toString()) {
          mySlots.push({
            ...slot.toObject(),
            department: tt.department,
            semester: tt.semester,
            session: tt.session,
          });
        }
      });
    });

    res.json({ slots: mySlots });
  } catch (err) {
    res.status(500).json({ message: "Error fetching timetable", error: err.message });
  }
};
