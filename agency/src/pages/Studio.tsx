import { Link } from "react-router-dom";
import { studio } from "../content";
import { PlaceholderImage } from "../components/PlaceholderImage";
import { Reveal } from "../components/Reveal";

export default function Studio() {
  return (
    <>
      <section className="container page-head">
        <p className="eyebrow">Studio</p>
        <h1 className="page-title">{studio.heading}</h1>
        <p className="page-lead">{studio.intro}</p>
      </section>

      <section className="container" aria-label="Our story">
        <div className="studio-story">
          <div className="prose">
            {studio.story.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <PlaceholderImage
            variant={5}
            className="about__image"
            label="Abstract studio image placeholder"
          />
        </div>
      </section>

      <section className="section section--line" aria-labelledby="values-heading">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Values</p>
              <h2 id="values-heading" className="section-title">
                What we believe
              </h2>
            </div>
          </div>
          <div className="values-grid">
            {studio.values.map((v, i) => (
              <Reveal key={v.title} delay={i * 80}>
                <div className="value-card">
                  <h3>{v.title}</h3>
                  <p>{v.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--line" aria-labelledby="team-heading">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Team</p>
              <h2 id="team-heading" className="section-title">
                The people behind the work
              </h2>
            </div>
          </div>
          <div className="team-grid">
            {studio.team.map((m, i) => (
              <Reveal key={i} delay={i * 60}>
                <div className="team-card">
                  <PlaceholderImage variant={m.photo} label={`Portrait of ${m.name} placeholder`} />
                  <p className="team-card__name">{m.name}</p>
                  <p className="team-card__role">{m.role}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--line">
        <div className="container">
          <h2 className="section-title" style={{ marginBottom: 20 }}>
            Want to work together?
          </h2>
          <Link to="/contact" className="btn btn--primary">
            Start a project
          </Link>
        </div>
      </section>
    </>
  );
}
