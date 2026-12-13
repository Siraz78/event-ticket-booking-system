export default function Navbar({ user, activeTab, onTabChange, onLogout }) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center shadow-sm">
            EH
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">EventHub</h1>
            <p className="text-xs text-slate-500 hidden sm:block">Ticket Booking System</p>
          </div>
        </div>

        <nav className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => onTabChange("events")}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === "events"
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Events
          </button>
          <button
            type="button"
            onClick={() => onTabChange("bookings")}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === "bookings"
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            My Bookings
          </button>
          {user.role === "admin" && (
            <button
              type="button"
              onClick={() => onTabChange("admin")}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === "admin"
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Admin Panel
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-sm font-medium text-slate-800">{user.name}</span>
            <span className="text-xs uppercase tracking-wide text-indigo-600 font-semibold">
              {user.role}
            </span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
