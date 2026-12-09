
const API_URL = "http://localhost:5001/api/bookings";

// =====================================
// SUBMIT A NEW BOOKING
// =====================================
export const createBooking = async (bookingData) => {
  try {
    const response = await fetch(API_URL, {
      method: "POST",

      // Do not manually set Content-Type.
      // Browser automatically sets multipart/form-data boundary.
      body: bookingData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Failed to submit booking."
      );
    }

    return data;
  } catch (error) {
    console.error("Booking API Error:", error);
    throw error;
  }
};

// =====================================
// GET ALL BOOKINGS
// =====================================
export const getBookings = async () => {
  try {
    const token = localStorage.getItem("adminToken");

    const response = await fetch(API_URL, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Failed to fetch bookings."
      );
    }

    return data.bookings;
  } catch (error) {
    console.error("Booking API Error:", error);
    throw error;
  }
};
