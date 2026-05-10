import { useEffect, useState } from "react";
import { getAdminStats, getAdminUsers } from "../services/api.js";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const s = await getAdminStats();
        const u = await getAdminUsers();
        setStats(s);
        setUsers(u);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  if (loading) return <div>Loading admin dashboard...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="admin-dashboard">
      <h2>Admin Dashboard</h2>

      <section>
        <h3>Overview</h3>
        <p><strong>Total Users:</strong> {stats.totalUsers}</p>
        <p><strong>Total Trips:</strong> {stats.totalTrips}</p>
      </section>

      <section>
        <h3>Top Cities</h3>
        <ul>
          {stats.topCities && stats.topCities.length > 0 ? (
            stats.topCities.map((c) => (
              <li key={c.destination}>{c.destination} ({c.cnt})</li>
            ))
          ) : (
            <li>No data</li>
          )}
        </ul>
      </section>

      <section>
        <h3>Recent Users</h3>
        <table>
          <thead>
            <tr><th>Email</th><th>Role</th><th>Created</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>{new Date(u.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
