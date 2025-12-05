import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import "./StudentConcerns.css";

const socket = io("http://localhost:5000");

const StudentConcerns = () => {
  const [allStaff, setAllStaff] = useState([]);
  const [onlineStaff, setOnlineStaff] = useState(new Set());
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const studentIdNumber = user.idNumber || "Guest_Student";
  
  // STAFF PHOTO
  const getStaffPhoto = (staffUUID) => {
  const staff = allStaff.find(s => s.id === staffUUID);
  if (!staff?.idNumber) return "/default-profile.png";
  return localStorage.getItem(`staff_profile_${staff.idNumber}`) || "/default-profile.png";
};

  // STAFF NAME — shows real name → falls back to ID Number (never UUID)
  const getStaffName = (staffUUID) => {
  const staff = allStaff.find(s => s.id === staffUUID);
  if (!staff?.idNumber) return "Loading...";

  const savedName = localStorage.getItem(`staff_name_${staff.idNumber}`);
  return savedName?.trim() || staff.idNumber;
};

  // SORT: Online first, then by name
const sortedStaff = React.useMemo(() => {
  return [...allStaff].sort((a, b) => {
    const aOnline = onlineStaff.has(a.id);
    const bOnline = onlineStaff.has(b.id);

    if (aOnline && !bOnline) return -1;
    if (!aOnline && bOnline) return 1;

    return getStaffName(a.id).localeCompare(getStaffName(b.id));
  });
}, [allStaff, onlineStaff]);

  useEffect(() => {
    if (studentIdNumber === "Guest_Student") return;

    socket.emit("student_join", studentIdNumber);

    socket.on("staff_status_update", ({ allStaff, onlineStaff: list }) => {
      setAllStaff(allStaff);
      setOnlineStaff(new Set(list));
    });

    socket.on("load_messages", setMessages);
    socket.on("receive_message", msg => setMessages(prev => [...prev, msg]));

    return () => socket.off();
  }, [studentIdNumber]);

  const openChat = (staffUUID) => {
    setSelectedStaff(staffUUID);
    setMessages([]);
    socket.emit("open_private_chat", { targetId: staffUUID });
  };

  const send = () => {
    if (!newMessage.trim() || !selectedStaff) return;
    socket.emit("send_private_message", { text: newMessage.trim(), to: selectedStaff });
    setNewMessage("");
  };

  return (
    <div className="chat-wrapper">
      <div className="sidebar">
        <div className="sidebar-header">
          <h2>All Staff <br />({onlineStaff.size} Online)</h2>
        </div>

        <div className="student-list">
  {sortedStaff.length === 0 ? (
    <div className="no-messages">
      <p>Loading staff...</p>
    </div>
  ) : (
    sortedStaff.map(staff => {
      const online = onlineStaff.has(staff.id);
      const displayName = getStaffName(staff.id);

      return (
        <div
          key={staff.id}
          className={`student-item ${selectedStaff === staff.id ? "active" : ""}`}
          onClick={() => openChat(staff.id)}
        >
          <div className="avatar">
            <img
              src={getStaffPhoto(staff.id)}
              alt={displayName}
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = "/default-profile.png";
              }}
              style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}
            />
          </div>
          <div className="student-info">
            <div  className="student-name">
              {displayName}
              {online && (
                <span style={{
                  background: "#10b981",
                  color: "white",
                  fontSize: "0.75rem",
                  padding: "2px 5px",
                  borderRadius: "20px",
                  marginLeft: "8px",
                  fontWeight: "600"
                }}>
                  online
                </span>
              )}
            </div>
          </div>
        </div>
      );
    })
  )}
</div>
      </div>

      <div className="chat-area">
        {selectedStaff ? (
          <>
            <div className="chat-header">
  <img
    src={getStaffPhoto(selectedStaff)}
    alt="Staff"
    onError={(e) => {
      e.target.onerror = null;
      e.target.src = "/default-profile.png";
    }}
    style={{
      width: 56,
      height: 56,
      borderRadius: "50%",
      marginRight: 16,
      border: "4px solid #3b82f6",
      boxShadow: "0 4px 12px rgba(59,130,246,0.3)"
    }}
  />
  <div style={{ flex: 1 }}>
    
    <small style={{ color: "#64748b" }}>
      ID: {allStaff.find(s => s.id === selectedStaff)?.idNumber || "Staff Member"}
    </small>
  </div>
  <span style={{
    background: onlineStaff.has(selectedStaff) ? "#10b981" : "#94a3b8",
    color: "white",
    padding: "4px 10px",
    borderRadius: "12px",
    fontSize:"0.8rem"
  }}>
    {onlineStaff.has(selectedStaff) ? "Online" : "Offline"}
  </span>
</div>

            <div className="chat-body">
              {messages.map(m => (
                <div key={m.id} className={`message-bubble ${m.senderId === studentIdNumber ? "sent" : "received"}`}>
                  <div className="message-text">{m.text}</div>
                  <div className="message-time">
                    {new Date(m.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              ))}
            </div>

            <div className="chat-footer">
              <input
                placeholder="Type a message..."
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
              />
              <button onClick={send}>Send</button>
            </div>
          </>
        ) : (
          <div className="no-chat">
            <h3>Select a staff to start chatting</h3>
            <p>All conversations are private</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentConcerns;