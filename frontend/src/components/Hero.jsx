
import { ArrowRight, Mountain } from "lucide-react";

function Hero() {
  return (
    <section className="hero" id="home">
      <div className="hero-content">
        <span className="hero-tag">
          <Mountain size={17} /> YOUR JOURNEY STARTS HERE
        </span>

        <h1>
          Explore Nepal.
          <br />
          <span>Your Ride, Your Adventure.</span>
        </h1>

        <p>
          Discover the beauty of Nepal with the perfect bike.
          Rent your ride and experience the freedom of the open road.
        </p>

        <a href="#bikes" className="primary-button">
          Explore Our Bikes <ArrowRight size={19} />
        </a>
      </div>
    </section>
  );
}

export default Hero;
