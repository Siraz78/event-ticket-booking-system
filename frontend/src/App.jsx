import { useEffect, useState } from "react";
import { api } from "./services/api";
import Navbar from "./components/Navbar";
import AuthForm from "./components/AuthForm";
import SearchBar from "./components/SearchBar";
import EventCard from "./components/EventCard";
import MyBookings from "./components/MyBookings";
import AdminPanel from "./components/AdminPanel";

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });
  const [activeTab, setActiveTab] = useState("events");
  const [events, setEvents] = useState([]);
  const [adminEvents, setAdminEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [banner, setBanner] = useState(null);
  const [loading, setLoading] = useState(false);

  function showMessage(type, text) {
    setBanner({ type, text });
    setTimeout(() => {
      setBanner(null);
    }, 4000);
  }

  async function loadEvents() {
    setLoading(true);
    try {
      const data = await api.getEvents();
      setEvents(data.events);
    } catch (err) {
      showMessage("error", err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadAdminEvents() {
    if (!user || user.role !== "admin") {
      return;
    }
    try {
      const data = await api.getEvents(true);
      setAdminEvents(data.events);
    } catch (err) {
      showMessage("error", err.message);
    }
  }

  async function loadBookings() {
    try {
      const data = await api.getMyBookings();
      setBookings(data.bookings);
    } catch (err) {
      showMessage("error", err.message);
    }
  }

  useEffect(() => {
    if (!user) {
      return;
    }
    loadEvents();
    loadBookings();
    if (user.role === "admin") {
      loadAdminEvents();
    }
  }, [user]);

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setEvents([]);
    setAdminEvents([]);
    setBookings([]);
    setActiveTab("events");
  }

  async function handleSearch(filters) {
    setLoading(true);
    try {
      const data = await api.searchEvents(filters);
      setEvents(data.events);
    } catch (err) {
      showMessage("error", err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleBook(eventId, tickets) {
    try {
      await api.bookTickets(eventId, tickets);
      showMessage("success", "Tickets booked successfully!");
      await loadEvents();
      await loadBookings();
      if (user.role === "admin") {
        await loadAdminEvents();
      }
    } catch (err) {
      showMessage("error", err.message);
    }
  }

  async function handleCancelBooking(bookingId) {
    try {
      await api.cancelBooking(bookingId);
      showMessage("success", "Booking cancelled and seats returned.");
      await loadEvents();
      await loadBookings();
      if (user.role === "admin") {
        await loadAdminEvents();
      }
    } catch (err) {
      showMessage("error", err.message);
    }
  }

  async function handleCreateEvent(payload) {
    try {
      await api.createEvent(payload);
      showMessage("success", "Event created successfully.");
      await loadEvents();
      await loadAdminEvents();
      return true;
    } catch (err) {
      showMessage("error", err.message);
      return false;
    }
  }

  async function handleUpdateEvent(id, payload) {
    try {
      await api.updateEvent(id, payload);
      showMessage("success", "Event updated successfully.");
      await loadEvents();
      await loadAdminEvents();
      return true;
    } catch (err) {
      showMessage("error", err.message);
      return false;
    }
  }

  async function handleDeleteEvent(id) {
    try {
      await api.deleteEvent(id);
      showMessage("success", "Event deleted successfully.");
      await loadEvents();
      await loadAdminEvents();
    } catch (err) {
      showMessage("error", err.message);
    }
  }

  async function handleAddSeats(id, seats) {
    try {
      await api.addSeats(id, seats);
      showMessage("success", "Seats added successfully.");
      await loadEvents();
      await loadAdminEvents();
      return true;
    } catch (err) {
      showMessage("error", err.message);
      return false;
    }
  }

  if (!user) {
    return <AuthForm onAuthSuccess={setUser} />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogout={handleLogout}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {banner && (
          <div
            className={`mb-6 p-4 rounded-xl border text-sm font-medium ${
              banner.type === "error"
                ? "bg-red-50 border-red-200 text-red-700"
                : "bg-emerald-50 border-emerald-200 text-emerald-700"
            }`}
          >
            {banner.text}
          </div>
        )}

        {activeTab === "events" && (
          <section>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Upcoming Events</h2>
              <p className="text-sm text-slate-500 mt-1">
                Browse, filter, and book tickets for live upcoming events
              </p>
            </div>

            <SearchBar onSearch={handleSearch} onReset={loadEvents} />

            {loading ? (
              <div className="text-center py-12 text-slate-500">Loading events...</div>
            ) : events.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                <p className="text-slate-600 font-medium">No upcoming events match your search.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {events.map((event) => (
                  <EventCard key={event.id} event={event} onBook={handleBook} />
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "bookings" && (
          <section>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">My Bookings</h2>
              <p className="text-sm text-slate-500 mt-1">
                View your ticket history and manage upcoming reservations
              </p>
            </div>
            <MyBookings bookings={bookings} onCancel={handleCancelBooking} />
          </section>
        )}

        {activeTab === "admin" && user.role === "admin" && (
          <section>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Admin Event Management</h2>
              <p className="text-sm text-slate-500 mt-1">
                Create, update, delete events, and allocate additional seats
              </p>
            </div>
            <AdminPanel
              events={adminEvents}
              onCreate={handleCreateEvent}
              onUpdate={handleUpdateEvent}
              onDelete={handleDeleteEvent}
              onAddSeats={handleAddSeats}
            />
          </section>
        )}
      </main>
    </div>
  );
}
