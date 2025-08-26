const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const mongoose = require("mongoose");

// Require the message model
const Message = require('./models/Message');

const app = express();
app.use(cors());

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/chatApp')
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, "uploads")));

const server = http.createServer(app);

// Socket.IO server
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", // React frontend
    methods: ["GET", "POST"],
  },
});

// Multer storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// File upload route
app.post("/upload", upload.single("file"), (req, res) => {
  res.json({
    fileUrl: `http://localhost:5000/uploads/${req.file.filename}`
  });
});

// Users object
let users = {};

io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  // When a user joins
  socket.on("join_chat", async (username) => {
    socket.username = username;
    users[username] = socket.id;

    io.emit("user_joined", username);
    io.emit("active_users", Object.keys(users));

    // Send previous messages
    try {
      const messages = await Message.find().sort({ createdAt: 1 });
      socket.emit("previous_messages", messages);
    } catch (err) {
      console.error("Error fetching messages:", err);
    }
  });

  // Group chat
  socket.on("send_message", async (data) => {
    io.emit("receive_message", data);
    try {
      const msg = new Message({ ...data, type: "message" });
      await msg.save();
    } catch (err) {
      console.error("Error saving message:", err);
    }
  });

  // Private chat
  socket.on("send_private_message", async ({ to, from, text, time }) => {
    const receiverSocketId = users[to];
    const data = { user: from, text, time, to, type: "private" };
    if (receiverSocketId) io.to(receiverSocketId).emit("receive_private_message", data);

    try {
      const msg = new Message(data);
      await msg.save();
    } catch (err) {
      console.error("Error saving private message:", err);
    }
  });

  // File message
  socket.on("send_file_message", async (data) => {
    io.emit("receive_file_message", data);
    try {
      const msg = new Message({ ...data, type: "file" });
      await msg.save();
    } catch (err) {
      console.error("Error saving file message:", err);
    }
  });

  // Typing indicator
  socket.on("typing", (data) => socket.broadcast.emit("displaying_typing", data));
  socket.on("stop_typing", () => socket.broadcast.emit("remove_typing"));

  // Disconnect
  socket.on("disconnect", () => {
    if (socket.username) {
      io.emit("user_left", socket.username);
      delete users[socket.username];
      io.emit("active_users", Object.keys(users));
    }
    console.log("A user disconnected:", socket.id);
  });
});

// Start server
const PORT = 5000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
