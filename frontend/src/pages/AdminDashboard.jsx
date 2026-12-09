
import { useState, useEffect } from "react";

import {
  LayoutDashboard,
  Bike,
  CalendarDays,
  RotateCcw,
  LogOut,
  Menu,
  X,
  Wallet,
  CheckCircle,
  RefreshCw,
} from "lucide-react";

import { useNavigate, useLocation } from "react-router-dom";
import "./AdminDashboard.css";

function AdminDashboard() {
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [dashboardStats, setDashboardStats] = useState({
    totalRevenue: 0,
    rentedBikes: 0,
    availableBikes: 0,
  });

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminInfo");
    navigate("/admin/login", { replace: true });
  };

  // FETCH DASHBOARD INFORMATION
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("adminToken");

      if (!token) {
        handleLogout();
        return;
      }

      const [bikesResponse, bookingsResponse] = await Promise.all([
        fetch("http://localhost:5001/api/bikes"),

        fetch("http://localhost:5001/api/bookings", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      if (
        bikesResponse.status === 401 ||
        bikesResponse.status === 403 ||
        bookingsResponse.status === 401 ||
        bookingsResponse.status === 403
      ) {
        handleLogout();
        return;
      }

      const bikesData = await bikesResponse.json();
      const bookingsData = await bookingsResponse.json();

      if (!bikesResponse.ok || !bikesData.success) {
        throw new Error("Unable to load bike inventory.");
      }

      if (!bookingsResponse.ok || !bookingsData.success) {
        throw new Error("Unable to load booking information.");
      }

      const bikes = bikesData.bikes || [];
      const bookings = bookingsData.bookings || [];

      // TOTAL BIKE INVENTORY
      const totalBikes = bikes.reduce(
        (total, bike) => total + Number(bike.totalCount || 0),
        0
      );

      // CURRENTLY RENTED BIKES
      const rentedBikes = bookings.filter(
        (booking) => booking.bookingStatus === "Accepted"
      ).length;

      // AVAILABLE BIKES
      const availableBikes = Math.max(
        0,
        totalBikes - rentedBikes
      );

      // NEPALI FISCAL YEAR 2083/84
      const fiscalYearStart = new Date("2026-07-17T00:00:00");
      const fiscalYearEnd = new Date("2027-07-17T00:00:00");

      // REVENUE FROM SUCCESSFUL PAYMENTS IN FY 2083/84
      const totalRevenue = bookings
        .filter((booking) => {
          const bookingDate = new Date(booking.createdAt);

          return (
            booking.paymentStatus === "Successful" &&
            bookingDate >= fiscalYearStart &&
            bookingDate < fiscalYearEnd
          );
        })
        .reduce(
          (total, booking) =>
            total + Number(booking.totalPrice || 0),
          0
        );

      setDashboardStats({
        totalRevenue,
        rentedBikes,
        availableBikes,
      });
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // SIDEBAR MENU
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

  // FORMAT CURRENCY
  const formatCurrency = (amount) =>
    `NPR ${Number(amount || 0).toLocaleString("en-IN")}`;

  return (
    <div className="admin-layout">

      {/* MOBILE MENU BUTTON */}
      <button
        className="admin-mobile-menu"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? <X /> : <Menu />}
      </button>

      {/* SIDEBAR */}
      <aside className={`admin-sidebar ${sidebarOpen ? "active" : ""}`}>
        <div className="admin-brand">
          <Bike size={30} />
          <h2>Dolma Rental</h2>
        </div>

        <p className="admin-menu-label">MAIN MENU</p>

        <nav className="admin-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isSelected = location.pathname === item.path;

            return (
              <button
                key={item.name}
                className={`admin-nav-item ${
                  isSelected ? "selected" : ""
                }`}
                onClick={() => {
                  setSidebarOpen(false);
                  navigate(item.path);
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        {/* LOGOUT */}
        <button className="admin-logout" onClick={handleLogout}>
          <LogOut size={19} />
          <span>Logout</span>
        </button>
      </aside>

      {/* MAIN DASHBOARD */}
      <main className="admin-main">

        <div className="admin-dashboard-heading">
          <div>
            <h1>Dashboard Overview</h1>
            <p>Dolma Rental Service</p>
          </div>

          <button
            className="admin-refresh"
            onClick={fetchDashboardData}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="admin-error">
            {error}
            <button onClick={fetchDashboardData}>
              Try Again
            </button>
          </div>
        )}

        {/* THREE DASHBOARD CARDS */}
        <section className="admin-stats">

          {/* TOTAL REVENUE */}
          <div className="admin-stat-card">
            <div className="stat-icon green">
              <Wallet />
            </div>

            <div>
              <p>Total Revenue</p>
              <h2>
                {loading
                  ? "..."
                  : formatCurrency(dashboardStats.totalRevenue)}
              </h2>
              <span>Fiscal Year 2083/84</span>
            </div>
          </div>

          {/* RENTED BIKES */}
          <div className="admin-stat-card">
            <div className="stat-icon orange">
              <Bike />
            </div>

            <div>
              <p>Rented Bikes</p>
              <h2>
                {loading ? "..." : dashboardStats.rentedBikes}
              </h2>
              <span>Currently rented</span>
            </div>
          </div>

          {/* AVAILABLE BIKES */}
          <div className="admin-stat-card">
            <div className="stat-icon blue">
              <CheckCircle />
            </div>

            <div>
              <p>Available Bikes</p>
              <h2>
                {loading ? "..." : dashboardStats.availableBikes}
              </h2>
              <span>Ready for rental</span>
            </div>
          </div>

        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
