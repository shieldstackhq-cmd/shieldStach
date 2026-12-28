import { useState, type FormEvent } from "react";
import { site } from "../content";

export default function Contact() {
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <>
      <section className="container page-head">
        <p className="eyebrow">Contact</p>
        <h1 className="page-title">Have a project in mind?</h1>
        <p className="page-lead">
          Tell us a little about it. We reply to every brief within two working days.
        </p>
      </section>

      <section className="container pb-section">
        <div className="contact-grid">
          <aside className="contact-info">
            <div className="contact-info__item">
              <h3>Email</h3>
              <p>
                <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
              </p>
            </div>
            <div className="contact-info__item">
              <h3>Studio</h3>
              <p>
                {site.location}
                <br />
                {site.city}
              </p>
            </div>
            <div className="contact-info__item">
              <h3>Hours</h3>
              <p>{site.hours}</p>
            </div>
          </aside>

          <div>
            {sent ? (
              <div className="form-success" role="status">
                <h2>Thanks — message received.</h2>
                <p>
                  We will get back to you within two working days. This demo form does not send
                  data to a server.
                </p>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setSent(false)}
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form className="contact-form" onSubmit={onSubmit}>
                <div className="form-grid form-grid--two">
                  <div className="field">
                    <label htmlFor="contact-name">Name</label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Your name"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="contact-email">Email</label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@company.com"
                    />
                  </div>
                </div>

                <div className="form-grid form-grid--two">
                  <div className="field">
                    <label htmlFor="contact-company">Company</label>
                    <input
                      id="contact-company"
                      name="company"
                      type="text"
                      autoComplete="organization"
                      placeholder="Company name"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="contact-budget">Budget</label>
                    <select id="contact-budget" name="budget" required defaultValue="">
                      <option value="" disabled>
                        Select a range
                      </option>
                      <option>Under $5k</option>
                      <option>$5k–$15k</option>
                      <option>$15k–$40k</option>
                      <option>$40k+</option>
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="contact-message">Message</label>
                  <textarea
                    id="contact-message"
                    name="message"
                    required
                    placeholder="Tell us about the project, the timing and what success looks like."
                  />
                </div>

                <button type="submit" className="btn btn--primary contact-form__submit">
                  Send message
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
