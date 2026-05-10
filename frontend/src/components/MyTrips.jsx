import React from "react";

export default function MyTrips({ trips, onView, onEdit, onDelete }) {
  return (
    <section className="content-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">My Trips</p>
          <h3>All your plans</h3>
          <p className="section-copy">Manage and open existing trips.</p>
        </div>
      </div>

      {trips.length === 0 ? (
        <p>No trips yet. Create one to get started.</p>
      ) : (
        <div className="trips-grid">
          {trips.map((t) => (
            <div key={t.id} className="trip-card">
              <h3>{t.tripName}</h3>
              <p>{t.destination}</p>
              <p>{t.startDate ? `${t.startDate} → ${t.endDate || ""}` : `${t.days} days`}</p>
              <p>{(t.cities || []).length || 1} destinations</p>
              <div className="trip-card-actions">
                <button onClick={() => onView(t.id)}>View</button>
                <button onClick={() => onEdit(t.id)}>Edit</button>
                <button className="danger-btn" onClick={() => onDelete(t.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
