const API_URL = "http://localhost:5001/api/bikes";

export const getBikes = async (startDate = null, endDate = null) => {
  try {
    const params = new URLSearchParams();

    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    }

    const queryString = params.toString();
    const url = queryString
      ? `${API_URL}?${queryString}`
      : API_URL;

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch bikes");
    }

    if (!data.success || !Array.isArray(data.bikes)) {
      throw new Error("Invalid bike data received from server");
    }

    return data.bikes;
  } catch (error) {
    console.error("Get bikes error:", error);
    throw error;
  }
};