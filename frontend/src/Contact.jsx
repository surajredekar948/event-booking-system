import { useState } from "react";
import api, { errorText } from "./api";

const empty = { name: "", email: "", topic: "", booking_id: "", message: "" };

export default function Contact() {
  const [f, setF] = useState(empty);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const send = (e) => {
    e.preventDefault();
    setBusy(true); setNote(""); setError("");
    api.post("/inquiries/", f)
      .then(() => { setF(empty); setNote("Your enquiry has been sent."); })
      .catch((x) => setError(errorText(x)))
      .finally(() => setBusy(false));
  };

  return <div className="contact">
    <h1>Event enquiry</h1>
    <p>Tell us what you need and we will get back to you.</p>
    <form onSubmit={send}>
      <label>Full name<input required value={f.name} onChange={set("name")} /></label>
      <label>Email<input type="email" required value={f.email} onChange={set("email")} /></label>
      <label>Topic<select required value={f.topic} onChange={set("topic")}>
        <option value="">Select a topic</option>
        <option>Ticket booking</option><option>Cancellation</option>
        <option>Host an event</option><option>Other</option>
      </select></label>
      <label>Booking ID (optional)<input value={f.booking_id} onChange={set("booking_id")} /></label>
      <label>Message<textarea rows="5" required value={f.message} onChange={set("message")} /></label>
      {note && <p role="status">{note}</p>}
      {error && <p className="error">{error}</p>}
      <button disabled={busy}>Send enquiry</button>
    </form>
  </div>;
}
