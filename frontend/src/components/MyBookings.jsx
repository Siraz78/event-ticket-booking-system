export default function MyBookings({ bookings, onCancel }) {
  if (bookings.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <p className="text-slate-600 font-medium">You have no bookings yet.</p>
        <p className="text-sm text-slate-400 mt-1">Browse upcoming events to book your first ticket.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const hasStarted = new Date(booking.date_time) <= new Date();
        const canCancel = booking.status === "confirmed" && !hasStarted;

        return (
          <div
            key={booking.id}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono text-slate-400">{booking.event_code}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                    booking.status === "confirmed"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {booking.status}
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">{booking.event_name}</h3>
              <p className="text-sm text-slate-600">
                {booking.venue} &middot; {new Date(booking.date_time).toLocaleString()}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Booked on {new Date(booking.booking_date).toLocaleString()}
              </p>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-6">
              <div className="text-right">
                <p className="text-sm text-slate-600">
                  {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
                </p>
                <p className="text-lg font-bold text-slate-900">
                  ${booking.total_price.toFixed(2)}
                </p>
              </div>

              {canCancel && (
                <button
                  type="button"
                  onClick={() => onCancel(booking.id)}
                  className="px-4 py-2 rounded-lg border border-red-300 text-red-600 text-sm font-medium hover:bg-red-50 transition"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
