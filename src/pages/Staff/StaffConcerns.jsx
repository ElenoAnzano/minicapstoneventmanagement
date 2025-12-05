import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import "./StaffConcerns.css";

const socket = io("http://localhost:5000");

const StaffConcerns = () => {
  const [conversations, setConversations] = useState([]); // { idNumber, lastTime, hasUnread }
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const staffUUID = user.id;

  //getting image on profile
  const getProfilePhoto = (idNumber) => {
    const saved = localStorage.getItem(`student_profile_${idNumber}`);
    return saved || "/default-profile.png"; // fallback to default avatar
  };
  //student name/idnumber
  const getStudentName = (idNumber) => {
    const saved = localStorage.getItem(`student_name_${idNumber}`);
    return saved?.trim() || idNumber; // ← if no name → show ID
  };

  useEffect(() => {
    if (!staffUUID) return;

    socket.emit("staff_join", staffUUID);

    socket.on("load_messages", (loadedMsgs) => {
      setMessages(loadedMsgs);
    });

    socket.on("receive_message", (msg) => {
  //Add message to the open chat window (your existing code stays here)
  if (selectedStudent && (msg.senderId === selectedStudent || msg.senderId === staffUUID)) {
    setMessages(prev => {
      const alreadyExists = prev.some(m =>
        m.id === msg.id ||
        (typeof m.id === "string" && m.id.startsWith("temp-") && m.text === msg.text && m.sender === msg.sender)
      );

      if (alreadyExists) {
        return prev.map(m =>
          (typeof m.id === "string" && m.id.startsWith("temp-") && m.text === msg.text && m.sender === msg.sender)
            ? msg : m
        );
      }
      return [...prev, msg];
    });
  }
      // Update sidebar when student sends
      if (msg.sender === "student") {
        const studentId = msg.senderId;

        setConversations(prev => {
          const exists = prev.find(c => c.idNumber === studentId);
          const newItem = {
            idNumber: studentId,
            lastTime: msg.time,
            // Only mark as unread if NOT view 
            hasUnread: selectedStudent !== studentId ? true : false
          };

          if (exists) {
            return prev.map(c =>
              c.idNumber === studentId
                ? { ...c, lastTime: msg.time, hasUnread: c.hasUnread || (selectedStudent !== studentId) }
                : c
            ).sort((a, b) => new Date(b.lastTime) - new Date(a.lastTime));
          }
          return [...prev, newItem].sort((a, b) => new Date(b.lastTime) - new Date(a.lastTime));
        });
      }
    });
    //checks the student
    socket.on("add_student_to_sidebar", (studentIdNumber) => {
      setConversations(prev => {
        if (prev.some(c => c.idNumber === studentIdNumber)) return prev;
        return [...prev, {
          idNumber: studentIdNumber,
          lastTime: new Date().toISOString(),
          hasUnread: false 
        }].sort((a, b) => new Date(b.lastTime) - new Date(a.lastTime));
      });
    });

    return () => {
      socket.off("load_messages");
      socket.off("receive_message");
      socket.off("add_student_to_sidebar");
    };

  }, [staffUUID, selectedStudent]);

  const openChat = (studentIdNumber) => {
    setSelectedStudent(studentIdNumber);
    setMessages([]);
    socket.emit("open_private_chat", { targetId: studentIdNumber });

    // Mark as read when opening
    setConversations(prev =>
      prev.map(c =>
        c.idNumber === studentIdNumber
          ? { ...c, hasUnread: false }
          : c
      )
    );
  };

  const send = () => {
    if (!newMessage.trim() || !selectedStudent) return;

    socket.emit("send_private_message", {
      text: newMessage.trim(),
      to: selectedStudent
    });

    // Instantly show your message (feels like WhatsApp)
    const optimisticMsg = {
      id: "temp-" + Date.now(),
      sender: "staff",
      senderId: staffUUID,
      text: newMessage.trim(),
      time: new Date().toISOString()
    };
    setMessages(prev => [...prev, optimisticMsg]);

    // Update sidebar: move to top + remove red dot
    setConversations(prev =>
      prev.map(c =>
        c.idNumber === selectedStudent
          ? { ...c, lastTime: new Date().toISOString(), hasUnread: false }
          : c
      ).sort((a, b) => new Date(b.lastTime || 0) - new Date(a.lastTime || 0))
    );

    setNewMessage("");
  };

  return (
    <div className="chat-wrapper">
      <div className="sidebar">
        <div className="sidebar-header">
          <h2>Student Messages</h2>
        </div>

        <div className="student-list">
          {conversations.length === 0 ? (
            <div className="no-messages">
              <h3>Waiting for students...</h3>
              <p>Students will appear here when they message you</p>
            </div>
          ) : (
            conversations.map(s => (
              <div
                key={s.idNumber}
                className={`student-item ${selectedStudent === s.idNumber ? "active" : ""}`}
                onClick={() => openChat(s.idNumber)}
              >
                <div className="avatar">
                  {/* Sidebar Avatar */}
                  <img
                    src={getProfilePhoto(s.idNumber)}
                    alt={s.idNumber}
                    onError={(e) => {
                      e.target.onerror = null; // prevents infinite loop
                      e.target.src = "/default-profile.png";
                    }}
                    style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}
                  />
                </div>
                <div className="student-info">
                  <div className="student-name">{getStudentName(s.idNumber)}</div>
                </div>

                {/* RED DOT = Waiting for reply */}
                {s.hasUnread && <div className="unread-dot"></div>}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Side - Chat Area */}
      <div className="chat-area">
        {selectedStudent ? (
          <>

            <div className="chat-header">
              <img
                src={getProfilePhoto(selectedStudent)}
                alt={selectedStudent}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = "/default-profile.png";
                }}
                style={{ width: 50, height: 50, borderRadius: "50%", marginRight: 12, border: "3px solid #1e40af" }}
              />
              <div>
                <h3 style={{ margin: 0, fontSize: "1.4rem", color: "#fff" }}>
                  {getStudentName(selectedStudent)}
                </h3>
                <small style={{ color: "#94a3b8" }}>ID: {selectedStudent}</small>
              </div>
              <span className="status online" style={{
                background: "#10b981",
                color: "white",
                padding: "4px 10px",
                borderRadius: "12px",
                fontSize: "0.8rem"
              }}>
                Online
              </span>
            </div>

            <div className="chat-body">
              {messages.map(m => (
                <div
                  key={m.id}
                  className={`message-bubble ${m.sender === "staff" ? "sent" : "received"}`}
                >
                  <div className="message-text">{m.text}</div>
                  <div className="message-time">
                    {new Date(m.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              ))}
            </div>

            <div className="chat-footer">
              <input
                placeholder="Type your reply..."
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
              />
              <button onClick={send}>Send</button>
            </div>
          </>
        ) : (
          <div className="no-chat">
            <h3>Select a student to reply</h3>
          </div>
        )}
      </div>
    </div>
  );
};

export default StaffConcerns;