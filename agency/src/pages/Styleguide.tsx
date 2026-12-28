import { Link } from "react-router-dom";

const swatches = [
  { name: "Background", hex: "#e9e9ec", color: "#e9e9ec" },
  { name: "Surface", hex: "#ffffff", color: "#ffffff" },
  { name: "Ink", hex: "#111113", color: "#111113" },
  { name: "Muted", hex: "#6d6d76", color: "#6d6d76" },
  { name: "Accent", hex: "#e8422a", color: "#e8422a" },
];

export default function Styleguide() {
  return (
    <>
      <section className="container page-head">
        <p className="eyebrow">Reference</p>
        <h1 className="page-title">Style guide.</h1>
        <p className="page-lead">
          The core tokens behind the site: colour, type, buttons and radii.
        </p>
      </section>

      <section className="container pb-section">
        <div className="sg-block" style={{ borderTop: 0 }}>
          <h2>Colours</h2>
          <div className="swatches">
            {swatches.map((s) => (
              <div className="swatch" key={s.name}>
                <div className="swatch__color" style={{ background: s.color }} />
                <div className="swatch__name">{s.name}</div>
                <div className="swatch__hex">{s.hex}</div>
              </div>
            ))}
          </div>
          <p className="page-lead" style={{ marginTop: 16, fontSize: 14 }}>
            Change the accent colour in one place: <code>--accent</code> in{" "}
            <code>src/styles/global.css</code>.
          </p>
        </div>

        <div className="sg-block">
          <h2>Type scale</h2>
          <div className="type-row">
            <span className="type-row__label">Display</span>
            <span className="slogan" style={{ fontSize: "clamp(2.2rem, 5vw, 4rem)" }}>
              Design that moves
            </span>
          </div>
          <div className="type-row">
            <span className="type-row__label">Heading 1</span>
            <span className="page-title" style={{ fontSize: "clamp(2rem, 4vw, 3.2rem)" }}>
              A clear, bold heading
            </span>
          </div>
          <div className="type-row">
            <span className="type-row__label">Heading 2</span>
            <span className="section-title" style={{ fontSize: "clamp(1.6rem, 3vw, 2.4rem)" }}>
              A section heading
            </span>
          </div>
          <div className="type-row">
            <span className="type-row__label">Body</span>
            <span className="body-copy" style={{ fontSize: 17 }}>
              Body text sits at 17px with open line height for comfortable reading.
            </span>
          </div>
          <div className="type-row">
            <span className="type-row__label">Label</span>
            <span className="eyebrow" style={{ marginBottom: 0 }}>
              Small uppercase label
            </span>
          </div>
        </div>

        <div className="sg-block">
          <h2>Buttons</h2>
          <div className="btn-row">
            <Link to="/contact" className="btn btn--primary">
              Primary button
            </Link>
            <button type="button" className="btn btn--ghost">
              Ghost button
            </button>
            <Link to="/contact" className="btn btn--primary btn--sm">
              Small primary
            </Link>
            <Link to="/contact" className="btn btn--ghost btn--sm">
              Small ghost
            </Link>
          </div>
        </div>

        <div className="sg-block">
          <h2>Radii</h2>
          <div className="radius-row">
            <div className="radius-box" style={{ borderRadius: 10 }}>
              Small
            </div>
            <div className="radius-box" style={{ borderRadius: 18 }}>
              Medium
            </div>
            <div className="radius-box" style={{ borderRadius: 28 }}>
              Large
            </div>
            <div className="radius-box" style={{ borderRadius: 999 }}>
              Pill
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
