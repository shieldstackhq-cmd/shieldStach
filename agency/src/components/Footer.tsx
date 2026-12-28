import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { site, footer } from "../content";

export function Footer() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setDone(true);
    setEmail("");
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          {/* Newsletter */}
          <div className="footer__news">
            <h2 className="footer__news-title">{footer.newsletterTitle}</h2>
            <p className="footer__news-text">{footer.newsletterText}</p>
            <form className="footer__form" onSubmit={onSubmit}>
              <label className="sr-only" htmlFor="newsletter-email">
                {footer.newsletterPlaceholder}
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="footer__input"
                placeholder={footer.newsletterPlaceholder}
              />
              <button type="submit" className="btn btn--primary btn--sm">
                {footer.newsletterButton}
              </button>
            </form>
            {done && (
              <p className="footer__thanks" role="status">
                {footer.newsletterThanks}
              </p>
            )}
          </div>

          {/* Explore */}
          <div className="footer__col">
            <h3 className="footer__col-title">Explore</h3>
            <ul className="footer__links">
              {footer.explore.map((l) => (
                <li key={l.label}>
                  <Link to={l.to}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Studio */}
          <div className="footer__col">
            <h3 className="footer__col-title">Studio</h3>
            <p>
              {site.location}
              <br />
              {site.city}
              <br />
              {site.hours}
            </p>
          </div>

          {/* Contact + socials */}
          <div className="footer__col">
            <h3 className="footer__col-title">Contact</h3>
            <p>
              <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
            </p>
            <div className="footer__socials">
              {footer.socials.map((s) => (
                <a key={s.label} href={s.href}>
                  {s.label}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="footer__wordmark">{site.brand}</div>
      </div>
    </footer>
  );
}
