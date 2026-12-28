# [YOUR BRAND] — Creative agency site

React + Vite + TypeScript site with client-side routing (React Router) and plain CSS.

## Edit content

All text, services, projects, testimonials and contact details live in:

```
src/content.ts
```

Change these placeholders:

- `site.brand` — your brand name
- `site.contactEmail`, `site.location`, `site.city`, `site.hours`
- `services` — your service list
- `projects` — your projects and case studies
- `testimonials`, `rating`, `clients`, `studio`, `careers`

## Change the accent colour

Edit one variable in `src/styles/global.css`:

```css
--accent: #e8422a; /* replace with your HEX */
```

The default is a warm orange-red. Also update `--accent-hover` if needed.

## Images

All images are neutral placeholder gradients/shapes (`src/components/PlaceholderImage.tsx`)
until you add your own photos. Swap the component with an `<img>` when ready.

## Scripts

```bash
npm install
npm run dev        # local dev server
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + production build to dist/
npm run preview    # preview build
npm run deploy     # build + deploy to Cloudflare Pages (project: agency-site)
```

## Cloudflare Pages

- `wrangler.toml` sets `pages_build_output_dir = "dist"`.
- `public/_redirects` sends every route to `/index.html` so client-side routes work on refresh.
- First deploy: `npx wrangler pages deploy dist --project-name=agency-site` (create the project if asked).

## Structure

```
src/
  content.ts             all editable copy and data
  styles/global.css      design tokens + all styles
  components/            Layout, Header, Footer, CountUp, Reveal, PlaceholderImage
  pages/                 Home, Work, CaseStudy, Services, Studio, Contact, Careers, Styleguide
  App.tsx                routes
  main.tsx               entry
```
