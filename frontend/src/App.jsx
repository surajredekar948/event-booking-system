import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import api from "./api";
import * as P from "./pages";
import * as A from "./admin";
import Contact from "./Contact";
import "./bg.css";

export default function App() {
  const [user, setUser] = useState(undefined);
  const nav = useNavigate();
  const { pathname } = useLocation();
  const loadUser = () => api.get("/auth/profile/").then((r) => { setUser(r.data); return r.data; });
  useEffect(() => { localStorage.getItem("access") ? loadUser().catch(() => setUser(null)) : setUser(null); }, []);
  if (user === undefined) return <p className="wrap">Loading…</p>;

  const logout = async () => {
    await api.post("/auth/logout/", { refresh: localStorage.getItem("refresh") }).catch(() => {});
    localStorage.clear(); setUser(null); nav("/");
  };
  const need = (page) => (user ? page : <Navigate to="/login" />);
  const admin = (page) => (user?.is_staff ? page : <Navigate to="/" />);

  const first = pathname.split("/")[1] || "home";
  const bg = first === "register" ? "login" : ["home", "events", "about", "contact", "login"].includes(first) ? first : "default";

  return <>
    <nav>
      <Link to="/" className="brand">EventHub</Link>
      <Link to="/events">Events</Link><Link to="/about">About</Link><Link to="/contact">Contact</Link>
      {user ? <>
        <Link to="/dashboard">Dashboard</Link><Link to="/my-bookings">My bookings</Link>
        {user.is_staff && <Link to="/admin">Admin</Link>}
        <button onClick={logout}>Log out</button>
      </> : <><Link to="/login">Log in</Link><Link to="/register">Register</Link></>}
    </nav>
    <div className={`page-bg bg-${bg}`}>
    <main className="wrap">
      <Routes>
        <Route path="/" element={<P.Home />} />
        <Route path="/about" element={<P.About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/events" element={<P.Events />} />
        <Route path="/events/:id" element={<P.EventDetails />} />
        <Route path="/register" element={<P.Register />} />
        <Route path="/login" element={<P.Login loadUser={loadUser} />} />
        <Route path="/book/:id" element={need(<P.BookTicket />)} />
        <Route path="/bookings/:id" element={need(<P.Confirmation />)} />
        <Route path="/my-bookings" element={need(<P.Bookings key="active" />)} />
        <Route path="/history" element={need(<P.Bookings key="all" history />)} />
        <Route path="/dashboard" element={need(<P.Dashboard user={user} />)} />
        <Route path="/admin" element={admin(<A.AdminDashboard />)} />
        <Route path="/admin/events" element={admin(<A.ManageEvents />)} />
        <Route path="/admin/events/new" element={admin(<A.EventForm />)} />
        <Route path="/admin/events/:id" element={admin(<A.EventForm />)} />
        <Route path="/admin/bookings" element={admin(<A.ManageBookings />)} />
        <Route path="/admin/enquiries" element={admin(<A.Enquiries />)} />
        <Route path="*" element={<p>Page not found.</p>} />
      </Routes>
    </main>
    </div>
  </>;
}
