
import { MapPin, Phone, Mail, Clock } from "lucide-react";

function Contact() {
  return (
    <section className="contact-section" id="contact">
      <div className="section-heading">
        <span>GET IN TOUCH</span>
        <h2>Contact Us</h2>
        <p>Have questions? We are here to help you plan your ride.</p>
      </div>

      <div className="contact-grid">
        <div className="contact-card">
          <MapPin />
          <h3>Our Location</h3>
          <p>Gatthaghar, Bhaktapur, Nepal</p>
        </div>

        <div className="contact-card">
          <Phone />
          <h3>Phone Number</h3>
          <a href="tel:+977987265111">+977 987265111</a>
        </div>

        <div className="contact-card">
          <Mail />
          <h3>Email Address</h3>
          <a href="mailto:dolmarental123@gmail.com">
            dolmarental123@gmail.com
          </a>
        </div>

        <div className="contact-card">
          <Clock />
          <h3>Opening Hours</h3>
          <p>Contact us for availability</p>
        </div>
      </div>
    </section>
  );
}

export default Contact;
