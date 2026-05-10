import React, { useState } from "react";

export default function CreateTrip({ onCancel, onCreate }) {
  const [tripName, setTripName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [destination, setDestination] = useState("");
  const [description, setDescription] = useState("");
  const [cover, setCover] = useState(null);
  const [loading, setLoading] = useState(false);

  function handleCover(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCover(reader.result);
    reader.readAsDataURL(file);
  }

  async function handleSave() {
    setLoading(true);
    try {
      // compute days from dates if provided
      let days = 1;
      if (startDate && endDate) {
        const s = new Date(startDate);
        const e = new Date(endDate);
        const diff = Math.max(0, Math.ceil((e - s) / (1000 * 60 * 60 * 24)));
        days = Math.max(1, diff + 1);
      }

      const payload = {
        tripName: tripName || "My Trip",
        destination: destination || "Unknown",
        days
      };

      const created = await onCreate(payload, { startDate, endDate, description, cover });
      return created;
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="content-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Create Trip</p>
          <h3>Start a new plan</h3>
        </div>
        <div>
          <button className="secondary-btn" onClick={onCancel}>Cancel</button>
        </div>
      </div>

      <div className="notes-form-grid">
        <input placeholder="Trip name" value={tripName} onChange={(e) => setTripName(e.target.value)} />
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        <input placeholder="Destination" value={destination} onChange={(e) => setDestination(e.target.value)} />
      </div>

      <textarea rows="4" placeholder="Short trip description" value={description} onChange={(e) => setDescription(e.target.value)} />

      <div style={{ marginTop: 8 }}>
        <label className="link-btn">Upload cover photo</label>
        <input type="file" accept="image/*" onChange={handleCover} />
        {cover && <img src={cover} alt="cover" style={{ maxWidth: 160, display: "block", marginTop: 8 }} />}
      </div>

      <div style={{ marginTop: 12 }}>
        <button onClick={handleSave} disabled={loading}>{loading ? "Saving..." : "Save Trip"}</button>
      </div>
    </section>
  );
}
