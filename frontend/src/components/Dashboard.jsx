import React from "react";

export default function Dashboard({ trips, onCreateOpen, onViewTrip }) {
  const upcoming = (trips || []).slice(0, 4);
  const popular = [
    { name: "Paris", country: "France" },
    { name: "Tokyo", country: "Japan" },
    { name: "Barcelona", country: "Spain" },
    { name: "Bangkok", country: "Thailand" }
  ];

  return (
    <section className="content-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Welcome</p>
          <h2>Plan your next adventure</h2>
          <p className="section-copy">Quick access to upcoming trips and inspiration.</p>
        </div>
        <div>
          <button className="auth-form button" onClick={onCreateOpen}>Plan New Trip</button>
        </div>
      </div>

      <div className="dashboard-grid">
        <div>
          <h3>Upcoming Trips</h3>
          {upcoming.length === 0 ? (
            <p>No upcoming trips. Start planning!</p>
          ) : (
            <ul>
              {upcoming.map((t) => (
                <li key={t.id} className="trip-card-small">
                  <strong>{t.tripName}</strong>
                  <div>{t.destination} • {(t.cities || []).length || 1} cities</div>
                  <div className="trip-actions">
                    <button onClick={() => onViewTrip(t.id)}>View</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3>Recommended Destinations</h3>
          <div className="recommended-list">
            {popular.map((c) => (
              <div key={c.name} className="recommended-card">
                <strong>{c.name}</strong>
                <small>{c.country}</small>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3>Budget Highlights</h3>
          <p className="section-copy">See your next trip's budget breakdown from the trip workspace.</p>
        </div>
      </div>
    </section>
  );
}
