require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const http = require("http");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const securityHeaders = require("./middleware/security");
const { generalLimiter } = require("./middleware/rateLimiter");

const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const adminRoutes = require("./routes/adminRoutes");
const aiRoutes = require("./routes/aiRoutes");
const sharedRoutes = require("./routes/sharedRoutes");
const communicationRoutes = require("./routes/communicationRoutes");
const extraRoutes = require("./routes/extraRoutes");
const socketService = require("./services/socket");

connectDB();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || "*", credentials: true },
});
socketService.init(io);

app.use(cors({ origin: process.env.CLIENT_URL || "*", credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(morgan("dev"));
app.use(securityHeaders);
app.use("/api", generalLimiter);
app.use("/uploads", express.static("uploads"));

app.use("/api/auth", authRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/teacher", teacherRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api", communicationRoutes); // /api/announcements, /api/notifications, /api/messages/*, /api/forum/*
app.use("/api", extraRoutes); // /api/certificates, /api/events, /api/internships, /api/placements, /api/projects, /api/alumni, /api/feedback, /api/complaints
app.use("/api", sharedRoutes); // /api/library/books, /api/live-classes/:id

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "University of Jhang LMS API is running" });
});

// Any other /api/* request that didn't match a route above is a real 404 —
// return JSON instead of falling through to the HTML page below.
app.use("/api", (req, res) => {
  res.status(404).json({ message: "API route not found" });
});

/**
 * Serve the built React client (client/dist, created by `npm run build`).
 * This lets the whole app run as ONE Render web service: the same server
 * that exposes /api/* also serves the UI, so visiting the root URL shows
 * the LMS instead of "Cannot GET /", and refreshing on a client-side route
 * like /student/dashboard works instead of 404ing.
 */
const clientDistPath = path.join(__dirname, "..", "client", "dist");
app.use(express.static(clientDistPath));

app.get(/.*/, (req, res) => {
  res.sendFile(path.join(clientDistPath, "index.html"), (err) => {
    if (err) {
      res
        .status(500)
        .send("UI build not found. Run 'npm run build' in the client folder (this happens automatically on Render).");
    }
  });
});

/**
 * Live Class signaling via Socket.io.
 * This is a peer-to-peer (mesh) WebRTC setup - free, no media server required.
 * Works well for small classes (a handful of participants). For large lecture
 * halls you'd eventually want an SFU media server, but that's outside this phase.
 *
 * Events:
 *  - "join-room"        { roomId, name }        -> joins a room, notifies others
 *  - "signal"           { roomId, to, data }    -> relays WebRTC offer/answer/ICE candidates
 *  - "leave-room"       { roomId }              -> leaves a room, notifies others
 *  - "chat-message"     { roomId, message, name } -> in-room text chat
 */
io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  // Client calls this right after connecting so we can push notifications
  // and messages straight to them via their personal room `user:<id>`.
  socket.on("register-user", (userId) => {
    if (!userId) return;
    socket.join(`user:${userId}`);
    socket.data.userId = userId;
  });

  socket.on("join-room", ({ roomId, name }) => {
    socket.join(roomId);
    socket.data.name = name;
    socket.data.roomId = roomId;
    // Tell existing participants a new peer joined, so they can initiate a WebRTC offer
    socket.to(roomId).emit("peer-joined", { socketId: socket.id, name });
  });

  socket.on("signal", ({ roomId, to, data }) => {
    io.to(to).emit("signal", { from: socket.id, data });
  });

  socket.on("chat-message", ({ roomId, message, name }) => {
    io.to(roomId).emit("chat-message", { message, name, socketId: socket.id, at: new Date() });
  });

  socket.on("leave-room", ({ roomId }) => {
    socket.leave(roomId);
    socket.to(roomId).emit("peer-left", { socketId: socket.id });
  });

  socket.on("disconnect", () => {
    if (socket.data.roomId) {
      socket.to(socket.data.roomId).emit("peer-left", { socketId: socket.id });
    }
    console.log("Socket disconnected:", socket.id);
  });
});

// Central error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
