
import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";

import {
  X,
  CalendarDays,
  MapPin,
  ShieldCheck,
  Search,
  Smartphone,
  Banknote,
  Upload,
  Copy,
} from "lucide-react";

import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminBookings from "./pages/AdminBookings";
import AdminBikes from "./pages/AdminBikes";
import AdminRentedBikes from "./pages/AdminRentedBikes";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import BikeCard from "./components/BikeCard";
import Contact from "./components/Contact";

import { getBikes } from "./services/bikeService";
import { createBooking } from "./services/bookingService";

import "./App.css";

function App() {
  const location = useLocation();

  // =====================================
  // CUSTOMER WEBSITE STATES
  // =====================================
  const [bikes, setBikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedBike, setSelectedBike] = useState(null);

  const [searchDates, setSearchDates] = useState({
    startDate: "",
    endDate: "",
  });

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    paymentMethod: "Cash",
    transactionId: "",
    paymentScreenshot: null,
  });

  const [bookingMessage, setBookingMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // =====================================
  // CURRENT DATE
  // =====================================
  const today = new Date().toLocaleDateString("en-CA");

  // =====================================
  // CALCULATE RENTAL DAYS
  // =====================================
  const rentalDays =
    searchDates.startDate && searchDates.endDate
      ? Math.max(
          0,
          Math.ceil(
            (new Date(searchDates.endDate + "T00:00:00") -
              new Date(searchDates.startDate + "T00:00:00")) /
              (1000 * 60 * 60 * 24)
          )
        )
      : 0;

  // =====================================
  // FETCH AND REFRESH BIKE AVAILABILITY
  // =====================================
  useEffect(() => {
    if (location.pathname.startsWith("/admin")) {
      setLoading(false);
      return;
    }

    let isActive = true;
    let hasSuccessfulFetch = false;

    const fetchBikes = async () => {
      try {
        const data =
          searchDates.startDate && searchDates.endDate
            ? await getBikes(
                searchDates.startDate,
                searchDates.endDate
              )
            : await getBikes();

        if (!isActive) return;

        setBikes(data);
        setError("");
        hasSuccessfulFetch = true;

        setSelectedBike((previous) => {
          if (!previous) return null;

          return (
            data.find((bike) => bike._id === previous._id) ||
            previous
          );
        });
      } catch (error) {
        console.error("Unable to fetch bikes:", error);

        if (isActive && !hasSuccessfulFetch) {
          setError(
            "Unable to load bikes. Please try again later."
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    setLoading(true);
    fetchBikes();

    const refreshInterval = window.setInterval(
      fetchBikes,
      10000
    );

    return () => {
      isActive = false;
      window.clearInterval(refreshInterval);
    };
  }, [
    location.pathname,
    searchDates.startDate,
    searchDates.endDate,
  ]);

  // =====================================
  // ADMIN LOGIN
  // =====================================
  if (location.pathname === "/admin/login") {
    return <AdminLogin />;
  }

  // =====================================
  // ADMIN ROUTES
  // =====================================
  if (
    location.pathname === "/admin/dashboard" ||
    location.pathname === "/admin/bookings" ||
    location.pathname === "/admin/bikes" ||
    location.pathname === "/admin/rented-bikes"
  ) {
    const token = localStorage.getItem("adminToken");

    if (!token) {
      window.location.replace("/admin/login");
      return null;
    }

    if (location.pathname === "/admin/bookings") {
      return <AdminBookings />;
    }

    if (location.pathname === "/admin/bikes") {
      return <AdminBikes />;
    }

    if (location.pathname === "/admin/rented-bikes") {
      return <AdminRentedBikes />;
    }

    return <AdminDashboard />;
  }

  // =====================================
  // HANDLE SEARCH DATE CHANGES
  // =====================================
  const handleSearchDateChange = (event) => {
    const { name, value } = event.target;

    setSearchDates((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "startDate" &&
      previous.endDate &&
      value >= previous.endDate
        ? { endDate: "" }
        : {}),
    }));
  };

  // =====================================
  // OPEN BOOKING MODAL
  // =====================================
  const openBooking = (bike) => {
    if (!searchDates.startDate || !searchDates.endDate) {
      alert("Please select your pickup and return dates first.");
      return;
    }

    if (rentalDays <= 0) {
      alert("Please select a valid rental period.");
      return;
    }

    if ((bike.availableCount ?? 0) <= 0) {
      alert("Sorry, this bike is unavailable for your selected dates.");
      return;
    }

    setSelectedBike(bike);
    setBookingMessage("");

    setFormData({
      fullName: "",
      email: "",
      phone: "",
      paymentMethod: "Cash",
      transactionId: "",
      paymentScreenshot: null,
    });
  };

  // =====================================
  // CLOSE BOOKING MODAL
  // =====================================
  const closeBooking = () => {
    if (submitting) return;

    setSelectedBike(null);
    setBookingMessage("");
  };

  // =====================================
  // HANDLE FORM INPUTS
  // =====================================
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "paymentMethod" && value === "Cash"
        ? {
            transactionId: "",
            paymentScreenshot: null,
          }
        : {}),
    }));
  };

  // =====================================
  // HANDLE PAYMENT SCREENSHOT
  // =====================================
  const handleScreenshotChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Please upload a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Screenshot must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setFormData((previous) => ({
      ...previous,
      paymentScreenshot: file,
    }));
  };

  // =====================================
  // CALCULATE TOTAL PRICE
  // =====================================
  const totalPrice = selectedBike
    ? rentalDays * selectedBike.price
    : 0;

  // =====================================
  // SUBMIT BOOKING
  // =====================================
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedBike || submitting) return;

    if (!searchDates.startDate || !searchDates.endDate) {
      setBookingMessage(
        "Please select your rental dates first."
      );
      return;
    }

    if (rentalDays <= 0) {
      setBookingMessage(
        "Return date must be after the pickup date."
      );
      return;
    }

    if ((selectedBike.availableCount ?? 0) <= 0) {
      setBookingMessage(
        "Sorry, this bike is not available for your selected dates."
      );
      return;
    }

    if (
      formData.paymentMethod === "eSewa" &&
      !formData.transactionId.trim()
    ) {
      setBookingMessage("Please enter your eSewa transaction ID.");
      return;
    }

    if (
      formData.paymentMethod === "eSewa" &&
      !formData.paymentScreenshot
    ) {
      setBookingMessage("Please upload your payment screenshot.");
      return;
    }

    setSubmitting(true);
    setBookingMessage("");

    try {
      const bookingData = new FormData();

      bookingData.append(
        "customerName",
        formData.fullName.trim()
      );

      bookingData.append(
        "customerEmail",
        formData.email.trim()
      );

      bookingData.append(
        "customerPhone",
        formData.phone.trim()
      );

      bookingData.append("bikeId", selectedBike._id);
      bookingData.append("startDate", searchDates.startDate);
      bookingData.append("endDate", searchDates.endDate);
      bookingData.append(
        "paymentMethod",
        formData.paymentMethod
      );

      if (formData.paymentMethod === "eSewa") {
        bookingData.append(
          "transactionId",
          formData.transactionId.trim()
        );

        bookingData.append(
          "paymentScreenshot",
          formData.paymentScreenshot
        );
      }

      const result = await createBooking(bookingData);

      setBookingMessage(
        result.message ||
          "Your booking request has been submitted successfully."
      );

      setFormData({
        fullName: "",
        email: "",
        phone: "",
        paymentMethod: "Cash",
        transactionId: "",
        paymentScreenshot: null,
      });

      const screenshotInput = document.getElementById(
        "paymentScreenshot"
      );

      if (screenshotInput) {
        screenshotInput.value = "";
      }
    } catch (error) {
      setBookingMessage(
        error.message ||
          "Unable to submit your booking. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const categories = ["Dirt Bike", "ADV Bike", "Scooter"];

  // =====================================
  // CUSTOMER WEBSITE
  // =====================================
  return (
    <>
      <Navbar />

      <Hero />

      <main>
        {/* BIKES SECTION */}
        <section className="bikes-section" id="bikes">
          <div className="section-heading">
            <span>CHOOSE YOUR RIDE</span>
            <h2>Explore Our Bikes</h2>
            <p>
              Find the perfect two-wheeler for your next adventure.
            </p>
          </div>

          {/* RENTAL DATE SEARCH */}
          <div className="rental-search">
            <div className="rental-search-heading">
              <CalendarDays size={22} />
              <div>
                <h3>When do you need your bike?</h3>
                <p>
                  Select your rental dates to see available bikes.
                </p>
              </div>
            </div>

            <div className="rental-search-fields">
              <div className="rental-date-field">
                <label htmlFor="searchStartDate">
                  Pickup Date
                </label>
                <input
                  id="searchStartDate"
                  type="date"
                  name="startDate"
                  min={today}
                  value={searchDates.startDate}
                  onChange={handleSearchDateChange}
                />
              </div>

              <div className="rental-date-field">
                <label htmlFor="searchEndDate">
                  Return Date
                </label>
                <input
                  id="searchEndDate"
                  type="date"
                  name="endDate"
                  min={searchDates.startDate || today}
                  value={searchDates.endDate}
                  onChange={handleSearchDateChange}
                  disabled={!searchDates.startDate}
                />
              </div>
            </div>

            {searchDates.startDate && searchDates.endDate && (
              <div className="rental-search-result">
                <Search size={17} />
                Showing availability from{" "}
                <strong>{searchDates.startDate}</strong> to{" "}
                <strong>{searchDates.endDate}</strong>
                {rentalDays > 0 && (
                  <span> ({rentalDays} rental days)</span>
                )}
              </div>
            )}

            {searchDates.startDate && !searchDates.endDate && (
              <p className="rental-search-hint">
                Now select your return date.
              </p>
            )}

            {searchDates.startDate &&
              searchDates.endDate &&
              rentalDays <= 0 && (
                <p className="rental-search-error">
                  Return date must be after pickup date.
                </p>
              )}
          </div>

          {loading && <p>Loading bikes...</p>}

          {error && <p>{error}</p>}

          {!loading &&
            !error &&
            categories.map((category) => {
              const categoryBikes = bikes.filter(
                (bike) => bike.category === category
              );

              return (
                <div
                  className="bike-category-section"
                  key={category}
                >
                  <div className="category-heading">
                    <h3>{category}</h3>
                    <span>{categoryBikes.length} Bikes</span>
                  </div>

                  <div className="bike-grid">
                    {categoryBikes.map((bike) => (
                      <BikeCard
                        key={bike._id}
                        bike={bike}
                        onRent={openBooking}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
        </section>

        {/* ABOUT SECTION */}
        <section className="about-section" id="about">
          <div className="about-content">
            <span>ABOUT DOLMA RENTAL SERVICE</span>
            <h2>Discover Nepal on Two Wheels</h2>

            <p>
              At Dolma Rental Service, we make it easier to explore
              Nepal with reliable two-wheelers for different journeys.
              Whether you are looking for an off-road experience,
              a mountain adventure, or a comfortable city ride,
              we have a bike for you.
            </p>

            <p>
              Choose your bike, select your rental dates, and
              get ready for your next journey.
            </p>

            <a href="#bikes" className="primary-button">
              Find Your Bike
            </a>
          </div>

          <div className="about-image">
            <img
              src="/images/hero-nepal.jpg"
              alt="Mountain landscape in Nepal"
            />
          </div>
        </section>

        {/* CONTACT SECTION */}
        <Contact />
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-content">
          <h3>Dolma Rental Service</h3>
          <p>Explore Nepal. Your Ride, Your Adventure.</p>
          <p>Gatthaghar, Bhaktapur, Nepal</p>
          <p>
            © {new Date().getFullYear()} Dolma Rental Service.
            All rights reserved.
          </p>
        </div>
      </footer>

      {/* =====================================
          BOOKING MODAL
      ===================================== */}
      {selectedBike && (
        <div
          className="modal-overlay"
          onClick={closeBooking}
        >
          <div
            className="booking-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={closeBooking}
              aria-label="Close booking form"
              disabled={submitting}
            >
              <X />
            </button>

            <div className="modal-heading">
              <span>BOOK YOUR RIDE</span>
              <h2>Rent {selectedBike.name}</h2>
              <p>
                Complete your details to request a rental booking.
              </p>
            </div>

            {/* SELECTED BIKE */}
            <div className="selected-bike">
              <img
                src={selectedBike.image}
                alt={selectedBike.name}
              />

              <div>
                <strong>{selectedBike.name}</strong>
                <p>{selectedBike.category}</p>
                <span>
                  NPR {selectedBike.price.toLocaleString("en-IN")} / day
                </span>
                <p>
                  {selectedBike.availableCount ?? 0} available for your dates
                </p>
              </div>
            </div>

            {/* SELECTED RENTAL DATES */}
            <div className="selected-rental-dates">
              <CalendarDays size={18} />
              <span>
                {searchDates.startDate} to {searchDates.endDate}
                {" "}({rentalDays} days)
              </span>
            </div>

            {/* BOOKING FORM */}
            <form
              onSubmit={handleSubmit}
              className="booking-form"
            >
              <h3>Personal Information</h3>

              <label htmlFor="fullName">Full Name</label>
              <input
                id="fullName"
                type="text"
                name="fullName"
                placeholder="Enter your full name"
                value={formData.fullName}
                onChange={handleChange}
                required
              />

              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                required
              />

              <label htmlFor="phone">Phone Number</label>
              <input
                id="phone"
                type="tel"
                name="phone"
                placeholder="Enter your phone number"
                value={formData.phone}
                onChange={handleChange}
                required
              />

              {/* PAYMENT METHOD */}
              <label htmlFor="paymentMethod">
                Payment Method
              </label>

              <select
                id="paymentMethod"
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleChange}
                required
              >
                <option value="Cash">Cash</option>
                <option value="eSewa">eSewa</option>
              </select>

              {/* ESEWA PAYMENT SECTION */}
              {formData.paymentMethod === "eSewa" && (
                <div className="esewa-payment-section">
                  <div className="payment-section-heading">
                    <Smartphone size={22} />
                    <h3>Pay through eSewa</h3>
                  </div>

                  <p>
                    Transfer the exact rental amount to the
                    following eSewa number.
                  </p>

                  <div className="esewa-number">
                    <div>
                      <span>eSewa Payment Number</span>
                      <strong>9786611221</strong>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        navigator.clipboard.writeText("9786611221")
                      }
                      className="copy-payment-number"
                    >
                      <Copy size={15} />
                      Copy
                    </button>
                  </div>

                  <div className="esewa-amount">
                    <span>Total Amount to Pay</span>
                    <strong>
                      NPR {totalPrice.toLocaleString("en-IN")}
                    </strong>
                  </div>

                  <label htmlFor="transactionId">
                    eSewa Transaction ID
                  </label>

                  <input
                    id="transactionId"
                    type="text"
                    name="transactionId"
                    placeholder="Enter your transaction ID"
                    value={formData.transactionId}
                    onChange={handleChange}
                    required
                  />

                  <label htmlFor="paymentScreenshot">
                    Payment Screenshot
                  </label>

                  <div className="screenshot-upload">
                    <Upload size={22} />

                    <input
                      id="paymentScreenshot"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleScreenshotChange}
                      required
                    />

                    <span>
                      JPG, PNG or WebP. Maximum 5 MB.
                    </span>
                  </div>

                  {formData.paymentScreenshot && (
                    <p className="selected-file">
                      Selected: {formData.paymentScreenshot.name}
                    </p>
                  )}

                  <p className="payment-verification-note">
                    Your payment screenshot and transaction ID
                    will be checked by our admin before your
                    booking is accepted.
                  </p>
                </div>
              )}

              {/* CASH PAYMENT SECTION */}
              {formData.paymentMethod === "Cash" && (
                <div className="cash-payment-section">
                  <div className="payment-section-heading">
                    <Banknote size={22} />
                    <h3>Cash Payment</h3>
                  </div>

                  <p>
                    You can pay directly at our rental shop.
                  </p>

                  <div className="cash-location">
                    <MapPin size={18} />
                    <span>
                      Dolma Rental Service Office,
                      Gatthaghar, Bhaktapur, Nepal.
                    </span>
                  </div>

                  <p className="payment-verification-note">
                    Your booking will be accepted after the
                    admin receives your cash payment at the shop.
                  </p>
                </div>
              )}

              {/* PRICE SUMMARY */}
              <div className="price-summary">
                <div>
                  <span>Rental duration</span>
                  <strong>
                    {rentalDays} {rentalDays === 1 ? "day" : "days"}
                  </strong>
                </div>

                <div>
                  <span>Daily rental price</span>
                  <strong>
                    NPR {selectedBike.price.toLocaleString("en-IN")}
                  </strong>
                </div>

                <div className="total-price">
                  <span>Total Amount</span>
                  <strong>
                    NPR {totalPrice.toLocaleString("en-IN")}
                  </strong>
                </div>
              </div>

              {/* PICKUP LOCATION */}
              <div className="pickup-note">
                <MapPin size={18} />
                <span>
                  Bike pickup location: Dolma Rental Service Office,
                  Gatthaghar, Bhaktapur, Nepal.
                </span>
              </div>

              {/* BOOKING MESSAGE */}
              {bookingMessage && (
                <p className="booking-message" role="status">
                  {bookingMessage}
                </p>
              )}

              <button
                type="submit"
                className="submit-booking"
                disabled={
                  rentalDays <= 0 ||
                  submitting ||
                  selectedBike.availableCount <= 0
                }
              >
                {submitting
                  ? "Submitting..."
                  : selectedBike.availableCount <= 0
                    ? "Fully Booked"
                    : formData.paymentMethod === "eSewa"
                      ? "Submit Payment & Booking"
                      : "Submit Booking Request"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
