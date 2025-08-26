import React, { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import "./App.css";

const socket = io("http://localhost:5000");

function App() {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);
  const [username, setUsername] = useState("");
  const [typingUser, setTypingUser] = useState("");
  const [joined, setJoined] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  const chatBoxRef = useRef(null);

  useEffect(() => {
    socket.on("receive_message", (data) => setChat((prev) => [...prev, { ...data, type: "message" }]));
    socket.on("receive_private_message", (data) => setChat((prev) => [...prev, { ...data, type: "private" }]));
    socket.on("receive_file_message", (data) => setChat((prev) => [...prev, { ...data, type: "file" }]));
    socket.on("active_users", (userList) => setUsers(userList.filter((u) => u !== username)));
    socket.on("user_joined", (user) => setChat((prev) => [...prev, { text: `${user} joined the chat`, type: "info" }]));
    socket.on("user_left", (user) => setChat((prev) => [...prev, { text: `${user} left the chat`, type: "info" }]));
    socket.on("displaying_typing", (user) => setTypingUser(user));
    socket.on("remove_typing", () => setTypingUser(""));

    return () => socket.off();
  }, [username]);

  useEffect(() => {
    chatBoxRef.current?.scrollTo({ top: chatBoxRef.current.scrollHeight, behavior: "smooth" });
  }, [chat]);

  const joinChat = () => {
    if (!username.trim()) return;
    setJoined(true);
    socket.emit("join_chat", username);
  };

  const handleTyping = (e) => {
    setMessage(e.target.value);
    if (e.target.value.length > 0) socket.emit("typing", username);
    else socket.emit("stop_typing");
  };

  const handleFileSelect = (e) => {
    if (e.target.files.length > 0) setSelectedFile(e.target.files[0]);
  };

  const sendMessage = async () => {
    if (!message.trim() && !selectedFile) return;

    let fileUrl = null;
    let fileType = null;

    if (selectedFile) {
      const formData = new FormData();
      formData.append("file", selectedFile);
      try {
        const res = await axios.post("http://localhost:5000/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        fileUrl = res.data.fileUrl;
        fileType = selectedFile.type;
      } catch (err) {
        console.error("File upload error:", err);
        return;
      }
    }

    const data = {
      user: username,
      text: message,
      fileUrl,
      fileType,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    if (selectedUser) {
      socket.emit("send_private_message", { to: selectedUser, from: username, ...data });
      setChat((prev) => [...prev, { ...data, type: "private", to: selectedUser }]);
    } else {
      socket.emit("send_message", data);
      if (fileUrl) socket.emit("send_file_message", data);
    }

    setMessage("");
    setSelectedFile(null);
    socket.emit("stop_typing");
  };

  return (
    <div className="app-container">
      {/* Sidebar */}
      {joined && (
        <div className="sidebar">
          <h3>Users</h3>
          <ul>
            <li className={!selectedUser ? "active" : ""} onClick={() => setSelectedUser(null)}>Group Chat</li>
            {users.map((user, i) => (
              <li key={i} className={selectedUser === user ? "active" : ""} onClick={() => setSelectedUser(user)}>
                {user}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Main Chat */}
      <div className="main-chat">
        <h2>💬 {selectedUser ? `Chat with ${selectedUser}` : "Group Chat"}</h2>

        {!joined ? (
          <div className="join-chat">
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter your name" />
            <button onClick={joinChat}>Join Chat</button>
          </div>
        ) : (
          <>
            <div className="chat-box" ref={chatBoxRef}>
              {chat.map((msg, index) =>
                msg.type === "message" || msg.type === "private" ? (
                  <div key={index} className={`chat-message ${msg.user === username ? "sent" : "received"}`}>
                    <div className="message-content">
                      <strong>{msg.user}{msg.type === "private" ? " (Private)" : ""}</strong>
                      {msg.text && <p>{msg.text}</p>}
                      {msg.fileUrl && msg.fileType.startsWith("image/") && <img src={msg.fileUrl} alt="file" />}
                      {msg.fileUrl && msg.fileType.startsWith("video/") && <video src={msg.fileUrl} controls />}
                      {msg.fileUrl && msg.fileType.startsWith("audio/") && <audio src={msg.fileUrl} controls />}
                      {msg.fileUrl && !msg.fileType.startsWith("image/") && !msg.fileType.startsWith("video/") && !msg.fileType.startsWith("audio/") && (
                        <a href={msg.fileUrl} target="_blank" rel="noreferrer">Download</a>
                      )}
                      <span className="time">{msg.time}</span>
                    </div>
                  </div>
                ) : (
                  <p key={index} className="chat-info">{msg.text}</p>
                )
              )}
              {typingUser && typingUser !== username && !selectedUser && (
                <p className="typing">{typingUser} is typing...</p>
              )}
            </div>

            <div className="chat-input">
              <input type="text" value={message} onChange={handleTyping} placeholder="Type a message..." />

              {/* File Inputs */}
              <input type="file" onChange={handleFileSelect} /> {/* Normal file */}
              <input type="file" accept="image/*,video/*" capture="environment" onChange={handleFileSelect} /> {/* Camera */}
              <input type="file" accept="audio/*" capture onChange={handleFileSelect} /> {/* Audio */}

              <button onClick={sendMessage}>Send</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
