// ============================================================================
// SITE CONTENT — edit everything here.
// Replace [YOUR BRAND], [HEX], services, projects, contact details and images.
// ============================================================================

// Change the accent colour in one place: src/styles/global.css (--accent).
// Default: warm orange-red #e8422a.

export const site = {
  brand: "[YOUR BRAND]",
  contactEmail: "[your@email.com]",
  location: "[Your address, line 1]",
  city: "[City, postcode]",
  hours: "[Monday to Friday, 9:00–18:00]",

  hero: {
    statement: "We turn ambitious ideas into brands, products and campaigns people remember.",
    subheading: "A small independent studio for strategy, identity, design and motion.",
    ctaLabel: "Reach out",
  },

  slogan: "Design that moves people.",

  stats: [
    { prefix: "+ More than", value: 171, label: "Success projects" },
    { prefix: "+ More than", value: 114, label: "Product launches" },
    { prefix: "+ More than", value: 57, label: "Startups funded" },
  ],

  about:
    "We are a small team of designers, strategists and makers. We believe good work starts with listening carefully, asking better questions and giving ideas room to breathe. We partner with founders and teams who want design that feels considered, useful and unmistakably theirs.",

  cta: {
    heading: "Have a project in mind?",
    line: "Tell us what you are making. We reply to every brief within two working days.",
    button: "Start a project",
  },
};

export type Service = {
  title: string;
  short: string;
  description: string;
  deliverables: string[];
};

// PLACEHOLDER: replace with your own services.
export const services: Service[] = [
  {
    title: "Brand identity",
    short: "Strategy, naming and visual systems built to last.",
    description:
      "We start with the why, then build the language, logo, colour, type and guidelines that make the brand recognisable everywhere.",
    deliverables: ["Brand strategy", "Naming", "Logo and identity", "Brand guidelines"],
  },
  {
    title: "Web & product design",
    short: "Interfaces and websites that feel effortless and sharp.",
    description:
      "From first sketch to final build, we design clear, fast digital products and marketing sites that put the user first.",
    deliverables: ["UX flows", "UI design", "Design systems", "Web build"],
  },
  {
    title: "Motion & campaigns",
    short: "Movement, film and launch assets that stop the scroll.",
    description:
      "We give brands a voice in motion and help launches land with campaign ideas, social assets and short-form film.",
    deliverables: ["Campaign concept", "Motion graphics", "Social assets", "Launch toolkit"],
  },
];

export const approach = [
  {
    title: "Creative direction",
    desc: "One senior lead stays on the idea from the first workshop to the final file.",
  },
  {
    title: "Tailored design",
    desc: "Nothing off the shelf — every system is shaped around your brand and team.",
  },
  {
    title: "Rapid iteration",
    desc: "Weekly reviews and working prototypes, with decisions made together in the room.",
  },
  {
    title: "Measured launch",
    desc: "We agree the numbers that matter before launch, then report on them after.",
  },
];

export type Project = {
  slug: string;
  client: string;
  year: string;
  title: string;
  tags: string[];
  cover: number;
  services: string[];
  overview: string;
  challenge: string;
  approach: string;
  results: { value: string; label: string }[];
  gallery: number[];
  quote: { text: string; name: string; role: string };
};

// PLACEHOLDER: replace these four projects with your real work.
export const projects: Project[] = [
  {
    slug: "client-one-identity",
    client: "Client One",
    year: "2026",
    title: "A calm identity for a busy brand",
    tags: ["Branding", "Motion"],
    cover: 0,
    services: ["Brand strategy", "Identity", "Motion"],
    overview:
      "[Placeholder overview — replace with the real project story.] We helped Client One find a clear, confident voice and a visual system that works across every touchpoint.",
    challenge:
      "[Placeholder challenge] The existing brand felt loud and inconsistent. It was hard to tell what the company stood for, and every new asset looked like it came from a different team.",
    approach:
      "[Placeholder approach] We ran a short discovery sprints, simplified the message, and built a flexible identity with a small set of rules that anyone can use.",
    results: [
      { value: "3.2×", label: "Increase in qualified leads" },
      { value: "48%", label: "Faster time to launch" },
      { value: "4.9/5", label: "Client satisfaction" },
    ],
    gallery: [1, 2],
    quote: {
      text: "[Placeholder client quote — replace before launch]",
      name: "[Client Name]",
      role: "[Role, Company]",
    },
  },
  {
    slug: "client-two-product",
    client: "Client Two",
    year: "2026",
    title: "A digital product that feels simple",
    tags: ["Digital", "UX"],
    cover: 1,
    services: ["Product design", "UX research", "Web build"],
    overview:
      "[Placeholder overview — replace with the real project story.] A focused redesign that made a complex product feel easy to use from the first click.",
    challenge:
      "[Placeholder challenge] Users dropped off during onboarding. The interface had grown over time and no longer matched how people actually worked.",
    approach:
      "[Placeholder approach] We mapped the key journeys, cut unnecessary steps and built a clean design system the team can extend on its own.",
    results: [
      { value: "62%", label: "Fewer onboarding steps" },
      { value: "2.4×", label: "Faster task completion" },
      { value: "4.8/5", label: "Usability score" },
    ],
    gallery: [2, 3],
    quote: {
      text: "[Placeholder client quote — replace before launch]",
      name: "[Client Name]",
      role: "[Role, Company]",
    },
  },
  {
    slug: "client-three-campaign",
    client: "Client Three",
    year: "2025",
    title: "A launch campaign with real momentum",
    tags: ["Campaign", "Motion"],
    cover: 2,
    services: ["Campaign concept", "Motion", "Social"],
    overview:
      "[Placeholder overview — replace with the real project story.] A bold launch campaign that gave a new product a clear reason to be noticed.",
    challenge:
      "[Placeholder challenge] The launch date was close and the team needed a campaign that could work across social, film and out-of-home without losing its voice.",
    approach:
      "[Placeholder approach] We built one strong idea, then stretched it into a flexible toolkit of motion, stills and social formats.",
    results: [
      { value: "1.8M", label: "Campaign impressions" },
      { value: "31%", label: "Lift in brand recall" },
      { value: "12k", label: "New sign-ups" },
    ],
    gallery: [3, 4],
    quote: {
      text: "[Placeholder client quote — replace before launch]",
      name: "[Client Name]",
      role: "[Role, Company]",
    },
  },
  {
    slug: "client-four-website",
    client: "Client Four",
    year: "2025",
    title: "A website that says more with less",
    tags: ["Digital", "Branding"],
    cover: 3,
    services: ["Web design", "Copy direction", "Build"],
    overview:
      "[Placeholder overview — replace with the real project story.] A calm, editorial website that puts the story first and lets the work speak.",
    challenge:
      "[Placeholder challenge] The old site buried the best work under too much text, slow pages and a confusing menu.",
    approach:
      "[Placeholder approach] We cut the content to what matters, set a strong type system and built a fast, accessible site the team can update easily.",
    results: [
      { value: "+74%", label: "Increase in demo requests" },
      { value: "1.1s", label: "Average load time" },
      { value: "98", label: "Lighthouse accessibility" },
    ],
    gallery: [4, 5],
    quote: {
      text: "[Placeholder client quote — replace before launch]",
      name: "[Client Name]",
      role: "[Role, Company]",
    },
  },
];

// PLACEHOLDER: replace with real client quotes.
export const testimonials = [
  { quote: "[Client quote — replace before launch]", name: "[Client Name]", role: "[Role, Company]" },
  { quote: "[Client quote — replace before launch]", name: "[Client Name]", role: "[Role, Company]" },
  { quote: "[Client quote — replace before launch]", name: "[Client Name]", role: "[Role, Company]" },
  { quote: "[Client quote — replace before launch]", name: "[Client Name]", role: "[Role, Company]" },
];

export const rating = {
  score: "4.9 / 5",
  label: "average client rating across 140 projects",
};

// PLACEHOLDER: replace with real client or partner names.
export const clients = [
  "Acme",
  "Northstar",
  "Lumen",
  "Orbit",
  "Verve",
  "Cobalt",
  "Terra",
  "Halo",
  "Quill",
  "Monarch",
];

export const footer = {
  newsletterTitle: "Studio notes",
  newsletterText: "One email a month: new work, open roles, nothing else.",
  newsletterPlaceholder: "Email address",
  newsletterButton: "Subscribe",
  newsletterThanks: "Thanks — you are on the list.",
  explore: [
    { label: "Home", to: "/" },
    { label: "Work", to: "/work" },
    { label: "Services", to: "/services" },
    { label: "Studio", to: "/studio" },
    { label: "Careers", to: "/careers" },
    { label: "Start a project", to: "/contact" },
    { label: "Style guide", to: "/styleguide" },
  ],
  socials: [
    { label: "Instagram", href: "#" },
    { label: "Behance", href: "#" },
    { label: "LinkedIn", href: "#" },
    { label: "Dribbble", href: "#" },
  ],
};

// PLACEHOLDER: replace with your own studio information.
export const studio = {
  heading: "A small studio with a wide view.",
  intro:
    "We are designers, strategists and developers who like simple answers to hard questions.",
  story: [
    "[Placeholder studio story — replace with your own words.] We started [YOUR BRAND] to make design that feels human, clear and useful. Since then we have worked with founders, product teams and growing companies across many kinds of projects.",
    "Our approach is close and direct. You work with the same small team from start to finish, with no long chain of managers and no black boxes. We share work early, listen hard and make decisions together.",
    "We care about craft, but we care about outcomes more. Good design should be clear, fast, accessible and built to last after the launch day is over.",
  ],
  values: [
    {
      title: "Clarity first",
      text: "If an idea needs a long explanation, it is not ready yet. We keep working until it feels obvious.",
    },
    {
      title: "Made to last",
      text: "We build systems your team can run without us. No fragile files or secret tricks.",
    },
    {
      title: "No black boxes",
      text: "You see the work early and often. Every decision comes with a reason you can follow.",
    },
  ],
  team: [
    { name: "[Team Member]", role: "Founder & Creative Director", photo: 0 },
    { name: "[Team Member]", role: "Design Lead", photo: 1 },
    { name: "[Team Member]", role: "Developer", photo: 2 },
    { name: "[Team Member]", role: "Studio Manager", photo: 3 },
  ],
};

export const careers = {
  heading: "Work with us.",
  intro: "We are a small team, and every person shapes the work and the culture. Here is what is open right now.",
  roles: [
    { title: "Senior designer", type: "Full-time", location: "Remote / [City]" },
    { title: "Front-end developer", type: "Contract", location: "Remote" },
    { title: "Design intern", type: "Internship", location: "[City]" },
  ],
};
