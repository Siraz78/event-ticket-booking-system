import { useState } from "react";

const categoryStyles = {
  concert: "bg-purple-100 text-purple-700",
  conference: "bg-blue-100 text-blue-700",
  sports: "bg-emerald-100 text-emerald-700",
  theatre: "bg-amber-100 text-amber-700",
  other: "bg-slate-100 text-slate-700"
};

export default function EventCard({ event, onBook }) {
  const [tickets, setTickets] = useState(1);
  const [booking, setBooking] = useState(false);

  const hasStarted = new Date(event.date_time) <= new Date();
  const isSoldOut = event.seats_available <= 0;
  const isDisabled = hasStarted || isSoldOut || booking;

  const badgeClass = categoryStyles[event.category] || categoryStyles.other;

  async function handleBook() {
    setBooking(true);
    try {
      await onBook(event.id, tickets);
      setTickets(1);
    } finally {
      setBooking(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${badgeClass}`}>
            {event.category}
          </span>
          <span className="text-xs font-mono text-slate-400">{event.event_code}</span>
        </div>

        <h3 className="text-lg font-bold text-slate-900 mb-1">{event.name}</h3>
        <p className="text-sm text-slate-600 mb-3">{event.venue}</p>

        <div className="space-y-1.5 text-sm text-slate-600 mb-4">
          <div className="flex justify-between">
            <span className="text-slate-400">Date</span>
            <span className="font-medium text-slate-700">
              {new Date(event.date_time).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Price</span>
            <span className="font-semibold text-slate-900">${event.ticket_price.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Seats Available</span>
            <span
              className={`font-semibold ${
                isSoldOut ? "text-red-600" : "text-emerald-600"
              }`}
            >
              {isSoldOut ? "Sold Out" : event.seats_available}
            </span>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
        <input
          type="number"
          min="1"
          max={Math.max(1, event.seats_available)}
          value={tickets}
          disabled={isDisabled}
          onChange={(e) => setTickets(e.target.value)}
          className="w-20 px-2.5 py-2 rounded-lg border border-slate-300 text-sm text-center disabled:bg-slate-100"
        />
        <button
          type="button"
          disabled={isDisabled}
          onClick={handleBook}
          className="flex-1 py-2 px-4 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
        >
          {hasStarted ? "Started" : isSoldOut ? "Sold Out" : booking ? "Booking..." : "Book"}
        </button>
      </div>
    </div>
  );
}
