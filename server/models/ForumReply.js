const mongoose = require("mongoose");

const forumReplySchema = new mongoose.Schema(
  {
    thread: { type: mongoose.Schema.Types.ObjectId, ref: "ForumThread", required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true },
    isAnswer: { type: Boolean, default: false }, // marked as accepted answer by thread author/teacher
  },
  { timestamps: true }
);

forumReplySchema.index({ thread: 1, createdAt: 1 });

module.exports = mongoose.model("ForumReply", forumReplySchema);
