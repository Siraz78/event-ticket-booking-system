const { getDatabase } = require("../config/database");

function parsePositiveNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function parseNonNegativeInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 ? num : null;
}

function createEvent(req, res) {
  const { event_code, name, venue, category, date_time, ticket_price, seats_available } = req.body;

  if (!event_code || !String(event_code).trim()) {
    return res.status(400).json({ error: "Event code is required" });
  }
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: "Event name is required" });
  }
  if (!venue || !String(venue).trim()) {
    return res.status(400).json({ error: "Venue is required" });
  }
  if (!category || !String(category).trim()) {
    return res.status(400).json({ error: "Category is required" });
  }

  const parsedDate = new Date(date_time);
  if (!date_time || Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ error: "A valid event date and time is required" });
  }

  const parsedPrice = parsePositiveNumber(ticket_price);
  if (parsedPrice === null) {
    return res.status(400).json({ error: "Ticket price must be a non-negative number" });
  }

  const parsedSeats = parseNonNegativeInt(seats_available);
  if (parsedSeats === null) {
    return res.status(400).json({ error: "Seats available must be a non-negative whole number" });
  }

  const normalizedCode = String(event_code).trim().toUpperCase();
  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM events WHERE event_code = ?").get(normalizedCode);
  if (existing) {
    return res.status(409).json({ error: "An event with this event code already exists" });
  }

  const normalizedDate = parsedDate.toISOString();
  const result = db
    .prepare(
      `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      normalizedCode,
      String(name).trim(),
      String(venue).trim(),
      String(category).trim().toLowerCase(),
      normalizedDate,
      parsedPrice,
      parsedSeats
    );

  const event = db.prepare("SELECT * FROM events WHERE id = ?").get(Number(result.lastInsertRowid));
  return res.status(201).json({ event });
}

function getUpcomingEvents(req, res) {
  const db = getDatabase();
  const includePast = req.query.includePast === "true" && req.user && req.user.role === "admin";
  const nowIso = new Date().toISOString();

  const events = includePast
    ? db.prepare("SELECT * FROM events ORDER BY date_time ASC").all()
    : db.prepare("SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC").all(nowIso);

  return res.status(200).json({ events });
}

function searchEvents(req, res) {
  const { name, venue, category, startDate, endDate, minPrice, maxPrice } = req.query;
  const conditions = ["date_time > ?"];
  const params = [new Date().toISOString()];

  if (name && String(name).trim()) {
    conditions.push("LOWER(name) LIKE ?");
    params.push(`%${String(name).trim().toLowerCase()}%`);
  }

  if (venue && String(venue).trim()) {
    conditions.push("LOWER(venue) LIKE ?");
    params.push(`%${String(venue).trim().toLowerCase()}%`);
  }

  if (category && String(category).trim()) {
    conditions.push("LOWER(category) = ?");
    params.push(String(category).trim().toLowerCase());
  }

  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) {
      conditions.push("date_time >= ?");
      params.push(start.toISOString());
    }
  }

  if (endDate) {
    const end = new Date(endDate);
    if (!Number.isNaN(end.getTime())) {
      conditions.push("date_time <= ?");
      params.push(end.toISOString());
    }
  }

  if (minPrice !== undefined && minPrice !== "") {
    const min = Number(minPrice);
    if (Number.isFinite(min)) {
      conditions.push("ticket_price >= ?");
      params.push(min);
    }
  }

  if (maxPrice !== undefined && maxPrice !== "") {
    const max = Number(maxPrice);
    if (Number.isFinite(max)) {
      conditions.push("ticket_price <= ?");
      params.push(max);
    }
  }

  const sql = `SELECT * FROM events WHERE ${conditions.join(" AND ")} ORDER BY date_time ASC`;
  const db = getDatabase();
  const events = db.prepare(sql).all(...params);
  return res.status(200).json({ events });
}

function updateEvent(req, res) {
  const eventId = Number(req.params.id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ error: "Invalid event ID" });
  }

  const db = getDatabase();
  const existing = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId);
  if (!existing) {
    return res.status(404).json({ error: "Event not found" });
  }

  const nextCode = req.body.event_code !== undefined
    ? String(req.body.event_code).trim().toUpperCase()
    : existing.event_code;

  if (!nextCode) {
    return res.status(400).json({ error: "Event code cannot be empty" });
  }

  if (nextCode !== existing.event_code) {
    const duplicate = db
      .prepare("SELECT id FROM events WHERE event_code = ? AND id != ?")
      .get(nextCode, eventId);
    if (duplicate) {
      return res.status(409).json({ error: "An event with this event code already exists" });
    }
  }

  const nextName = req.body.name !== undefined ? String(req.body.name).trim() : existing.name;
  const nextVenue = req.body.venue !== undefined ? String(req.body.venue).trim() : existing.venue;
  const nextCategory = req.body.category !== undefined
    ? String(req.body.category).trim().toLowerCase()
    : existing.category;

  if (!nextName || !nextVenue || !nextCategory) {
    return res.status(400).json({ error: "Name, venue, and category cannot be empty" });
  }

  let nextDateTime = existing.date_time;
  if (req.body.date_time !== undefined) {
    const parsedDate = new Date(req.body.date_time);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ error: "Invalid event date and time" });
    }
    nextDateTime = parsedDate.toISOString();
  }

  let nextPrice = existing.ticket_price;
  if (req.body.ticket_price !== undefined) {
    const parsedPrice = parsePositiveNumber(req.body.ticket_price);
    if (parsedPrice === null) {
      return res.status(400).json({ error: "Ticket price must be a non-negative number" });
    }
    nextPrice = parsedPrice;
  }

  let nextSeats = existing.seats_available;
  if (req.body.seats_available !== undefined) {
    const parsedSeats = parseNonNegativeInt(req.body.seats_available);
    if (parsedSeats === null) {
      return res.status(400).json({ error: "Seats available must be a non-negative whole number" });
    }
    nextSeats = parsedSeats;
  }

  db.prepare(
    `UPDATE events
     SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?, ticket_price = ?, seats_available = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(nextCode, nextName, nextVenue, nextCategory, nextDateTime, nextPrice, nextSeats, eventId);

  const updatedEvent = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId);
  return res.status(200).json({ event: updatedEvent });
}

function deleteEvent(req, res) {
  const eventId = Number(req.params.id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ error: "Invalid event ID" });
  }

  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM events WHERE id = ?").get(eventId);
  if (!existing) {
    return res.status(404).json({ error: "Event not found" });
  }

  db.prepare("DELETE FROM events WHERE id = ?").run(eventId);
  return res.status(200).json({ message: "Event deleted successfully" });
}

module.exports = {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent
};
