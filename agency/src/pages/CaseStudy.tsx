import { Link, useParams } from "react-router-dom";
import { projects } from "../content";
import { PlaceholderImage } from "../components/PlaceholderImage";

export default function CaseStudy() {
  const { slug } = useParams<{ slug: string }>();
  const index = projects.findIndex((p) => p.slug === slug);
  const project = index >= 0 ? projects[index] : undefined;

  if (!project) {
    return (
      <section className="container">
        <div className="page-head">
          <p className="eyebrow">Not found</p>
          <h1 className="page-title">This project does not exist.</h1>
          <p className="page-lead">It may have moved or been renamed.</p>
          <div>
            <Link to="/work" className="btn btn--primary">
              Back to work
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const next = projects[(index + 1) % projects.length];

  return (
    <article className="container case">
      <Link to="/work" className="case__back">
        ← All work
      </Link>

      <header className="case__head">
        <p className="case__client">{project.client}</p>
        <h1 className="case__title">{project.title}</h1>
        <dl className="case__meta">
          <div className="case__meta-item">
            <dt className="case__meta-label">Year</dt>
            <dd className="case__meta-value">{project.year}</dd>
          </div>
          <div className="case__meta-item">
            <dt className="case__meta-label">Client</dt>
            <dd className="case__meta-value">{project.client}</dd>
          </div>
          <div className="case__meta-item">
            <dt className="case__meta-label">Services</dt>
            <dd className="case__meta-value">{project.services.join(", ")}</dd>
          </div>
        </dl>
      </header>

      <div className="case__hero">
        <PlaceholderImage variant={project.cover} label={`${project.title} — hero image placeholder`} />
      </div>

      <div className="case__body">
        <div>
          <p className="case__body-label">Case study</p>
        </div>

        <div className="case__body-text">
          <div className="case__section">
            <h2>Overview</h2>
            <p>{project.overview}</p>
          </div>

          <div className="case__section">
            <h2>The challenge</h2>
            <p>{project.challenge}</p>
          </div>

          <div className="case__section">
            <h2>Our approach</h2>
            <p>{project.approach}</p>
          </div>

          <div className="case__section">
            <h2>Results</h2>
            <div className="results">
              {project.results.map((r) => (
                <div key={r.label}>
                  <div className="result__value">{r.value}</div>
                  <div className="result__label">{r.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="gallery">
        {project.gallery.map((g, i) => (
          <PlaceholderImage
            key={i}
            variant={g}
            label={`${project.title} — gallery image ${i + 1} placeholder`}
          />
        ))}
      </div>

      <blockquote className="case__quote">
        <p>“{project.quote.text}”</p>
        <cite>
          {project.quote.name}, {project.quote.role}
        </cite>
      </blockquote>

      <div className="case__foot">
        <Link to={`/work/${next.slug}`} className="case__next">
          <span className="case__next-label">Next project</span>
          <span className="case__next-title">
            {next.client} — {next.title}
          </span>
        </Link>
        <Link to="/contact" className="btn btn--primary">
          Start a project like this
        </Link>
      </div>
    </article>
  );
}
