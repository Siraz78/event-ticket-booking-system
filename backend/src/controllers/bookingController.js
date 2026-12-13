const { getDatabase } = require("../config/database");
const { parsePositiveInt } = require("../utils/validators");

function bookTickets(req, res) {
  const eventId = parsePositiveInt(req.params.id);
  if (!eventId) {
    return res.status(400).json({ error: "Invalid event ID" });
  }

  const rawTickets = req.body.tickets;
  if (typeof rawTickets === "boolean") {
    return res.status(400).json({ error: "Tickets must be a whole number of at least 1" });
  }
  const tickets = parsePositiveInt(rawTickets);
  if (!tickets) {
    return res.status(400).json({ error: "Tickets must be a whole number of at least 1" });
  }

  const db = getDatabase();
  const event = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId);
  if (!event) {
    return res.status(404).json({ error: "Event not found" });
  }

  if (new Date(event.date_time) <= new Date()) {
    return res.status(400).json({ error: "Cannot book tickets for a past event" });
  }

  if (tickets > event.seats_available) {
    return res.status(400).json({ error: "Requested tickets exceed seats available" });
  }

  const totalPrice = Math.round(event.ticket_price * tickets * 100) / 100;
  const bookingDate = new Date().toISOString();

  db.exec("BEGIN");
  try {
    const updateResult = db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available - ?, updated_at = datetime('now')
         WHERE id = ? AND seats_available >= ?`
      )
      .run(tickets, eventId, tickets);

    if (updateResult.changes === 0) {
      db.exec("ROLLBACK");
      return res.status(400).json({ error: "Requested tickets exceed seats available" });
    }

    const insertResult = db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booking_date, status)
         VALUES (?, ?, ?, ?, ?, 'confirmed')`
      )
      .run(req.user.id, eventId, tickets, totalPrice, bookingDate);

    db.exec("COMMIT");

    const booking = db
      .prepare("SELECT * FROM bookings WHERE id = ?")
      .get(Number(insertResult.lastInsertRowid));
    return res.status(201).json({ booking });
  } catch (err) {
    db.exec("ROLLBACK");
    return res.status(500).json({ error: "Failed to complete booking" });
  }
}

function addSeats(req, res) {
  const eventId = parsePositiveInt(req.params.id);
  if (!eventId) {
    return res.status(400).json({ error: "Invalid event ID" });
  }

  const rawSeats = req.body.seats;
  if (typeof rawSeats === "boolean") {
    return res.status(400).json({ error: "Seats must be a whole number of at least 1" });
  }
  const seats = parsePositiveInt(rawSeats);
  if (!seats) {
    return res.status(400).json({ error: "Seats must be a whole number of at least 1" });
  }

  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM events WHERE id = ?").get(eventId);
  if (!existing) {
    return res.status(404).json({ error: "Event not found" });
  }

  db.prepare(
    `UPDATE events
     SET seats_available = seats_available + ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(seats, eventId);

  const event = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId);
  return res.status(200).json({ event });
}

function getMyBookings(req, res) {
  const db = getDatabase();
  const bookings = db
    .prepare(
      `SELECT
        b.id,
        b.user_id,
        b.event_id,
        b.tickets,
        b.total_price,
        b.booking_date,
        b.status,
        e.event_code,
        e.name AS event_name,
        e.venue,
        e.category,
        e.date_time,
        e.ticket_price
      FROM bookings b
      JOIN events e ON b.event_id = e.id
      WHERE b.user_id = ?
      ORDER BY b.id DESC`
    )
    .all(req.user.id);

  return res.status(200).json({ bookings });
}

function cancelBooking(req, res) {
  const bookingId = parsePositiveInt(req.params.id);
  if (!bookingId) {
    return res.status(400).json({ error: "Invalid booking ID" });
  }

  const db = getDatabase();
  const booking = db
    .prepare(
      `SELECT b.*, e.date_time
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       WHERE b.id = ?`
    )
    .get(bookingId);

  if (!booking) {
    return res.status(404).json({ error: "Booking not found" });
  }

  if (booking.user_id !== req.user.id) {
    return res.status(403).json({ error: "You can only cancel your own bookings" });
  }

  if (booking.status === "cancelled") {
    return res.status(400).json({ error: "Booking is already cancelled" });
  }

  if (new Date(booking.date_time) <= new Date()) {
    return res.status(400).json({ error: "Cannot cancel booking after the event has already started" });
  }

  db.exec("BEGIN");
  try {
    db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
    db.prepare(
      `UPDATE events
       SET seats_available = seats_available + ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(booking.tickets, booking.event_id);
    db.exec("COMMIT");

    const updatedBooking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId);
    return res.status(200).json({ booking: updatedBooking });
  } catch (err) {
    db.exec("ROLLBACK");
    return res.status(500).json({ error: "Failed to cancel booking" });
  }
}

module.exports = {
  bookTickets,
  addSeats,
  getMyBookings,
  cancelBooking
};
