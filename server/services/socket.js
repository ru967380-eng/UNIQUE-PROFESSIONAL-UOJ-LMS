/**
 * Thin wrapper around the shared Socket.io instance so controllers can emit
 * real-time events (new notification, new message, new forum reply) without
 * needing a direct reference to `io` from app.js.
 *
 * Each connected client should emit "register-user" with their userId right
 * after connecting (see app.js), which joins them to a personal room
 * `user:<id>`. Server code can then push events straight to that user.
 */
let ioInstance = null;

function init(io) {
  ioInstance = io;
}

function getIO() {
  return ioInstance;
}

// Emits an event to a single user's personal room (no-op if sockets aren't set up)
function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId}`).emit(event, payload);
}

// Emits an event to several users at once
function emitToUsers(userIds = [], event, payload) {
  userIds.forEach((id) => emitToUser(id, event, payload));
}

module.exports = { init, getIO, emitToUser, emitToUsers };
