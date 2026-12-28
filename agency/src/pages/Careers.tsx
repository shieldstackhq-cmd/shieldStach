import { careers, site } from "../content";

export default function Careers() {
  return (
    <>
      <section className="container page-head">
        <p className="eyebrow">Careers</p>
        <h1 className="page-title">{careers.heading}</h1>
        <p className="page-lead">{careers.intro}</p>
      </section>

      <section className="container pb-section">
        <div className="roles">
          {careers.roles.map((r) => (
            <div className="role" key={r.title}>
              <div>
                <h2 className="role__title">{r.title}</h2>
                <p className="role__meta">
                  {r.type} · {r.location}
                </p>
              </div>
              <a
                href={`mailto:${site.contactEmail}?subject=${encodeURIComponent(
                  "Application — " + r.title
                )}`}
                className="btn btn--ghost btn--sm"
              >
                Apply
              </a>
            </div>
          ))}
        </div>

        <p className="page-lead" style={{ marginTop: 28 }}>
          Nothing fits right now? Send an open application to{" "}
          <a className="inline-link" href={`mailto:${site.contactEmail}`}>
            {site.contactEmail}
          </a>
          .
        </p>
      </section>
    </>
  );
}
