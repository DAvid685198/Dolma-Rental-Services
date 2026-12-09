
import { useState } from "react";
import { Bike, Menu, X } from "lucide-react";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <nav className="navbar">
      <a href="#home" className="logo" onClick={closeMenu}>
        <Bike size={30} />
        <span>
          DOLMA
          <small>RENTAL SERVICE</small>
        </span>
      </a>

      <button
        className="mobile-menu"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <div className={`nav-links ${menuOpen ? "active" : ""}`}>
        <a href="#home" onClick={closeMenu}>Home</a>
        <a href="#bikes" onClick={closeMenu}>Our Bikes</a>
        <a href="#about" onClick={closeMenu}>About Us</a>
        <a href="#contact" onClick={closeMenu}>Contact</a>
        <a href="#bikes" className="nav-button" onClick={closeMenu}>
          Rent a Bike
        </a>
      </div>
    </nav>
  );
}

export default Navbar;
