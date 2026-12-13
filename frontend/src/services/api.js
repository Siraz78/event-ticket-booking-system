const API_BASE = import.meta.env.VITE_API_URL || "";

async function request(path, options = {}) {
  const token = localStorage.getItem("token");
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Something went wrong");
  }
  return data;
}

export const api = {
  register(payload) {
    return request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  login(payload) {
    return request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  getEvents(includePast = false) {
    const query = includePast ? "?includePast=true" : "";
    return request(`/api/events${query}`);
  },
  searchEvents(filters) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== "" && value !== undefined && value !== null) {
        params.append(key, value);
      }
    });
    const queryString = params.toString();
    return request(queryString ? `/api/events/search?${queryString}` : "/api/events");
  },
  createEvent(payload) {
    return request("/api/events", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  updateEvent(id, payload) {
    return request(`/api/events/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
  },
  deleteEvent(id) {
    return request(`/api/events/${id}`, {
      method: "DELETE"
    });
  },
  addSeats(id, seats) {
    return request(`/api/events/${id}/add-seats`, {
      method: "POST",
      body: JSON.stringify({ seats: Number(seats) })
    });
  },
  bookTickets(id, tickets) {
    return request(`/api/events/${id}/book`, {
      method: "POST",
      body: JSON.stringify({ tickets: Number(tickets) })
    });
  },
  getMyBookings() {
    return request("/api/bookings/me");
  },
  cancelBooking(id) {
    return request(`/api/bookings/${id}/cancel`, {
      method: "POST"
    });
  }
};
