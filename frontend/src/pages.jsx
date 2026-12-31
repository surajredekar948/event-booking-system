import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errorText, useFetch, when } from "./api";

export const Status = ({ error }) => <p className={error ? "error" : ""}>{error || "Loading…"}</p>;

const Cards = ({ events }) => events.length === 0 ? <p>No events found.</p> :
  <ul className="tickets">{events.map((e) => <li key={e.id}>
    <div><h3><Link to={`/events/${e.id}`}>{e.title}</Link></h3>
      <span className="chip">{e.category_name}</span>
      <p>{when(e.starts_at)}<br />{e.venue}</p></div>
    <div className="stub"><b>₹{e.price}</b><span>{e.available} left</span></div>
  </li>)}</ul>;

export function Home() {
  const [events, error] = useFetch("/events/");
  return <><section className="hero"><h1>Find your next evening out</h1>
    <p>Meetups, theatre and live music in Pune. Pick an event and book your seats.</p>
    <Link className="btn" to="/events">Explore events</Link></section>
    <h2>Coming up next</h2>
    {events ? <Cards events={events.slice(0, 3)} /> : <Status error={error} />}
    <Link to="/events">See all events</Link></>;
}
export const About = () => <><h1>About us</h1><p>EventHub helps people discover events, book tickets and manage bookings in one place.</p></>;
export const Contact = () => <><h1>Contact us</h1><p>Email <a href="mailto:support@example.com">support@example.com</a> with your booking ID.</p></>;

export function Events() {
  const [f, setF] = useState({ search: "", category: "", date: "" });
  const [events, error] = useFetch("/events/?" + new URLSearchParams(f));
  const [cats] = useFetch("/categories/");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return <><h1>Upcoming events</h1>
    <div className="filters">
      <input placeholder="Search name or venue" value={f.search} onChange={set("search")} />
      <select value={f.category} onChange={set("category")}><option value="">All categories</option>
        {cats?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <input type="date" aria-label="Date" value={f.date} onChange={set("date")} />
    </div>
    {events && !error ? <Cards events={events} /> : <Status error={error} />}</>;
}

export function EventDetails() {
  const [e, error] = useFetch(`/events/${useParams().id}/`);
  if (!e) return <Status error={error} />;
  const open = e.is_active && new Date(e.starts_at) > new Date() && e.available > 0;
  return <><h1>{e.title}</h1><p>{e.category_name}<br />{when(e.starts_at)}<br />{e.venue}</p>
    <p>{e.description}</p><p><b>₹{e.price}</b> per ticket, {e.available} available</p>
    {open ? <Link className="btn" to={`/book/${e.id}`}>Book tickets</Link> : <p>Booking is closed or sold out.</p>}</>;
}

function AuthForm({ title, fields, action, onSubmit }) {
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  const submit = (ev) => { ev.preventDefault(); onSubmit(form).catch((e) => setError(errorText(e))); };
  return <form onSubmit={submit}><h1>{title}</h1>
    {fields.map((n) => <label key={n}>{n}<input required
      type={n === "password" || n === "email" ? n : "text"}
      onChange={(e) => setForm({ ...form, [n]: e.target.value })} /></label>)}
    {error && <p className="error">{error}</p>}<button>{action}</button></form>;
}
export function Register() {
  const nav = useNavigate();
  return <AuthForm title="Create account" action="Register" fields={["username", "email", "password"]}
    onSubmit={async (f) => { await api.post("/auth/register/", f); nav("/login"); }} />;
}
export function Login({ loadUser }) {
  const nav = useNavigate();
  return <AuthForm title="Log in" action="Log in" fields={["username", "password"]}
    onSubmit={async (f) => {
      const { data } = await api.post("/auth/login/", f);
      localStorage.setItem("access", data.access); localStorage.setItem("refresh", data.refresh);
      const u = await loadUser(); nav(u.is_staff ? "/admin" : "/dashboard");
    }} />;
}

export function BookTicket() {
  const { id } = useParams(); const nav = useNavigate();
  const [e, error] = useFetch(`/events/${id}/`);
  const [qty, setQty] = useState(1);
  const [paid, setPaid] = useState("");
  const [busy, setBusy] = useState(false);
  if (!e) return <Status error={error} />;
  const book = (ev) => {
    ev.preventDefault(); setBusy(true);
    api.post("/bookings/", { event: e.id, quantity: qty })
      .then((r) => nav(`/bookings/${r.data.id}`))
      .catch((x) => { setPaid(errorText(x)); setBusy(false); });
  };
  return <form onSubmit={book}><h1>{e.title}</h1>
    <label>Tickets<input type="number" min="1" max={e.available} required value={qty} onChange={(x) => setQty(+x.target.value)} /></label>
    <p>Total: <b>₹{(qty * e.price).toFixed(2)}</b></p>
    {paid && <p className="error">{paid}</p>}<button disabled={busy}>Confirm booking</button></form>;
}

export function Confirmation() {
  const [b, error] = useFetch(`/bookings/${useParams().id}/`);
  if (!b) return <Status error={error} />;
  return <><h1>{b.status === "CONFIRMED" ? "Booking confirmed" : "Booking cancelled"}</h1>
    <p>Booking ID: <b>{b.code}</b></p><p>{b.event_title}<br />{when(b.starts_at)}<br />{b.venue}</p>
    <p>{b.quantity} ticket(s), ₹{b.total}</p><Link className="btn" to="/my-bookings">My bookings</Link></>;
}

export function BookingTable({ rows, reload, showUser }) {
  const [error, setError] = useState("");
  const cancel = (id) => confirm("Cancel this booking?") &&
    api.post(`/bookings/${id}/cancel/`).then(reload).catch((e) => setError(errorText(e)));
  if (!rows.length) return <p>No bookings yet.</p>;
  return <div className="scroll">{error && <p className="error">{error}</p>}<table>
    <thead><tr><th>ID</th>{showUser && <th>User</th>}<th>Event</th><th>Date</th><th>Qty</th><th>Total</th><th>Status</th><th></th></tr></thead>
    <tbody>{rows.map((b) => <tr key={b.id}>
      <td><Link to={`/bookings/${b.id}`}>{b.code}</Link></td>{showUser && <td>{b.username}</td>}
      <td>{b.event_title}</td><td>{when(b.starts_at)}</td><td>{b.quantity}</td><td>₹{b.total}</td><td>{b.status}</td>
      <td>{b.status === "CONFIRMED" && new Date(b.starts_at) > new Date() && <button onClick={() => cancel(b.id)}>Cancel</button>}</td>
    </tr>)}</tbody></table></div>;
}
export function Bookings({ history }) {
  const [rows, error, reload] = useFetch("/bookings/?mine=1");
  if (!rows) return <Status error={error} />;
  const shown = history ? rows : rows.filter((b) => b.status === "CONFIRMED" && new Date(b.starts_at) > new Date());
  return <><h1>{history ? "Booking history" : "My bookings"}</h1>
    <p><Link to={history ? "/my-bookings" : "/history"}>{history ? "Upcoming only" : "Full history"}</Link></p>
    <BookingTable rows={shown} reload={reload} /></>;
}
export const Dashboard = ({ user }) => <><h1>Hello, {user.username}</h1><p>{user.email}</p>
  <p><Link className="btn" to="/events">Browse events</Link> <Link className="btn" to="/my-bookings">My bookings</Link> <Link className="btn" to="/history">History</Link></p></>;
