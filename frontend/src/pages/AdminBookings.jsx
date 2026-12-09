
import { useEffect, useState } from "react";

import {
  CalendarDays,
  CheckCircle,
  XCircle,
  RefreshCw,
  Bike,
  LayoutDashboard,
  RotateCcw,
  LogOut,
  Clock,
  Image,
  ShieldCheck,
  CreditCard,
} from "lucide-react";

import { useNavigate, useLocation } from "react-router-dom";
import "./AdminBookings.css";

const API_URL = "http://localhost:5001/api/bookings";
const SERVER_URL = "http://localhost:5001";

function AdminBookings() {
  const navigate = useNavigate();
  const location = useLocation();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [notification, setNotification] = useState(null);

  // =====================================
  // FETCH PENDING BOOKINGS
  // =====================================
  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("adminToken");

      if (!token) {
        navigate("/admin/login");
        return;
      }

      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminInfo");
        window.location.replace("/admin/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load bookings."
        );
      }

      setBookings(
        (data.bookings || []).filter(
          (booking) => booking.bookingStatus === "Pending"
        )
      );
    } catch (err) {
      setError(err.message || "Unable to load bookings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  // =====================================
  // AUTO-HIDE NOTIFICATION
  // =====================================
  useEffect(() => {
    if (!notification) return;

    const timer = window.setTimeout(() => {
      setNotification(null);
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [notification]);

  // =====================================
  // VERIFY ESEWA PAYMENT
  // =====================================
  const verifyPayment = async (bookingId) => {
    const confirmed = window.confirm(
      "Have you checked this transaction in your actual eSewa account and confirmed that the payment was received?"
    );

    if (!confirmed) return;

    try {
      setUpdatingId(bookingId);
      setError("");

      const token = localStorage.getItem("adminToken");

      const response = await fetch(
        `${API_URL}/${bookingId}/verify-payment`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminInfo");
        window.location.replace("/admin/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Payment verification failed."
        );
      }

      // UPDATE PAYMENT STATUS LOCALLY
      setBookings((previous) =>
        previous.map((booking) =>
          booking._id === bookingId
            ? {
                ...booking,
                paymentStatus: "Successful",
                paymentVerifiedAt: new Date().toISOString(),
              }
            : booking
        )
      );

      setNotification({
        type: "success",
        message: "eSewa payment verified successfully!",
      });
    } catch (err) {
      setError(err.message || "Unable to verify payment.");
    } finally {
      setUpdatingId(null);
    }
  };

  // =====================================
  // ACCEPT OR REJECT BOOKING
  // =====================================
  const updateBooking = async (bookingId, action) => {
    const booking = bookings.find(
      (item) => item._id === bookingId
    );

    if (!booking) return;

    // PREVENT ACCEPTING UNVERIFIED ESEWA BOOKINGS
    if (
      action === "accept" &&
      booking.paymentMethod === "eSewa" &&
      booking.paymentStatus !== "Successful"
    ) {
      setError(
        "Please verify the eSewa payment before accepting this booking."
      );
      return;
    }

    const actionLabel =
      action === "accept" ? "accepted" : "rejected";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this booking?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(bookingId);
      setError("");

      const token = localStorage.getItem("adminToken");

      const response = await fetch(
        `${API_URL}/${bookingId}/${action}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminInfo");
        window.location.replace("/admin/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Booking update failed."
        );
      }

      setBookings((previous) =>
        previous.filter((item) => item._id !== bookingId)
      );

      setNotification({
        type: action === "accept" ? "success" : "rejected",
        message:
          data.message ||
          `Booking ${actionLabel} successfully!`,
      });
    } catch (err) {
      setError(err.message || "Unable to update booking.");
    } finally {
      setUpdatingId(null);
    }
  };

  // =====================================
  // LOGOUT
  // =====================================
  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminInfo");
    navigate("/admin/login");
  };

  // =====================================
  // FORMAT DATE
  // =====================================
  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "N/A";

    return parsedDate.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // =====================================
  // FORMAT DATE AND TIME
  // =====================================
  const formatDateTime = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "N/A";

    return parsedDate.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // =====================================
  // GET PAYMENT SCREENSHOT URL
  // =====================================
  const getScreenshotUrl = (screenshot) => {
    if (!screenshot) return null;

    const imagePath =
      typeof screenshot === "string"
        ? screenshot
        : screenshot.url;

    if (!imagePath) return null;

    if (imagePath.startsWith("http")) {
      return imagePath;
    }

    return `${SERVER_URL}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
  };

  // =====================================
  // ADMIN SIDEBAR
  // =====================================
  const menuItems = [
    {
      name: "Dashboard",
      icon: LayoutDashboard,
      path: "/admin/dashboard",
    },
    {
      name: "Booking Approval",
      icon: CalendarDays,
      path: "/admin/bookings",
    },
    {
      name: "Bikes",
      icon: Bike,
      path: "/admin/bikes",
    },
    {
      name: "Rented Bikes",
      icon: RotateCcw,
      path: "/admin/rented-bikes",
    },
  ];

  return (
    <div className="admin-bookings-layout">

      {/* NOTIFICATION */}
      {notification && (
        <div
          style={{
            position: "fixed",
            top: "25px",
            right: "25px",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "16px 22px",
            borderRadius: "10px",
            background: "#ffffff",
            color:
              notification.type === "success"
                ? "#16834a"
                : "#c0392b",
            boxShadow: "0 5px 25px rgba(0,0,0,0.15)",
            borderLeft: `5px solid ${
              notification.type === "success"
                ? "#16834a"
                : "#c0392b"
            }`,
            maxWidth: "380px",
          }}
        >
          {notification.type === "success" ? (
            <CheckCircle size={23} />
          ) : (
            <XCircle size={23} />
          )}

          <strong>{notification.message}</strong>
        </div>
      )}

      {/* SIDEBAR */}
      <aside className="bookings-sidebar">
        <div className="bookings-sidebar-brand">
          <Bike size={28} />

          <div>
            <h2>Dolma Rental</h2>
            <span>Admin Panel</span>
          </div>
        </div>

        <div className="bookings-sidebar-menu">
          <p className="bookings-menu-label">MAIN MENU</p>

          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <button
                key={item.name}
                className={`bookings-sidebar-link ${
                  isActive ? "active" : ""
                }`}
                onClick={() => navigate(item.path)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>

        <button
          className="bookings-sidebar-logout"
          onClick={handleLogout}
        >
          <LogOut size={19} />
          <span>Logout</span>
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-bookings-main">

        {/* HEADER */}
        <div className="bookings-header">
          <div>
            <h1>Booking Approval</h1>
            <p>
              Review customer requests and accept or reject bookings.
            </p>
          </div>

          <button
            className="bookings-refresh"
            onClick={fetchBookings}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {/* PENDING COUNT */}
        <div
          style={{
            background: "#ffffff",
            padding: "20px",
            borderRadius: "12px",
            marginBottom: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
          }}
        >
          <div>
            <p style={{ margin: 0, color: "#777" }}>
              Pending Booking Requests
            </p>

            <h2 style={{ margin: "8px 0 0", fontSize: "28px" }}>
              {bookings.length}
            </h2>
          </div>

          <Clock size={30} color="#d99a25" />
        </div>

        {/* ERROR */}
        {error && (
          <div className="booking-error">
            {error}
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="booking-message">
            Loading booking requests...
          </div>
        ) : bookings.length === 0 ? (
          <div className="booking-message">
            <CheckCircle size={40} />
            <h3>No Pending Requests</h3>
            <p>All booking requests have been processed.</p>
          </div>
        ) : (
          <div className="booking-list">

            {bookings.map((booking) => {
              const isEsewa = booking.paymentMethod === "eSewa";

              const isPaymentVerified =
                booking.paymentStatus === "Successful";

              const screenshotUrl = isEsewa
                ? getScreenshotUrl(booking.paymentScreenshot)
                : null;

              const isUpdating = updatingId === booking._id;

              return (
                <div
                  className="booking-card"
                  key={booking._id}
                >

                  {/* BIKE INFORMATION */}
                  <div className="booking-card-top">
                    <div className="booking-bike-icon">
                      <Bike size={25} />
                    </div>

                    <div className="booking-bike-info">
                      <h3>
                        {booking.bike?.name || "Bike unavailable"}
                      </h3>

                      <p>
                        {booking.bike?.category || "Rental booking"}
                      </p>
                    </div>

                    <span className="booking-status-badge pending">
                      Pending
                    </span>
                  </div>

                  {/* CUSTOMER INFORMATION */}
                  <h4>Customer Information</h4>

                  <div className="booking-customer-info">
                    <div>
                      <span>Customer Name</span>
                      <strong>{booking.customerName}</strong>
                    </div>

                    <div>
                      <span>Email Address</span>
                      <strong>{booking.customerEmail}</strong>
                    </div>

                    <div>
                      <span>Phone Number</span>
                      <strong>{booking.customerPhone}</strong>
                    </div>
                  </div>

                  {/* RENTAL INFORMATION */}
                  <h4>Rental Information</h4>

                  <div className="booking-details-grid">
                    <div>
                      <span>Pickup Date</span>
                      <strong>{formatDate(booking.startDate)}</strong>
                    </div>

                    <div>
                      <span>Return Date</span>
                      <strong>{formatDate(booking.endDate)}</strong>
                    </div>

                    <div>
                      <span>Rental Duration</span>
                      <strong>{booking.rentalDays} days</strong>
                    </div>

                    <div>
                      <span>Total Amount</span>
                      <strong>
                        NPR{" "}
                        {Number(booking.totalPrice).toLocaleString("en-IN")}
                      </strong>
                    </div>

                    <div>
                      <span>Payment Method</span>
                      <strong>{booking.paymentMethod || "N/A"}</strong>
                    </div>

                    <div>
                      <span>Payment Status</span>
                      <strong>{booking.paymentStatus || "Pending"}</strong>
                    </div>
                  </div>

                  {/* BOOKING REQUEST TIME */}
                  <div
                    style={{
                      marginTop: "20px",
                      padding: "13px",
                      background: "#f7f8fa",
                      borderRadius: "8px",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <CalendarDays size={18} />

                    <div>
                      <span
                        style={{
                          display: "block",
                          color: "#777",
                          fontSize: "12px",
                        }}
                      >
                        Booking Request Date & Time
                      </span>

                      <strong>
                        {formatDateTime(booking.createdAt)}
                      </strong>
                    </div>
                  </div>

                  {/* ESEWA PAYMENT VERIFICATION ONLY */}
                  {isEsewa && (
                    <div
                      style={{
                        marginTop: "22px",
                        padding: "18px",
                        border: "1px solid #e5e5e5",
                        borderRadius: "10px",
                        background: "#fafafa",
                      }}
                    >
                      <h4
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          marginTop: 0,
                        }}
                      >
                        <CreditCard size={19} />
                        eSewa Payment Verification
                      </h4>

                      {/* TRANSACTION ID */}
                      <div style={{ marginBottom: "16px" }}>
                        <span
                          style={{
                            display: "block",
                            color: "#777",
                            fontSize: "13px",
                            marginBottom: "5px",
                          }}
                        >
                          Transaction ID
                        </span>

                        <strong>
                          {booking.transactionId || "Not provided"}
                        </strong>
                      </div>

                      {/* SCREENSHOT */}
                      <div>
                        <span
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "7px",
                            color: "#555",
                            fontWeight: 600,
                            marginBottom: "10px",
                          }}
                        >
                          <Image size={17} />
                          Customer Payment Screenshot
                        </span>

                        {screenshotUrl ? (
                          <a
                            href={screenshotUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <img
                              src={screenshotUrl}
                              alt="eSewa payment screenshot"
                              style={{
                                display: "block",
                                width: "100%",
                                maxWidth: "350px",
                                maxHeight: "260px",
                                objectFit: "contain",
                                background: "#ffffff",
                                border: "1px solid #ddd",
                                borderRadius: "8px",
                                padding: "5px",
                              }}
                            />

                            <span
                              style={{
                                display: "inline-block",
                                marginTop: "8px",
                                fontSize: "13px",
                              }}
                            >
                              View full screenshot
                            </span>
                          </a>
                        ) : (
                          <p style={{ color: "#c0392b" }}>
                            No eSewa screenshot was uploaded.
                          </p>
                        )}
                      </div>

                      {/* VERIFICATION STATUS */}
                      <div
                        style={{
                          marginTop: "16px",
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          color: isPaymentVerified
                            ? "#16834a"
                            : "#b7791f",
                          fontWeight: 600,
                        }}
                      >
                        {isPaymentVerified ? (
                          <>
                            <ShieldCheck size={19} />
                            Payment Verified
                          </>
                        ) : (
                          <>
                            <Clock size={19} />
                            Payment Verification Pending
                          </>
                        )}
                      </div>

                      {booking.paymentVerifiedAt && (
                        <p style={{ fontSize: "12px", color: "#777" }}>
                          Verified on:{" "}
                          {formatDateTime(booking.paymentVerifiedAt)}
                        </p>
                      )}

                      {/* VERIFY BUTTON */}
                      {!isPaymentVerified && (
                        <button
                          type="button"
                          disabled={
                            isUpdating ||
                            !booking.transactionId ||
                            !screenshotUrl
                          }
                          onClick={() =>
                            verifyPayment(booking._id)
                          }
                          style={{
                            marginTop: "15px",
                            width: "100%",
                            padding: "12px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                            border: "none",
                            borderRadius: "7px",
                            background:
                              isUpdating ? "#999" : "#16834a",
                            color: "#ffffff",
                            fontWeight: 600,
                            cursor: isUpdating
                              ? "not-allowed"
                              : "pointer",
                          }}
                        >
                          <ShieldCheck size={18} />

                          {isUpdating
                            ? "Processing..."
                            : "Verify eSewa Payment"}
                        </button>
                      )}
                    </div>
                  )}

                  {/* CASH PAYMENT INFORMATION */}
                  {!isEsewa && (
                    <div
                      style={{
                        marginTop: "20px",
                        padding: "14px",
                        background: "#f7f8fa",
                        borderRadius: "8px",
                      }}
                    >
                      <strong
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <CreditCard size={18} />
                        Cash Payment
                      </strong>

                      <p
                        style={{
                          color: "#777",
                          fontSize: "13px",
                          marginBottom: 0,
                        }}
                      >
                        Confirm the cash payment at the rental shop
                        before accepting this booking.
                      </p>
                    </div>
                  )}

                  {/* ACCEPT / REJECT */}
                  <div className="booking-actions">
                    <button
                      className="booking-accept"
                      disabled={
                        isUpdating ||
                        (isEsewa && !isPaymentVerified)
                      }
                      onClick={() =>
                        updateBooking(booking._id, "accept")
                      }
                      title={
                        isEsewa && !isPaymentVerified
                          ? "Verify eSewa payment before accepting"
                          : ""
                      }
                    >
                      <CheckCircle size={17} />

                      {isUpdating
                        ? "Processing..."
                        : "Accept Booking"}
                    </button>

                    <button
                      className="booking-reject"
                      disabled={isUpdating}
                      onClick={() =>
                        updateBooking(booking._id, "reject")
                      }
                    >
                      <XCircle size={17} />

                      {isUpdating
                        ? "Processing..."
                        : "Reject Booking"}
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminBookings;
