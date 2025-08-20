import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";

const socket = io("http://localhost:5000");

function App() {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);
  const [username, setUsername] = useState("");
  const [typingUser, setTypingUser] = useState("");
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    socket.on("receive_message", (data) => {
      setChat((prev) => [...prev, { ...data, type: "message" }]);
    });

    socket.on("user_joined", (user) => {
      setChat((prev) => [...prev, { text: `${user} joined the chat`, type: "info" }]);
    });

    socket.on("user_left", (user) => {
      setChat((prev) => [...prev, { text: `${user} left the chat`, type: "info" }]);
    });

    socket.on("displaying_typing", (user) => {
      setTypingUser(user);
    });

    socket.on("remove_typing", () => {
      setTypingUser("");
    });

    return () => {
      socket.off("receive_message");
      socket.off("user_joined");
      socket.off("user_left");
      socket.off("displaying_typing");
      socket.off("remove_typing");
    };
  }, []);

  const joinChat = () => {
    if (username.trim() === "") return;
    setJoined(true);
    socket.emit("join_chat", username);
  };

  const sendMessage = () => {
    if (message.trim() === "" || username.trim() === "") return;

    const data = {
      user: username,
      text: message,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    socket.emit("send_message", data);
    setMessage("");
    socket.emit("stop_typing");
  };

  const handleTyping = (e) => {
    setMessage(e.target.value);
    if (e.target.value.length > 0) {
      socket.emit("typing", username);
    } else {
      socket.emit("stop_typing");
    }
  };

  return (
    <div style={{ textAlign: "center", marginTop: "20px" }}>
      <h2>💬 WhatsApp-like Chat</h2>

      {!joined ? (
        <div>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter your name"
            style={{ padding: "5px" }}
          />
          <button
            onClick={joinChat}
            style={{
              padding: "8px 15px",
              marginLeft: "5px",
              backgroundColor: "#128c7e",
              color: "white",
              border: "none",
              borderRadius: "5px",
              cursor: "pointer",
            }}
          >
            Join Chat
          </button>
        </div>
      ) : (
        <>
          {/* Chat box */}
          <div
            style={{
              border: "1px solid #ccc",
              borderRadius: "10px",
              width: "400px",
              margin: "10px auto",
              height: "400px",
              overflowY: "scroll",
              padding: "10px",
              backgroundColor: "#f0f0f0",
            }}
          >
            {chat.map((msg, index) =>
              msg.type === "message" ? (
                <div
                  key={index}
                  style={{
                    display: "flex",
                    justifyContent: msg.user === username ? "flex-end" : "flex-start",
                    marginBottom: "10px",
                  }}
                >
                  <div
                    style={{
                      background: msg.user === username ? "#dcf8c6" : "#fff",
                      padding: "8px 12px",
                      borderRadius: "10px",
                      maxWidth: "70%",
                      boxShadow: "0px 1px 3px rgba(0,0,0,0.2)",
                      textAlign: "left",
                    }}
                  >
                    <strong>{msg.user}</strong>
                    <p style={{ margin: "5px 0" }}>{msg.text}</p>
                    <span style={{ fontSize: "12px", color: "gray" }}>{msg.time}</span>
                  </div>
                </div>
              ) : (
                <p
                  key={index}
                  style={{
                    fontStyle: "italic",
                    color: "gray",
                    textAlign: "center",
                    margin: "5px 0",
                  }}
                >
                  {msg.text}
                </p>
              )
            )}

            {/* Typing Indicator */}
            {typingUser && typingUser !== username && (
              <p style={{ fontStyle: "italic", color: "gray" }}>
                {typingUser} is typing...
              </p>
            )}
          </div>

          {/* Input */}
          <div>
            <input
              type="text"
              value={message}
              onChange={handleTyping}
              placeholder="Type a message..."
              style={{ padding: "8px", width: "250px", marginTop: "10px" }}
            />
            <button
              onClick={sendMessage}
              style={{
                padding: "8px 15px",
                marginLeft: "5px",
                backgroundColor: "#25d366",
                color: "white",
                border: "none",
                borderRadius: "5px",
                cursor: "pointer",
              }}
            >
              Send
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default App;
