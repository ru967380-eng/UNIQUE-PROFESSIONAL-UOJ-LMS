/**
 * Backup & restore for the whole system. Exports every collection as one
 * JSON bundle (downloadable), and can restore from that same bundle.
 * Restore is intentionally superadmin-only since it can overwrite live data.
 */
const User = require("../models/User");
const Department = require("../models/Department");
const Semester = require("../models/Semester");
const Subject = require("../models/Subject");
const Timetable = require("../models/Timetable");
const Course = require("../models/Course");
const Assignment = require("../models/Assignment");
const Attendance = require("../models/Attendance");
const Quiz = require("../models/Quiz");
const Result = require("../models/Result");
const Book = require("../models/Book");
const BorrowRecord = require("../models/BorrowRecord");
const FeeRecord = require("../models/FeeRecord");
const Announcement = require("../models/Announcement");
const ForumThread = require("../models/ForumThread");
const ForumReply = require("../models/ForumReply");
const Certificate = require("../models/Certificate");
const Event = require("../models/Event");
const Internship = require("../models/Internship");
const PlacementListing = require("../models/PlacementListing");
const Project = require("../models/Project");
const AlumniProfile = require("../models/AlumniProfile");
const Feedback = require("../models/Feedback");
const Complaint = require("../models/Complaint");

// Collections included in backup/restore, keyed by the name used in the JSON bundle.
// Users are included but with password hashes stripped (never restore auth secrets this way).
const COLLECTIONS = {
  users: User,
  departments: Department,
  semesters: Semester,
  subjects: Subject,
  timetables: Timetable,
  courses: Course,
  assignments: Assignment,
  attendance: Attendance,
  quizzes: Quiz,
  results: Result,
  books: Book,
  borrowRecords: BorrowRecord,
  feeRecords: FeeRecord,
  announcements: Announcement,
  forumThreads: ForumThread,
  forumReplies: ForumReply,
  certificates: Certificate,
  events: Event,
  internships: Internship,
  placementListings: PlacementListing,
  projects: Project,
  alumniProfiles: AlumniProfile,
  feedback: Feedback,
  complaints: Complaint,
};

// @desc   Superadmin: export a full JSON backup of all collections
// @route  GET /api/admin/backup
exports.exportBackup = async (req, res) => {
  try {
    const bundle = { exportedAt: new Date().toISOString(), version: 1, data: {} };

    for (const [key, Model] of Object.entries(COLLECTIONS)) {
      const docs = await Model.find().lean();
      // Strip password hashes from the user collection before it ever leaves the server
      bundle.data[key] = key === "users" ? docs.map(({ password, ...rest }) => rest) : docs;
    }

    res.set("Content-Disposition", `attachment; filename="lms-backup-${Date.now()}.json"`);
    res.json(bundle);
  } catch (err) {
    res.status(500).json({ message: "Error generating backup", error: err.message });
  }
};

// @desc   Superadmin: restore from a previously exported backup bundle.
//         Upserts every document by its original _id. Users are skipped
//         entirely (since password hashes aren't included in backups) —
//         restoring accounts must be done via normal registration.
// @route  POST /api/admin/backup/restore
exports.restoreBackup = async (req, res) => {
  try {
    const { data } = req.body;
    if (!data || typeof data !== "object") {
      return res.status(400).json({ message: "A valid backup bundle (with a 'data' object) is required" });
    }

    const summary = {};

    for (const [key, Model] of Object.entries(COLLECTIONS)) {
      if (key === "users") continue; // never restore auth records from a JSON backup
      const docs = data[key];
      if (!Array.isArray(docs) || docs.length === 0) {
        summary[key] = 0;
        continue;
      }

      let count = 0;
      for (const doc of docs) {
        const { _id, ...rest } = doc;
        await Model.findByIdAndUpdate(_id, rest, { upsert: true, setDefaultsOnInsert: true });
        count += 1;
      }
      summary[key] = count;
    }

    res.json({ message: "Restore completed", summary });
  } catch (err) {
    res.status(500).json({ message: "Error restoring backup", error: err.message });
  }
};
