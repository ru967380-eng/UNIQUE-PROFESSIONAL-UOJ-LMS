const express = require("express");
const router = express.Router();
const { protect, requireRole } = require("../middleware/auth");
const {
  createAnnouncement,
  getMyAnnouncements,
  deleteAnnouncement,
} = require("../controllers/announcementController");
const {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} = require("../controllers/notificationController");
const {
  getOrCreateConversation,
  getMyConversations,
  getMessages,
  sendMessage,
} = require("../controllers/messageController");
const {
  createThread,
  getThreads,
  getThreadById,
  createReply,
  moderateThread,
  deleteThread,
  deleteReply,
} = require("../controllers/forumController");

router.use(protect);

// Announcements
router.get("/announcements", getMyAnnouncements);
router.post("/announcements", requireRole("teacher", "admin", "superadmin"), createAnnouncement);
router.delete("/announcements/:id", deleteAnnouncement);

// Notifications
router.get("/notifications", getMyNotifications);
router.put("/notifications/read-all", markAllAsRead);
router.put("/notifications/:id/read", markAsRead);
router.delete("/notifications/:id", deleteNotification);

// Internal messaging
router.get("/messages/conversations", getMyConversations);
router.post("/messages/conversations", getOrCreateConversation);
router.get("/messages/conversations/:id", getMessages);
router.post("/messages/conversations/:id/send", sendMessage);

// Discussion forums
router.get("/forum/threads", getThreads);
router.post("/forum/threads", createThread);
router.get("/forum/threads/:id", getThreadById);
router.post("/forum/threads/:id/replies", createReply);
router.put("/forum/threads/:id/moderate", requireRole("teacher", "admin", "superadmin"), moderateThread);
router.delete("/forum/threads/:id", deleteThread);
router.delete("/forum/replies/:id", deleteReply);

module.exports = router;
