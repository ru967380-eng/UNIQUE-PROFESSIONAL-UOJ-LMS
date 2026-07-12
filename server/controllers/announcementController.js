const Announcement = require("../models/Announcement");
const Course = require("../models/Course");
const User = require("../models/User");
const { notifyUsers } = require("../services/notificationService");

// @desc   Teacher/Admin: create an announcement, optionally targeted by
//         role, department, and/or course. Notifies every matching user.
// @route  POST /api/announcements
exports.createAnnouncement = async (req, res) => {
  try {
    const { title, content, audienceRoles, department, course, priority, attachments, pinned } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: "Title and content are required" });
    }

    const announcement = await Announcement.create({
      title,
      content,
      author: req.user._id,
      audienceRoles: audienceRoles || [],
      department: department || "",
      course: course || null,
      priority: priority || "normal",
      attachments: attachments || [],
      pinned: !!pinned,
    });

    // Work out who should be notified
    const filter = {};
    if (audienceRoles && audienceRoles.length) filter.role = { $in: audienceRoles };
    if (department) filter.department = department;

    let recipientIds = [];
    if (course) {
      const courseDoc = await Course.findById(course).select("students teacher");
      if (courseDoc) {
        recipientIds = [...courseDoc.students.map((s) => s.toString()), courseDoc.teacher?.toString()].filter(
          Boolean
        );
      }
    } else {
      const users = await User.find(filter).select("_id");
      recipientIds = users.map((u) => u._id.toString());
    }

    // Don't notify the author about their own announcement
    recipientIds = recipientIds.filter((id) => id !== req.user._id.toString());

    await notifyUsers(recipientIds, {
      type: "announcement",
      title: `New announcement: ${title}`,
      message: content.slice(0, 140),
      link: `/announcements/${announcement._id}`,
      relatedId: announcement._id,
    });

    res.status(201).json({ message: "Announcement posted", announcement });
  } catch (err) {
    res.status(500).json({ message: "Error creating announcement", error: err.message });
  }
};

// @desc   Get announcements relevant to the logged-in user
// @route  GET /api/announcements
exports.getMyAnnouncements = async (req, res) => {
  try {
    const user = req.user;
    const filter = {
      $or: [
        { audienceRoles: { $size: 0 } },
        { audienceRoles: user.role },
      ],
    };

    // Further narrow: if the announcement specifies a department, it must match the user's
    // (announcements with no department set are visible to everyone regardless of department)
    const query = {
      ...filter,
      $and: [{ $or: [{ department: "" }, { department: user.department || "" }] }],
    };

    let announcements = await Announcement.find(query)
      .populate("author", "name role")
      .populate("course", "title code")
      .sort({ pinned: -1, createdAt: -1 })
      .limit(100);

    // If the user is a student/teacher, also include announcements scoped to
    // courses they're enrolled in / teaching, in case department didn't match
    if (user.role === "student" || user.role === "teacher") {
      const courseFilter = user.role === "student" ? { students: user._id } : { teacher: user._id };
      const myCourseIds = (await Course.find(courseFilter).select("_id")).map((c) => c._id);
      if (myCourseIds.length) {
        const courseAnnouncements = await Announcement.find({ course: { $in: myCourseIds } })
          .populate("author", "name role")
          .populate("course", "title code")
          .sort({ pinned: -1, createdAt: -1 });

        const seen = new Set(announcements.map((a) => a._id.toString()));
        courseAnnouncements.forEach((a) => {
          if (!seen.has(a._id.toString())) announcements.push(a);
        });
      }
    }

    res.json({ announcements });
  } catch (err) {
    res.status(500).json({ message: "Error fetching announcements", error: err.message });
  }
};

// @desc   Delete an announcement (author or admin only)
// @route  DELETE /api/announcements/:id
exports.deleteAnnouncement = async (req, res) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) return res.status(404).json({ message: "Announcement not found" });

    const isOwner = announcement.author.toString() === req.user._id.toString();
    const isAdmin = ["admin", "superadmin"].includes(req.user.role);
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "You can only delete your own announcements" });
    }

    await announcement.deleteOne();
    res.json({ message: "Announcement deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting announcement", error: err.message });
  }
};
