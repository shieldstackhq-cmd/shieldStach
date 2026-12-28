import { useState } from "react";
import { Link } from "react-router-dom";
import { CountUp } from "../components/CountUp";
import { Reveal } from "../components/Reveal";
import { PlaceholderImage } from "../components/PlaceholderImage";
import {
  site,
  services,
  projects,
  approach,
  testimonials,
  rating,
  clients,
} from "../content";

export default function Home() {
  const [quoteIndex, setQuoteIndex] = useState(0);
  const total = testimonials.length;
  const quote = testimonials[quoteIndex];
  const nextQuote = () => setQuoteIndex((i) => (i + 1) % total);
  const prevQuote = () => setQuoteIndex((i) => (i - 1 + total) % total);

  return (
    <>
      {/* ============================ HERO ============================ */}
      <section className="hero" aria-labelledby="hero-statement">
        <div className="container">
          <div className="stats-strip">
            {site.stats.map((s) => (
              <div className="stat" key={s.label}>
                <div className="stat__top">
                  <span className="stat__prefix">{s.prefix}</span>
                  <span className="stat__value">
                    <CountUp value={s.value} />
                  </span>
                </div>
                <span className="stat__label">{s.label}</span>
              </div>
            ))}
          </div>

          <div className="hero__intro">
            <p id="hero-statement" className="hero__statement">
              {site.hero.statement}
            </p>
            <div className="hero__actions">
              <p className="hero__sub">{site.hero.subheading}</p>
              <Link to="/contact" className="btn btn--primary">
                {site.hero.ctaLabel}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========================= BIG SLOGAN ========================= */}
      <section className="headline-band" aria-label="Studio slogan">
        <div className="container">
          <h1 className="slogan">{site.slogan}</h1>
        </div>
      </section>

      {/* ======================== SERVICES PREVIEW ==================== */}
      <section className="section section--line" id="services">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Services</p>
              <h2 className="section-title">Explore our services</h2>
            </div>
            <Link to="/services" className="btn btn--ghost btn--sm">
              All services
            </Link>
          </div>

          <div className="services-grid">
            {services.slice(0, 3).map((s, i) => (
              <Reveal key={s.title} delay={i * 80}>
                <Link to="/services" className="service-card">
                  <span className="service-card__num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="service-card__arrow" aria-hidden="true">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M7 17L17 7" />
                      <path d="M8 7h9v9" />
                    </svg>
                  </span>
                  <h3 className="service-card__title">{s.title}</h3>
                  <p className="service-card__desc">{s.short}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== ABOUT + APPROACH ====================== */}
      <section className="section section--line" id="about">
        <div className="container">
          <div className="about__grid">
            <Reveal className="about__copy">
              <div>
                <p className="eyebrow">About</p>
                <h2 className="section-title">A studio built on curiosity</h2>
              </div>
              <p className="body-copy">{site.about}</p>
              <div className="about__stats">
                {site.stats.map((s) => (
                  <div key={s.label}>
                    <div className="about-stat__value">
                      <CountUp value={s.value} />
                    </div>
                    <div className="about-stat__label">{s.label}</div>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={120}>
              <PlaceholderImage
                variant={4}
                className="about__image"
                label="Abstract studio artwork placeholder"
              />
            </Reveal>
          </div>

          {/* Our approach */}
          <div className="approach" id="approach">
            <div className="section-head">
              <div>
                <p className="eyebrow">Process</p>
                <h2 className="section-title">How we work</h2>
              </div>
            </div>
            <ol className="approach__list">
              {approach.map((step, i) => (
                <li className="step" key={step.title}>
                  <span className="step__num">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="step__title">{step.title}</h3>
                    <p className="step__desc">{step.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ======================== SELECTED WORK ====================== */}
      <section className="section section--line" id="work">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Work</p>
              <h2 className="section-title">Selected work</h2>
            </div>
            <Link to="/work" className="btn btn--ghost btn--sm">
              All projects
            </Link>
          </div>

          <div className="work-grid">
            {projects.slice(0, 4).map((p, i) => (
              <Reveal key={p.slug} delay={(i % 2) * 80}>
                <Link to={`/work/${p.slug}`} className="project-card">
                  <div className="project-card__media">
                    <PlaceholderImage variant={p.cover} label={`${p.title} — project image placeholder`} />
                  </div>
                  <div className="project-card__meta">
                    <span>{p.client}</span>
                    <span>{p.year}</span>
                  </div>
                  <h3 className="project-card__title">{p.title}</h3>
                  <div className="project-card__tags">
                    {p.tags.map((t) => (
                      <span className="tag" key={t}>
                        {t}
                      </span>
                    ))}
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ======================== TESTIMONIALS ======================= */}
      <section className="section testimonials" id="testimony" aria-labelledby="testimony-heading">
        <div className="container">
          <p className="eyebrow">Testimony</p>
          <h2 id="testimony-heading" className="sr-only">
            Client testimonials
          </h2>

          <div className="testimonial">
            <div aria-live="polite" aria-atomic="true">
              <blockquote className="testimonial__quote">“{quote.quote}”</blockquote>
              <p className="testimonial__who">
                <strong>{quote.name}</strong> — {quote.role}
              </p>
            </div>

            <div className="testimonial__controls">
              <span className="testimonial__counter" aria-live="polite">
                {String(quoteIndex + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
              </span>
              <div className="testimonial__btns">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={prevQuote}
                  aria-label="Previous testimonial"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M19 12H5" />
                    <path d="M11 18l-6-6 6-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={nextQuote}
                  aria-label="Next testimonial"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14" />
                    <path d="M13 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            </div>

            <p className="testimonial__rating">
              <strong>{rating.score}</strong> {rating.label}
            </p>
          </div>
        </div>
      </section>

      {/* ========================= TRUSTED BY ======================== */}
      <section className="logos" aria-label="Trusted by teams">
        <div className="container">
          <p className="logos__label">Trusted by teams at</p>
        </div>
        <div className="marquee">
          <div className="marquee__track">
            {[0, 1].map((dup) => (
              <div
                className="marquee__group"
                key={dup}
                aria-hidden={dup === 1 ? true : undefined}
              >
                {clients.map((c) => (
                  <span className="marquee__item" key={`${dup}-${c}`}>
                    {c}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================== CTA ============================= */}
      <section className="cta-band" aria-labelledby="cta-heading">
        <div className="container">
          <Reveal>
            <h2 id="cta-heading" className="cta-band__title">
              {site.cta.heading}
            </h2>
            <p className="cta-band__line">{site.cta.line}</p>
            <Link to="/contact" className="btn btn--primary">
              {site.cta.button}
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
