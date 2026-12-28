import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { site } from "../content";

const navItems = [
  { label: "About", to: "/studio" },
  { label: "Services", to: "/services" },
  { label: "Project", to: "/work" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    document.body.classList.toggle("no-scroll", open);
    return () => document.body.classList.remove("no-scroll");
  }, [open]);

  return (
    <header className={`header ${scrolled || open ? "is-scrolled" : ""}`}>
      <div className="container header__inner">
        <Link to="/" className="header__brand" aria-label={`${site.brand} — home`}>
          {site.brand}
        </Link>

        <nav className="header__nav" aria-label="Primary">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `header__link ${isActive ? "is-active" : ""}`.trim()}
            >
              {item.label}
            </NavLink>
          ))}
          <Link to="/#testimony" className="header__link">
            Testimony
          </Link>
          <Link to="/contact" className="btn btn--primary btn--sm">
            Reach out
          </Link>
        </nav>

        <button
          type="button"
          className="header__toggle"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {open ? (
              <>
                <path d="M6 6l12 12" />
                <path d="M18 6L6 18" />
              </>
            ) : (
              <>
                <path d="M4 7h16" />
                <path d="M4 12h16" />
                <path d="M4 17h16" />
              </>
            )}
          </svg>
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile">
          <Link className="mobile-nav__link" to="/studio" onClick={() => setOpen(false)}>
            About
          </Link>
          <Link className="mobile-nav__link" to="/services" onClick={() => setOpen(false)}>
            Services
          </Link>
          <Link className="mobile-nav__link" to="/work" onClick={() => setOpen(false)}>
            Project
          </Link>
          <Link className="mobile-nav__link" to="/#testimony" onClick={() => setOpen(false)}>
            Testimony
          </Link>
          <Link className="btn btn--primary" to="/contact" onClick={() => setOpen(false)}>
            Reach out
          </Link>
        </nav>
      )}
    </header>
  );
}
