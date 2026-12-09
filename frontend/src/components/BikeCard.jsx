import { Fuel, Settings, Gauge } from "lucide-react";

function BikeCard({ bike, onRent }) {
  const availableCount = bike.availableCount ?? bike.totalCount ?? 0;
  const isUnavailable = availableCount <= 0;

  return (
    <div className="bike-card">
      <div className="bike-image-container">
        <img
          src={bike.image}
          alt={bike.name}
          className="bike-image"
        />

        <div className={`availability-badge ${isUnavailable ? "unavailable" : ""}`}>
          {isUnavailable ? "Fully Booked" : `${availableCount} Available`}
        </div>
      </div>

      <div className="bike-card-content">
        <span className="bike-category">{bike.category}</span>
        <h3>{bike.name}</h3>
        <p className="bike-description">{bike.description}</p>

        <div className="bike-specifications">
          <div><Gauge size={16} /><span>{bike.engine}</span></div>
          <div><Settings size={16} /><span>{bike.transmission}</span></div>
          <div><Fuel size={16} /><span>{bike.fuel}</span></div>
        </div>

        <div className="bike-card-bottom">
          <div className="bike-price">
            <h3>NPR {bike.price.toLocaleString()}</h3>
            <span>Per day</span>
          </div>

          <button
            className="rent-button"
            onClick={() => onRent(bike)}
            disabled={isUnavailable}
          >
            {isUnavailable ? "Unavailable" : "Rent Now"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default BikeCard;