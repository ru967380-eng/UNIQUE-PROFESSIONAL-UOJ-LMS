const Notification = require("../models/Notification");
const { emitToUser, emitToUsers } = require("./socket");

/**
 * Creates a notification for one user, persists it, and pushes it live
 * over Socket.io if the user is connected. Safe to call anywhere; never
 * throws (a failed notification should never break the calling request).
 */
async function notifyUser(userId, { type = "system", title, message = "", link = "", relatedId = null }) {
  try {
    const notification = await Notification.create({ user: userId, type, title, message, link, relatedId });
    emitToUser(userId, "notification", notification);
    return notification;
  } catch (err) {
    console.error("Failed to create notification:", err.message);
    return null;
  }
}

/**
 * Creates the same notification for a list of users (e.g. all students in a
 * department, or all participants in a course).
 */
async function notifyUsers(userIds = [], data) {
  const created = await Promise.all(userIds.map((id) => notifyUser(id, data)));
  return created.filter(Boolean);
}

module.exports = { notifyUser, notifyUsers };
