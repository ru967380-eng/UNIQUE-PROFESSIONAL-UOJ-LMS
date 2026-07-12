const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const User = require("../models/User");
const { notifyUser } = require("../services/notificationService");
const { emitToUsers } = require("../services/socket");

// @desc   Get (or create) a 1:1 conversation with another user
// @route  POST /api/messages/conversations   { userId }
exports.getOrCreateConversation = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: "userId is required" });
    if (userId === req.user._id.toString()) {
      return res.status(400).json({ message: "You can't start a conversation with yourself" });
    }

    const otherUser = await User.findById(userId).select("name role");
    if (!otherUser) return res.status(404).json({ message: "User not found" });

    let conversation = await Conversation.findOne({
      isGroup: false,
      participants: { $all: [req.user._id, userId], $size: 2 },
    });

    if (!conversation) {
      conversation = await Conversation.create({ participants: [req.user._id, userId], isGroup: false });
    }

    res.status(201).json({ conversation });
  } catch (err) {
    res.status(500).json({ message: "Error starting conversation", error: err.message });
  }
};

// @desc   List all conversations the logged-in user is part of
// @route  GET /api/messages/conversations
exports.getMyConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .populate("participants", "name role email avatar")
      .sort({ lastMessageAt: -1 });

    res.json({ conversations });
  } catch (err) {
    res.status(500).json({ message: "Error fetching conversations", error: err.message });
  }
};

// @desc   Get messages in a conversation (must be a participant)
// @route  GET /api/messages/conversations/:id
exports.getMessages = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ message: "Conversation not found" });
    if (!conversation.participants.some((p) => p.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: "You are not part of this conversation" });
    }

    const messages = await Message.find({ conversation: req.params.id })
      .populate("sender", "name role avatar")
      .sort({ createdAt: 1 });

    // Mark messages as read by this user
    await Message.updateMany(
      { conversation: req.params.id, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );

    res.json({ messages, conversation });
  } catch (err) {
    res.status(500).json({ message: "Error fetching messages", error: err.message });
  }
};

// @desc   Send a message in a conversation
// @route  POST /api/messages/conversations/:id/send   { content, attachments }
exports.sendMessage = async (req, res) => {
  try {
    const { content, attachments } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: "Message content is required" });
    }

    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ message: "Conversation not found" });
    if (!conversation.participants.some((p) => p.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: "You are not part of this conversation" });
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      content,
      attachments: attachments || [],
      readBy: [req.user._id],
    });
    await message.populate("sender", "name role avatar");

    conversation.lastMessage = content.slice(0, 140);
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const otherParticipants = conversation.participants
      .map((p) => p.toString())
      .filter((id) => id !== req.user._id.toString());

    // Real-time push of the message itself, plus a notification record
    emitToUsers(otherParticipants, "new-message", { conversationId: conversation._id, message });
    await Promise.all(
      otherParticipants.map((id) =>
        notifyUser(id, {
          type: "message",
          title: `New message from ${req.user.name}`,
          message: content.slice(0, 140),
          link: `/messages/${conversation._id}`,
          relatedId: conversation._id,
        })
      )
    );

    res.status(201).json({ message });
  } catch (err) {
    res.status(500).json({ message: "Error sending message", error: err.message });
  }
};
