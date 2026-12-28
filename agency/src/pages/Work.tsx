import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { projects } from "../content";
import { PlaceholderImage } from "../components/PlaceholderImage";
import { Reveal } from "../components/Reveal";

export default function Work() {
  const allTags = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((p) => p.tags.forEach((t) => set.add(t)));
    return ["All", ...Array.from(set)];
  }, []);

  const [active, setActive] = useState("All");
  const filtered = active === "All" ? projects : projects.filter((p) => p.tags.includes(active));

  return (
    <>
      <section className="container page-head">
        <p className="eyebrow">Portfolio</p>
        <h1 className="page-title">Work we are proud of.</h1>
        <p className="page-lead">
          Brand, digital and motion projects made with founders and teams who care about the
          details.
        </p>
      </section>

      <section className="container pb-section" aria-label="Project list">
        <div className="filters" role="group" aria-label="Filter projects by tag">
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`filter ${active === tag ? "is-active" : ""}`.trim()}
              aria-pressed={active === tag}
              onClick={() => setActive(tag)}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="work-grid">
          {filtered.map((p, i) => (
            <Reveal key={p.slug} delay={(i % 2) * 80}>
              <Link to={`/work/${p.slug}`} className="project-card">
                <div className="project-card__media">
                  <PlaceholderImage variant={p.cover} label={`${p.title} — project image placeholder`} />
                </div>
                <div className="project-card__meta">
                  <span>{p.client}</span>
                  <span>{p.year}</span>
                </div>
                <h2 className="project-card__title">{p.title}</h2>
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
      </section>
    </>
  );
}
