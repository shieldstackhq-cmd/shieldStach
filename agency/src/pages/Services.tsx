import { Link } from "react-router-dom";
import { services } from "../content";
import { Reveal } from "../components/Reveal";

export default function Services() {
  return (
    <>
      <section className="container page-head">
        <p className="eyebrow">Services</p>
        <h1 className="page-title">What we do.</h1>
        <p className="page-lead">
          Strategy, identity, digital and motion — one team from the first idea to the final
          file.
        </p>
      </section>

      <section className="container pb-section" aria-label="All services">
        <div className="service-list">
          {services.map((s, i) => (
            <Reveal key={s.title}>
              <div className="service-row">
                <span className="service-row__num">{String(i + 1).padStart(2, "0")}</span>
                <h2 className="service-row__title">{s.title}</h2>
                <div>
                  <p className="service-row__desc">{s.description}</p>
                  <div className="chips">
                    {s.deliverables.map((d) => (
                      <span className="chip" key={d}>
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <div style={{ marginTop: "clamp(40px, 6vw, 72px)" }}>
          <h2 className="section-title" style={{ marginBottom: 20 }}>
            Have something else in mind?
          </h2>
          <Link to="/contact" className="btn btn--primary">
            Start a project
          </Link>
        </div>
      </section>
    </>
  );
}
