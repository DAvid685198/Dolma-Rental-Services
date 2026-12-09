
import { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  Bike,
  RotateCcw,
  LogOut,
  Menu,
  X,
  Phone,
  Mail,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { useNavigate, useLocation } from "react-router-dom";
import "./AdminRentedBikes.css";

const API_URL = "http://localhost:5001/api";

function AdminRentedBikes() {
  const navigate = useNavigate();
  const location = useLocation();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [returningId, setReturningId] = useState(null);

  const token = localStorage.getItem("adminToken");

  const fetchRentedBikes = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/bookings`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch rented bikes.");
      }

      const acceptedBookings = (data.bookings || []).filter(
        (booking) => booking.bookingStatus === "Accepted"
      );

      setBookings(acceptedBookings);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      navigate("/admin/login");
      return;
    }

    fetchRentedBikes();
  }, [token, navigate, fetchRentedBikes]);

  const handleReturnConfirmation = async (bookingId) => {
    const confirmed = window.confirm(
      "Are you sure the bike has been returned by the customer?"
    );

    if (!confirmed) return;

    try {
      setReturningId(bookingId);
      setMessage("");
      setError("");

      const response = await fetch(
        `${API_URL}/bookings/${bookingId}/return`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to confirm bike return.");
      }

      setBookings((previousBookings) =>
        previousBookings.filter((booking) => booking._id !== bookingId)
      );

      setMessage("Bike return confirmed successfully!");
    } catch (err) {
      setError(err.message || "Failed to confirm bike return.");
    } finally {
      setReturningId(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    navigate("/admin/login");
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getDaysRemaining = (endDate) => {
    const today = new Date();
    const returnDate = new Date(endDate);

    today.setHours(0, 0, 0, 0);
    returnDate.setHours(0, 0, 0, 0);

    return Math.ceil(
      (returnDate - today) / (1000 * 60 * 60 * 24)
    );
  };

  const getRentalStatus = (endDate) => {
    const daysRemaining = getDaysRemaining(endDate);

    if (daysRemaining < 0) {
      return {
        label: `Overdue by ${Math.abs(daysRemaining)} day(s)`,
        type: "overdue",
      };
    }

    if (daysRemaining === 0) {
      return {
        label: "Return due today",
        type: "due",
      };
    }

    return {
      label: `${daysRemaining} day(s) remaining`,
      type: "active",
    };
  };

  const activeRentals = bookings.length;
  const overdueRentals = bookings.filter(
    (booking) => getDaysRemaining(booking.endDate) < 0
  ).length;

  return (
    <div className="admin-rented-layout">
      {/* SIDEBAR */}
      <aside
        className={`rented-sidebar ${
          mobileMenuOpen ? "active" : ""
        }`}
      >
        <div className="rented-sidebar-header">
          <h2>Dolma Rental</h2>

          <button
            className="rented-mobile-close"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={22} />
          </button>
        </div>

        <nav className="rented-sidebar-nav">
          <button
            className="rented-nav-item"
            onClick={() => navigate("/admin/dashboard")}
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </button>

          <button
            className="rented-nav-item"
            onClick={() => navigate("/admin/bookings")}
          >
            <CalendarDays size={19} />
            <span>Booking Approval</span>
          </button>

          <button
            className="rented-nav-item"
            onClick={() => navigate("/admin/bikes")}
          >
            <Bike size={19} />
            <span>Bikes</span>
          </button>

          <button
            className="rented-nav-item active"
            onClick={() => navigate("/admin/rented-bikes")}
          >
            <RotateCcw size={19} />
            <span>Rented Bikes</span>
          </button>
        </nav>

        <button className="rented-logout" onClick={handleLogout}>
          <LogOut size={19} />
          <span>Logout</span>
        </button>
      </aside>

      {/* MOBILE OVERLAY */}
      {mobileMenuOpen && (
        <div
          className="rented-sidebar-overlay"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}
      <main className="rented-main">
        <header className="rented-topbar">
          <button
            className="rented-mobile-menu"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={23} />
          </button>

          <div>
            <h1>Rented Bikes</h1>
            <p>Track active rentals and customer returns.</p>
          </div>

          <button
            className="rented-refresh-btn"
            onClick={fetchRentedBikes}
            disabled={loading}
          >
            <RefreshCw size={17} />
            <span>Refresh</span>
          </button>
        </header>

        {/* SUMMARY */}
        <section className="rented-summary">
          <div className="rented-summary-card">
            <div className="rented-summary-icon">
              <Bike size={22} />
            </div>
            <div>
              <p>Currently Rented</p>
              <h2>{activeRentals}</h2>
            </div>
          </div>

          <div className="rented-summary-card">
            <div className="rented-summary-icon overdue-icon">
              <AlertCircle size={22} />
            </div>
            <div>
              <p>Overdue Returns</p>
              <h2>{overdueRentals}</h2>
            </div>
          </div>
        </section>

        {/* NOTIFICATIONS */}
        {message && (
          <div className="rented-alert success">
            <CheckCircle size={18} />
            {message}
            <button onClick={() => setMessage("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {error && (
          <div className="rented-alert error">
            <AlertCircle size={18} />
            {error}
            <button onClick={() => setError("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {/* RENTED BIKE LIST */}
        <section className="rented-list-section">
          <div className="rented-section-heading">
            <div>
              <h2>Active Rental List</h2>
              <p>Bookings accepted by the admin.</p>
            </div>
            <span className="rented-count">
              {activeRentals} Active
            </span>
          </div>

          {loading ? (
            <div className="rented-empty">
              <RefreshCw className="rented-loading-icon" size={28} />
              <p>Loading rented bikes...</p>
            </div>
          ) : bookings.length === 0 ? (
            <div className="rented-empty">
              <Bike size={38} />
              <h3>No active rentals</h3>
              <p>
                Accepted bookings will appear here when customers rent bikes.
              </p>
            </div>
          ) : (
            <div className="rented-booking-list">
              {bookings.map((booking) => {
                const status = getRentalStatus(booking.endDate);
                const isOverdue = status.type === "overdue";
                const returnDue =
                  getDaysRemaining(booking.endDate) <= 0;

                return (
                  <article
                    className="rented-booking-card"
                    key={booking._id}
                  >
                    <div className="rented-card-top">
                      <div>
                        <h3>
                          {booking.bike?.name || "Bike information unavailable"}
                        </h3>
                        <p className="rented-bike-category">
                          {booking.bike?.category || "Rental"}
                        </p>
                      </div>

                      <span className={`rented-status ${status.type}`}>
                        {isOverdue && <AlertCircle size={14} />}
                        {!isOverdue && <Clock size={14} />}
                        {status.label}
                      </span>
                    </div>

                    <div className="rented-card-details">
                      <div className="rented-detail">
                        <span>Customer</span>
                        <strong>{booking.customerName}</strong>
                      </div>

                      <div className="rented-detail">
                        <span>Phone</span>
                        <strong>
                          <Phone size={14} />
                          {booking.customerPhone}
                        </strong>
                      </div>

                      <div className="rented-detail">
                        <span>Email</span>
                        <strong className="rented-email">
                          <Mail size={14} />
                          {booking.customerEmail}
                        </strong>
                      </div>

                      <div className="rented-detail">
                        <span>Bike Taken Date</span>
                        <strong>{formatDate(booking.startDate)}</strong>
                      </div>

                      <div className="rented-detail">
                        <span>Expected Return Date</span>
                        <strong>{formatDate(booking.endDate)}</strong>
                      </div>

                      <div className="rented-detail">
                        <span>Planned Rental Duration</span>
                        <strong>
                          {booking.rentalDays} day(s)
                        </strong>
                      </div>
                    </div>

                    {returnDue ? (
                      <div
                        className={`rented-return-panel ${
                          isOverdue ? "overdue-panel" : ""
                        }`}
                      >
                        <div>
                          <h4>
                            {isOverdue
                              ? "This bike is overdue!"
                              : "Did the bike return?"}
                          </h4>
                          <p>
                            Has the customer returned this bike?
                          </p>
                        </div>

                        <div className="rented-return-actions">
                          <button
                            className="rented-return-yes"
                            onClick={() =>
                              handleReturnConfirmation(booking._id)
                            }
                            disabled={returningId === booking._id}
                          >
                            <CheckCircle size={16} />
                            {returningId === booking._id
                              ? "Processing..."
                              : "Yes, Returned"}
                          </button>

                          <button
                            className="rented-return-no"
                            onClick={() =>
                              setMessage(
                                `${booking.customerName}'s bike is still marked as rented.`
                              )
                            }
                          >
                            No, Not Yet
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="rented-upcoming-note">
                        <Clock size={16} />
                        Return confirmation will be available on the expected
                        return date.
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminRentedBikes;
