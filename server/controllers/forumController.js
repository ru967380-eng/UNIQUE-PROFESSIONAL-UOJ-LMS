const ForumThread = require("../models/ForumThread");
const ForumReply = require("../models/ForumReply");
const { notifyUser } = require("../services/notificationService");

// @desc   Create a discussion thread (general, or scoped to a course)
// @route  POST /api/forum/threads
exports.createThread = async (req, res) => {
  try {
    const { title, body, course, tags } = req.body;
    if (!title || !body) {
      return res.status(400).json({ message: "Title and body are required" });
    }

    const thread = await ForumThread.create({
      title,
      body,
      author: req.user._id,
      course: course || null,
      tags: tags || [],
    });
    await thread.populate("author", "name role");

    res.status(201).json({ message: "Thread created", thread });
  } catch (err) {
    res.status(500).json({ message: "Error creating thread", error: err.message });
  }
};

// @desc   List threads, optionally filtered by course, sorted pinned-first then most recent activity
// @route  GET /api/forum/threads?course=
exports.getThreads = async (req, res) => {
  try {
    const filter = {};
    if (req.query.course) filter.course = req.query.course;

    const threads = await ForumThread.find(filter)
      .populate("author", "name role")
      .populate("course", "title code")
      .sort({ isPinned: -1, lastActivityAt: -1 })
      .limit(100);

    res.json({ threads });
  } catch (err) {
    res.status(500).json({ message: "Error fetching threads", error: err.message });
  }
};

// @desc   Get a single thread with its replies; increments view count
// @route  GET /api/forum/threads/:id
exports.getThreadById = async (req, res) => {
  try {
    const thread = await ForumThread.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    )
      .populate("author", "name role")
      .populate("course", "title code");

    if (!thread) return res.status(404).json({ message: "Thread not found" });

    const replies = await ForumReply.find({ thread: thread._id })
      .populate("author", "name role")
      .sort({ createdAt: 1 });

    res.json({ thread, replies });
  } catch (err) {
    res.status(500).json({ message: "Error fetching thread", error: err.message });
  }
};

// @desc   Reply to a thread
// @route  POST /api/forum/threads/:id/replies
exports.createReply = async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: "Reply content is required" });
    }

    const thread = await ForumThread.findById(req.params.id);
    if (!thread) return res.status(404).json({ message: "Thread not found" });
    if (thread.isLocked) return res.status(403).json({ message: "This thread is locked" });

    const reply = await ForumReply.create({ thread: thread._id, author: req.user._id, content });
    await reply.populate("author", "name role");

    thread.replyCount += 1;
    thread.lastActivityAt = new Date();
    await thread.save();

    if (thread.author.toString() !== req.user._id.toString()) {
      await notifyUser(thread.author, {
        type: "forum_reply",
        title: `New reply on "${thread.title}"`,
        message: content.slice(0, 140),
        link: `/forum/threads/${thread._id}`,
        relatedId: thread._id,
      });
    }

    res.status(201).json({ message: "Reply posted", reply });
  } catch (err) {
    res.status(500).json({ message: "Error posting reply", error: err.message });
  }
};

// @desc   Pin/lock a thread (teacher/admin moderation)
// @route  PUT /api/forum/threads/:id/moderate   { isPinned, isLocked }
exports.moderateThread = async (req, res) => {
  try {
    const { isPinned, isLocked } = req.body;
    const updates = {};
    if (isPinned !== undefined) updates.isPinned = isPinned;
    if (isLocked !== undefined) updates.isLocked = isLocked;

    const thread = await ForumThread.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!thread) return res.status(404).json({ message: "Thread not found" });
    res.json({ message: "Thread updated", thread });
  } catch (err) {
    res.status(500).json({ message: "Error updating thread", error: err.message });
  }
};

// @desc   Delete a thread (author, or teacher/admin)
// @route  DELETE /api/forum/threads/:id
exports.deleteThread = async (req, res) => {
  try {
    const thread = await ForumThread.findById(req.params.id);
    if (!thread) return res.status(404).json({ message: "Thread not found" });

    const isOwner = thread.author.toString() === req.user._id.toString();
    const canModerate = ["teacher", "admin", "superadmin"].includes(req.user.role);
    if (!isOwner && !canModerate) {
      return res.status(403).json({ message: "You can only delete your own threads" });
    }

    await ForumReply.deleteMany({ thread: thread._id });
    await thread.deleteOne();
    res.json({ message: "Thread deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting thread", error: err.message });
  }
};

// @desc   Delete a reply (author, or teacher/admin)
// @route  DELETE /api/forum/replies/:id
exports.deleteReply = async (req, res) => {
  try {
    const reply = await ForumReply.findById(req.params.id);
    if (!reply) return res.status(404).json({ message: "Reply not found" });

    const isOwner = reply.author.toString() === req.user._id.toString();
    const canModerate = ["teacher", "admin", "superadmin"].includes(req.user.role);
    if (!isOwner && !canModerate) {
      return res.status(403).json({ message: "You can only delete your own replies" });
    }

    await reply.deleteOne();
    await ForumThread.findByIdAndUpdate(reply.thread, { $inc: { replyCount: -1 } });
    res.json({ message: "Reply deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting reply", error: err.message });
  }
};
