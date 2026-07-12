const Course = require("../models/Course");
const Announcement = require("../models/Announcement");
const ForumThread = require("../models/ForumThread");
const Book = require("../models/Book");
const Subject = require("../models/Subject");
const { askGemini } = require("../services/geminiService");

// @desc   AI-powered search across courses, subjects, announcements, forum
//         threads, and the library catalog, with an AI-written summary of
//         the most relevant results.
// @route  GET /api/ai/search?q=...
exports.aiSearch = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q) return res.status(400).json({ message: "A search query (q) is required" });

    const regex = new RegExp(q.split(/\s+/).filter(Boolean).join("|"), "i");

    const [courses, subjects, announcements, forumThreads, books] = await Promise.all([
      Course.find({
        $or: [{ title: regex }, { description: regex }, { code: regex }, { "chapters.title": regex }],
      })
        .select("title code description department")
        .limit(5),
      Subject.find({ $or: [{ title: regex }, { code: regex }] })
        .select("title code semester")
        .populate("department", "name")
        .limit(5),
      Announcement.find({ $or: [{ title: regex }, { content: regex }] })
        .select("title content createdAt")
        .sort({ createdAt: -1 })
        .limit(5),
      ForumThread.find({ $or: [{ title: regex }, { body: regex }] })
        .select("title body replyCount")
        .limit(5),
      Book.find({ $or: [{ title: regex }, { author: regex }, { category: regex }] })
        .select("title author category availableCopies")
        .limit(5),
    ]);

    const results = { courses, subjects, announcements, forumThreads, books };
    const totalMatches =
      courses.length + subjects.length + announcements.length + forumThreads.length + books.length;

    let aiSummary = null;
    if (totalMatches > 0) {
      const digest = [
        courses.length && `Courses: ${courses.map((c) => `${c.title} (${c.code})`).join(", ")}`,
        subjects.length && `Subjects: ${subjects.map((s) => `${s.title} (${s.code})`).join(", ")}`,
        announcements.length && `Announcements: ${announcements.map((a) => a.title).join(", ")}`,
        forumThreads.length && `Forum threads: ${forumThreads.map((t) => t.title).join(", ")}`,
        books.length && `Library books: ${books.map((b) => `${b.title} by ${b.author}`).join(", ")}`,
      ]
        .filter(Boolean)
        .join("\n");

      const prompt = `A student/teacher searched an LMS for: "${q}"\nHere is what was found (titles only):\n${digest}\n\nWrite a brief (2-3 sentence) helpful summary pointing them to the most relevant item(s) and why. Do not invent details not listed above.`;

      try {
        aiSummary = await askGemini(prompt, { temperature: 0.4 });
      } catch (aiErr) {
        aiSummary = null; // search still works even if the AI summary call fails
      }
    }

    res.json({ query: q, totalMatches, results, aiSummary });
  } catch (err) {
    res.status(500).json({ message: "Error performing search", error: err.message });
  }
};
