import React, { useState, useEffect } from "react";
import "./Profile.css";

const Profile = () => {
  const [profilePhoto, setProfilePhoto] = useState("/default-profile.png");
  const [coverPhoto, setCoverPhoto] = useState("/default-cover.jpg");
  const [userID, setUserID] = useState("Loading...");
  const [fullName, setFullName] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState("");

  useEffect(() => {
  const userData = JSON.parse(localStorage.getItem("user") || "{}");
  const id = userData.idNumber || localStorage.getItem("userID");

  if (id) {
    setUserID(id);

    // Load name from localStorage first
    const savedName = localStorage.getItem(`student_name_${id}`);
    if (savedName) setFullName(savedName);

    // FIXED: Correct endpoint
    fetch(`http://localhost:5000/api/profile/${id}`)
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => {
        if (data?.username) {
          setFullName(data.username);
          localStorage.setItem(`student_name_${id}`, data.username);
        }
        if (data?.userImg) {
          setProfilePhoto(data.userImg);
          localStorage.setItem(`student_profile_${id}`, data.userImg);
        }
      })
      .catch(() => console.log("Using local data only"));

    // Load saved photo
    const savedPhoto = localStorage.getItem(`student_profile_${id}`);
    if (savedPhoto) setProfilePhoto(savedPhoto);
  }
}, []);

//handle profile change
  const handleProfileChange = (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onloadend = async () => {
    const base64 = reader.result;
    setProfilePhoto(base64);
    localStorage.setItem(`student_profile_${userID}`, base64);

    // Save to backend too!
    try {
      await fetch("http://localhost:5000/api/profile/update-photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          idNumber: userID, 
          imageBase64: base64 
        }),
      });
      console.log("Profile photo saved to backend!");
    } catch (err) {
      console.warn("Photo saved locally only", err);
    }
  };
  reader.readAsDataURL(file);
};

//save name
  const saveName = async () => {
  if (!tempName.trim()) return;
  const name = tempName.trim();
  setFullName(name);
  localStorage.setItem(`student_name_${userID}`, name);
  setIsEditingName(false);

  try {
    const response = await fetch("http://localhost:5000/api/profile/update-name", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        idNumber: userID, 
        username: name 
      }),
    });

    if (!response.ok) throw new Error("Failed to save name");
    console.log("Name saved to backend!");
  } catch (err) {
    console.warn("Name saved locally only (backend offline or CORS issue)", err);
    alert("Name saved locally – reconnect to save permanently");
  }
};

  return (
  <div className="profile-page">
    {/* Cover Photo */} 
    <div className="cover-photo-section">
      <img src={coverPhoto} alt="Cover" className="cover-photo" />
    </div>

    <div className="profile-info">
      {/* Profile Picture + Staff-style Change Button */}
      <div className="profile-pic-wrapper">
        <div className="profile-circle">
          <img 
            src={profilePhoto} 
            alt="Profile" 
            className="profile-pic-img"
            onError={(e) => e.target.src = "/default-profile.png"}
          />
        </div>

        <label htmlFor="profileUpload" className="change-btn-staff-style">
          Change
        </label>
        <input
          id="profileUpload"
          type="file"
          accept="image/*"
          onChange={handleProfileChange}
          style={{ display: "none" }}
        />
      </div>

      {/* Name + Bigger User ID */}
      <div className="user-details">
        {isEditingName ? (
          <div className="name-edit-mode">
            <input
              type="text"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              placeholder="Enter your full name"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && saveName()}
              className="name-input"
            />
            <div className="name-actions">
              <button onClick={saveName} className="save-btn">Save</button>
              <button onClick={() => setIsEditingName(false)} className="cancel-btn">Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <h2 
              className="student-name"
              onClick={() => { setTempName(fullName); setIsEditingName(true); }}
            >
              {fullName}
              <span className="edit-pencil">Edit</span>
            </h2>
            <p className="user-id-big">User ID: {userID}</p>
          </>
        )}
        <p className="user-role">Cordova Public College Event Tracker</p>
      </div>
    </div>
  </div>
);
};

export default Profile;