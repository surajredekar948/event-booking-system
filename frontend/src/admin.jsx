import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errorText, useFetch, when } from "./api";
import { BookingTable, Status } from "./pages";

const Tabs = () => <p className="tabs"><Link to="/admin">Statistics</Link><Link to="/admin/events">Events</Link><Link to="/admin/bookings">Bookings</Link><Link to="/admin/enquiries">Enquiries</Link></p>;

export function AdminDashboard() {
  const [s, error] = useFetch("/admin/stats/");
  const [users] = useFetch("/admin/users/");
  if (!s) return <Status error={error} />;
  return <><h1>Admin dashboard</h1><Tabs />
    <dl>{["users", "events", "upcoming", "bookings", "confirmed", "cancelled"].map((k) =>
      <div key={k}><dt>{k}</dt><dd>{s[k]}</dd></div>)}</dl>
    <h2>Event-wise bookings</h2><div className="scroll"><table>
      <thead><tr><th>Event</th><th>Bookings</th><th>Sold</th><th>Left</th><th>Revenue</th></tr></thead>
      <tbody>{s.per_event.map((e) => <tr key={e.id}><td>{e.title}</td><td>{e.bookings}</td>
        <td>{e.capacity - e.available}</td><td>{e.available}</td><td>₹{e.revenue || 0}</td></tr>)}</tbody></table></div>
    <h2>Registered users</h2><ul>{users?.map((u) => <li key={u.id}>{u.username} ({u.email})</li>)}</ul></>;
}

export function ManageEvents() {
  const [events, error, reload] = useFetch("/events/?all=1");
  const [name, setName] = useState(""); const [msg, setMsg] = useState("");
  const addCategory = (e) => { e.preventDefault();
    api.post("/categories/", { name }).then(() => { setMsg("Category added."); setName(""); }).catch((x) => setMsg(errorText(x))); };
  if (!events) return <Status error={error} />;
  return <><h1>Manage events</h1><Tabs />
    <Link className="btn" to="/admin/events/new">Add event</Link>
    <form className="filters" onSubmit={addCategory}><input required placeholder="New category" value={name} onChange={(e) => setName(e.target.value)} /><button>Add category</button></form>
    <p>{msg}</p>
    <div className="scroll"><table><tbody>{events.map((e) => <tr key={e.id}>
      <td>{e.title}</td><td>{when(e.starts_at)}</td><td>{e.available}/{e.capacity}</td><td>{e.is_active ? "Active" : "Inactive"}</td>
      <td><Link to={`/admin/events/${e.id}`}>Edit</Link></td>
      <td>{e.is_active && <button onClick={() => confirm("Deactivate this event?") && api.delete(`/events/${e.id}/`).then(reload).catch((x) => setMsg(errorText(x)))}>Deactivate</button>}</td>
    </tr>)}</tbody></table></div></>;
}

const local = (iso) => new Date(new Date(iso) - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export function EventForm() {
  const { id } = useParams(); const nav = useNavigate();
  const [cats] = useFetch("/categories/");
  const [f, setF] = useState({ title: "", description: "", category: "", venue: "", starts_at: "", price: "", capacity: "", is_active: true });
  const [error, setError] = useState("");
  useEffect(() => { if (id) api.get(`/events/${id}/`).then((r) => setF({ ...r.data, starts_at: local(r.data.starts_at) })).catch((e) => setError(errorText(e))); }, [id]);
  const save = (ev) => { ev.preventDefault();
    const body = { ...f, starts_at: new Date(f.starts_at).toISOString() };
    (id ? api.patch(`/events/${id}/`, body) : api.post("/events/", body))
      .then(() => nav("/admin/events")).catch((e) => setError(errorText(e))); };
  const field = (k, label, type = "text", extra) => <label>{label}<input required type={type} {...extra} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return <form onSubmit={save}><h1>{id ? "Edit event" : "Add event"}</h1>
    {field("title", "Title")}
    <label>Description<textarea required value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
    <label>Category<select required value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
      <option value="">Choose</option>{cats?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    {field("venue", "Venue")}{field("starts_at", "Date and time", "datetime-local")}
    {field("price", "Ticket price (₹)", "number", { min: 0, step: "0.01" })}
    {field("capacity", "Capacity", "number", { min: 1 })}
    <label className="check"><input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} />Active</label>
    {error && <p className="error">{error}</p>}<button>Save event</button></form>;
}

export function ManageBookings() {
  const [rows, error, reload] = useFetch("/bookings/");
  return <><h1>All bookings</h1><Tabs />{rows ? <BookingTable rows={rows} reload={reload} showUser /> : <Status error={error} />}</>;
}

export function Enquiries() {
  const [rows, error, reload] = useFetch("/inquiries/");
  const [msg, setMsg] = useState("");
  const resolve = (id) => api.post(`/inquiries/${id}/resolve/`).then(reload).catch((e) => setMsg(errorText(e)));
  if (!rows) return <Status error={error} />;
  return <><h1>Enquiries</h1><Tabs />
    {msg && <p className="error">{msg}</p>}
    {rows.length === 0 ? <p>No enquiries yet.</p> : <div className="scroll"><table>
      <thead><tr><th>Date</th><th>From</th><th>Topic</th><th>Booking ID</th><th>Message</th><th>Status</th></tr></thead>
      <tbody>{rows.map((q) => <tr key={q.id}>
        <td>{when(q.created_at)}</td><td>{q.name}<br />{q.email}</td><td>{q.topic}</td>
        <td>{q.booking_id || "-"}</td><td>{q.message}</td>
        <td>{q.resolved ? "Resolved" : <button onClick={() => resolve(q.id)}>Mark resolved</button>}</td>
      </tr>)}</tbody></table></div>}</>;
}
