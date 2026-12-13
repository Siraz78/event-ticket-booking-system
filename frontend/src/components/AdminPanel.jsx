import { useState } from "react";

const emptyForm = {
  event_code: "",
  name: "",
  venue: "",
  category: "concert",
  date_time: "",
  ticket_price: "",
  seats_available: ""
};

function toLocalDateTimeInput(isoString) {
  const date = new Date(isoString);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export default function AdminPanel({ events, onCreate, onUpdate, onDelete, onAddSeats }) {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [seatInputs, setSeatInputs] = useState({});

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function startEdit(event) {
    setEditingId(event.id);
    setForm({
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date_time: toLocalDateTimeInput(event.date_time),
      ticket_price: String(event.ticket_price),
      seats_available: String(event.seats_available)
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      ...form,
      date_time: new Date(form.date_time).toISOString(),
      ticket_price: Number(form.ticket_price),
      seats_available: Number(form.seats_available)
    };

    const success = editingId ? await onUpdate(editingId, payload) : await onCreate(payload);
    if (success) {
      cancelEdit();
    }
  }

  async function handleAddSeatsSubmit(eventId) {
    const seats = seatInputs[eventId];
    if (!seats) {
      return;
    }
    const success = await onAddSeats(eventId, seats);
    if (success) {
      setSeatInputs({ ...seatInputs, [eventId]: "" });
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            {editingId ? "Edit Event" : "Create New Event"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="text-sm text-slate-500 hover:text-slate-800"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Event Code</label>
            <input
              type="text"
              name="event_code"
              required
              value={form.event_code}
              onChange={handleChange}
              placeholder="EVT-201"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Event Name</label>
            <input
              type="text"
              name="name"
              required
              value={form.name}
              onChange={handleChange}
              placeholder="Summer Music Fest"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Venue</label>
            <input
              type="text"
              name="venue"
              required
              value={form.venue}
              onChange={handleChange}
              placeholder="Central Arena"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Date & Time</label>
            <input
              type="datetime-local"
              name="date_time"
              required
              value={form.date_time}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Price ($)</label>
              <input
                type="number"
                name="ticket_price"
                required
                min="0"
                step="0.01"
                value={form.ticket_price}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Seats</label>
              <input
                type="number"
                name="seats_available"
                required
                min="0"
                value={form.seats_available}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="mt-5">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition"
          >
            {editingId ? "Update Event" : "Add Event"}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-900">Manage Events</h2>
        </div>

        {events.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No events found.</p>
        ) : (
          <div className="divide-y divide-slate-200">
            {events.map((event) => (
              <div
                key={event.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-400">{event.event_code}</span>
                    <span className="text-xs uppercase font-semibold text-indigo-600">
                      {event.category}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900">{event.name}</h3>
                  <p className="text-sm text-slate-600">
                    {event.venue} &middot; {new Date(event.date_time).toLocaleString()} &middot; $
                    {event.ticket_price.toFixed(2)} &middot; {event.seats_available} seats
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="1"
                      placeholder="+Seats"
                      value={seatInputs[event.id] || ""}
                      onChange={(e) =>
                        setSeatInputs({ ...seatInputs, [event.id]: e.target.value })
                      }
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSeatsSubmit(event.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition"
                    >
                      Add Seats
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => startEdit(event)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-100 transition"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(event.id)}
                    className="px-3 py-1.5 rounded-lg border border-red-300 text-red-600 text-sm font-medium hover:bg-red-50 transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
