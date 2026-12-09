
import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  CalendarDays,
  Bike,
  RotateCcw,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  X,
  RefreshCw,
} from "lucide-react";

import { useNavigate, useLocation } from "react-router-dom";
import "./AdminBookings.css";
import "./AdminBikes.css";

const API_URL = "http://localhost:5001/api/bikes";

const emptyForm = {
  name: "",
  category: "Dirt Bike",
  engine: "",
  transmission: "",
  fuel: "",
  price: "",
  totalCount: 5,
  image: "",
  description: "",
};

function AdminBikes() {
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bikes, setBikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // FETCH BIKES
  const fetchBikes = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load bikes.");
      }

      setBikes(data.bikes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBikes();
  }, []);

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminInfo");
    navigate("/admin/login", { replace: true });
  };

  // ADD BIKE FORM
  const openAddForm = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setShowForm(true);
  };

  // EDIT BIKE FORM
  const openEditForm = (bike) => {
    setEditingId(bike._id);

    setForm({
      name: bike.name || "",
      category: bike.category || "Dirt Bike",
      engine: bike.engine || "",
      transmission: bike.transmission || "",
      fuel: bike.fuel || "",
      price: bike.price ?? "",
      totalCount: bike.totalCount ?? 0,
      image: bike.image || "",
      description: bike.description || "",
    });

    setError("");
    setShowForm(true);
  };

  // CLOSE FORM
  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  };

  // HANDLE INPUT CHANGES
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ADD OR UPDATE BIKE
  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const token = localStorage.getItem("adminToken");

      if (!token) {
        handleLogout();
        return;
      }

      const bikeData = {
        ...form,
        price: Number(form.price),
        totalCount: Number(form.totalCount),
      };

      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bikeData),
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        handleLogout();
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save bike.");
      }

      alert(data.message);

      closeForm();
      await fetchBikes();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // DELETE BIKE
  const handleDelete = async (bike) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${bike.name}?`
    );

    if (!confirmed) return;

    try {
      setError("");

      const token = localStorage.getItem("adminToken");

      if (!token) {
        handleLogout();
        return;
      }

      const response = await fetch(`${API_URL}/${bike._id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        handleLogout();
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete bike.");
      }

      alert(data.message);
      await fetchBikes();
    } catch (err) {
      setError(err.message);
    }
  };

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

  return (
    <div className="admin-bookings-layout">

      {/* MOBILE MENU BUTTON */}
      <button
        className="admin-mobile-menu"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? <X /> : <span>☰</span>}
      </button>

      {/* SIDEBAR */}
      <aside
        className={`bookings-sidebar ${
          sidebarOpen ? "active" : ""
        }`}
      >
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
            const active = location.pathname === item.path;

            return (
              <button
                key={item.name}
                className={`bookings-sidebar-link ${
                  active ? "active" : ""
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
        </div>

        {/* LOGOUT */}
        <button
          className="bookings-sidebar-logout"
          onClick={handleLogout}
        >
          <LogOut size={19} />
          <span>Logout</span>
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-bookings-main admin-bikes-main">

        {/* HEADER */}
        <div className="admin-bikes-header">
          <div>
            <h1>Bike Management</h1>
            <p>Add, update and manage your rental bikes.</p>
          </div>

          <div className="admin-bikes-header-actions">
            <button
              className="admin-bikes-refresh"
              onClick={fetchBikes}
              disabled={loading}
            >
              <RefreshCw size={17} />
              Refresh
            </button>

            <button
              className="admin-bikes-add"
              onClick={openAddForm}
            >
              <Plus size={18} />
              Add New Bike
            </button>
          </div>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="booking-error">{error}</div>
        )}

        {/* BIKE SUMMARY */}
        <div className="admin-bikes-summary">
          <div>
            <span>Total bike models</span>
            <strong>{bikes.length}</strong>
          </div>

          <div>
            <span>Total inventory</span>
            <strong>
              {bikes.reduce(
                (total, bike) =>
                  total + Number(bike.totalCount || 0),
                0
              )}
            </strong>
          </div>

          <div>
            <span>Categories</span>
            <strong>
              {new Set(bikes.map((bike) => bike.category)).size}
            </strong>
          </div>
        </div>

        {/* BIKE LIST */}
        {loading ? (
          <div className="booking-message">
            Loading bikes...
          </div>
        ) : bikes.length === 0 ? (
          <div className="booking-message">
            <Bike size={40} />
            <h3>No bikes found</h3>
            <p>Add your first rental bike.</p>
          </div>
        ) : (
          <div className="admin-bikes-grid">
            {bikes.map((bike) => (
              <div className="admin-bike-card" key={bike._id}>

                <div className="admin-bike-image">
                  <img
                    src={bike.image}
                    alt={bike.name}
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />

                  <span className="admin-bike-category">
                    {bike.category}
                  </span>
                </div>

                <div className="admin-bike-content">
                  <h3>{bike.name}</h3>

                  <p className="admin-bike-description">
                    {bike.description}
                  </p>

                  <div className="admin-bike-specs">
                    <span>Engine: {bike.engine}</span>
                    <span>Transmission: {bike.transmission}</span>
                    <span>Fuel: {bike.fuel}</span>
                  </div>

                  <div className="admin-bike-price-row">
                    <strong>
                      NPR {Number(bike.price).toLocaleString("en-IN")}
                      <small> / day</small>
                    </strong>

                    <span>
                      Inventory: {bike.totalCount} / 5
                    </span>
                  </div>

                  <div className="admin-bike-actions">
                    <button
                      className="admin-bike-edit"
                      onClick={() => openEditForm(bike)}
                    >
                      <Pencil size={16} />
                      Edit
                    </button>

                    <button
                      className="admin-bike-delete"
                      onClick={() => handleDelete(bike)}
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ADD / EDIT FORM */}
        {showForm && (
          <div className="admin-bike-modal-overlay">
            <div className="admin-bike-modal">

              <div className="admin-bike-modal-header">
                <div>
                  <h2>
                    {editingId ? "Edit Bike" : "Add New Bike"}
                  </h2>
                  <p>Enter the bike information below.</p>
                </div>

                <button
                  type="button"
                  className="admin-bike-close"
                  onClick={closeForm}
                >
                  <X size={22} />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="admin-bike-form-grid">

                  <label>
                    Bike Name
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="e.g. KTM 390 R"
                      required
                    />
                  </label>

                  <label>
                    Category
                    <select
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                      required
                    >
                      <option value="Dirt Bike">Dirt Bike</option>
                      <option value="ADV Bike">ADV Bike</option>
                      <option value="Scooter">Scooter</option>
                    </select>
                  </label>

                  <label>
                    Engine
                    <input
                      name="engine"
                      value={form.engine}
                      onChange={handleChange}
                      placeholder="e.g. 390cc"
                      required
                    />
                  </label>

                  <label>
                    Transmission
                    <input
                      name="transmission"
                      value={form.transmission}
                      onChange={handleChange}
                      placeholder="e.g. Manual"
                      required
                    />
                  </label>

                  <label>
                    Fuel
                    <input
                      name="fuel"
                      value={form.fuel}
                      onChange={handleChange}
                      placeholder="e.g. Petrol"
                      required
                    />
                  </label>

                  <label>
                    Daily Price (NPR)
                    <input
                      type="number"
                      name="price"
                      min="1"
                      value={form.price}
                      onChange={handleChange}
                      placeholder="e.g. 2500"
                      required
                    />
                  </label>

                  <label>
                    Total Inventory (Maximum 5)
                    <input
                      type="number"
                      name="totalCount"
                      min="0"
                      max="5"
                      value={form.totalCount}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label>
                    Image URL
                    <input
                      type="url"
                      name="image"
                      value={form.image}
                      onChange={handleChange}
                      placeholder="https://example.com/bike.jpg"
                      required
                    />
                  </label>

                </div>

                <label className="admin-bike-description-label">
                  Description
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Write a short bike description..."
                    rows="4"
                    required
                  />
                </label>

                {error && (
                  <div className="booking-error">{error}</div>
                )}

                <div className="admin-bike-form-actions">
                  <button
                    type="button"
                    className="admin-bike-cancel"
                    onClick={closeForm}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="admin-bike-save"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                      ? "Update Bike"
                      : "Add Bike"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

export default AdminBikes;
