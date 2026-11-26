import { useState } from "react";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  const scrollToAuth = (mode) => {
    setOpen(false);
    document.getElementById("auth")?.scrollIntoView({ behavior: "smooth" });
    window.location.hash = `auth?mode=${mode}`;
  };

  return (
    <nav className="nav">
      {/* Logo */}
      <a href="#home" className="logo" onClick={() => setOpen(false)}>
        <div className="logo-mark">AS</div>
        <div className="logo-name">
          Alum<span>Sync</span>
        </div>
      </a>

      {/* Hamburger */}
      <button
        type="button"
        className="hamburger"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        {open ? "✕" : "☰"}
      </button>

      {/* Links + Mobile CTAs */}
      <div className={`nav-links ${open ? "active" : ""}`}>
        <a href="#home" id="hero" onClick={() => setOpen(false)}>Home</a>
        <a href="#about" id="aboutus" onClick={() => setOpen(false)}>About Us</a>
        <a href="#feature" id="features" onClick={() => setOpen(false)}>Features</a>
        <a href="#how-it-worker" id="working" onClick={() => setOpen(false)}>How it Works</a>
        <a href="#support" id="helpsupport" onClick={() => setOpen(false)}>Help &amp; Support</a>

        <div className="nav-mobile-ctas">
          <button type="button" className="nav-login" onClick={() => scrollToAuth("login")}>
            Log In
          </button>
          <button type="button" className="nav-join" onClick={() => scrollToAuth("signup")}>
            Sign Up Free →
          </button>
        </div>
      </div>

      {/* Desktop Buttons */}
      <div className="nav-ctas">
        <button type="button" className="nav-login" onClick={() => scrollToAuth("login")}>
          Log In
        </button>
        <button type="button" className="nav-join" onClick={() => scrollToAuth("signup")}>
          Sign Up Free →
        </button>
      </div>
    </nav>
  );
}