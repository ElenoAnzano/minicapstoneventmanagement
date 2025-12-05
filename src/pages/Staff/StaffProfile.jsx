import React, { useState, useEffect } from "react";
import "./StaffProfile.css";

const StaffProfile = () => {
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

      // Load name from localStorage first (fast)
      const savedName = localStorage.getItem(`staff_name_${id}`);
      if (savedName) setFullName(savedName);

      // Load photo from localStorage
      const savedPhoto = localStorage.getItem(`staff_profile_${id}`);
      if (savedPhoto) setProfilePhoto(savedPhoto);

      // Load cover from localStorage
      const savedCover = localStorage.getItem(`staff_cover_${id}`);
      if (savedCover) setCoverPhoto(savedCover);

      // Then fetch fresh data from backend
      fetch(`http://localhost:5000/api/profile/${id}`)
        .then(res => res.ok ? res.json() : Promise.reject())
        .then(data => {
          if (data?.username) {
            setFullName(data.username);
            localStorage.setItem(`staff_name_${id}`, data.username);
          }
          if (data?.userImg) {
            setProfilePhoto(data.userImg);
            localStorage.setItem(`staff_profile_${id}`, data.userImg);
          }
        })
        .catch(() => console.log("Staff: Using local data"));
    }
  }, []);

  // === UPDATE PROFILE PHOTO (saves to backend + local) ===
  const handleProfileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result;

      setProfilePhoto(base64);
      localStorage.setItem(`staff_profile_${userID}`, base64);

      fetch("http://localhost:5000/api/profile/update-photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idNumber: userID,
          imageBase64: base64,
        }),
      })
        .then(res => {
          if (res.ok) console.log("Staff photo saved to backend!");
          else console.warn("Staff photo saved locally only");
        })
        .catch(err => console.warn("Backend offline — photo saved locally", err));
    };
    reader.readAsDataURL(file);
  };

  // === UPDATE COVER PHOTO (local only) ===
  const handleCoverChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result;
      setCoverPhoto(base64);
      localStorage.setItem(`staff_cover_${userID}`, base64);
    };
    reader.readAsDataURL(file);
  };

  // === UPDATE NAME ===
  const saveName = () => {
    if (!tempName.trim()) return;
    const name = tempName.trim();
    setFullName(name);
    localStorage.setItem(`staff_name_${userID}`, name);
    setIsEditingName(false);

    fetch("http://localhost:5000/api/profile/update-name", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idNumber: userID,
        username: name,
      }),
    })
      .then(res => {
        if (res.ok) console.log("Staff name saved to backend!");
        else console.warn("Staff name saved locally only");
      })
      .catch(() => console.warn("Name saved locally only"));
  };

  return (
    <div className="profile-page">
      {/* Cover Photo */}
      <div className="cover-photo-section">
        <img src={coverPhoto} alt="Cover" className="cover-photo" />
        <label htmlFor="coverUpload" className="upload-cover-btn">
          Change Cover
        </label>
        <input
          id="coverUpload"
          type="file"
          accept="image/*"
          onChange={handleCoverChange}
          style={{ display: "none" }}
        />
      </div>

      <div className="profile-info">
        {/* Profile Picture */}
        <div className="profile-pic-wrapper">
          <div className="profile-circle">
            <img
              src={profilePhoto}
              alt="Profile"
              className="profile-pic-img"
              onError={(e) => (e.target.src = "/default-profile.png")}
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

        {/* Name + ID */}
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
                onClick={() => {
                  setTempName(fullName);
                  setIsEditingName(true);
                }}
              >
                {fullName}
                <span className="edit-pencil">Edit</span>
              </h2>
              <p className="user-id-big">Staff ID: {userID}</p>
            </>
          )}
          <p className="user-role">Cordova Public College • Staff Account</p>
        </div>
      </div>
    </div>
  );
};

export default StaffProfile;