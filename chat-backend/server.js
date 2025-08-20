const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);

// create socket.io server
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", // React frontend URL
    methods: ["GET", "POST"]
  }
});

let users = {}; // username -> socket.id

app.get("/", (req, res) => {
  res.send("✅ Backend is running");
});

// Event when a client connects
io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  // when a new user joins
  socket.on("join_chat", (username) => {
    socket.username = username;
    users[username] = socket.id; // store mapping
    io.emit("user_joined", username);
  });

  // Listen for messages from client
  socket.on("send_message", (data) => {
    console.log("Message received:", data);
    io.emit("receive_message", data); // broadcast to all clients
  });

  // Listening for typing
  socket.on("typing", (data) => {
    socket.broadcast.emit("displaying_typing", data);
  });

  socket.on("stop_typing", () => {
    socket.broadcast.emit("remove_typing");
  });

  // Disconnect
  socket.on("disconnect", () => {
    if (socket.username) {
      io.emit("user_left", socket.username);
      delete users[socket.username]; // remove from list
    }
    console.log("A user disconnected:", socket.id);
  });
});

// start server
const PORT = 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
