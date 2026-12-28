"use client";

import Image from "next/image";
import { Reveal } from "./Reveal";

const services = [
  {
    num: "01",
    title: "QUESTIONNAIRE AUTO-ANSWER",
    desc: "Paste any security question. Get a template answer with a 0–100 template match score and the framework control it maps to.",
    bg: "bg-[#6B21FF]",
    text: "text-white",
    descColor: "text-white/85",
    image: "/images/service-questionnaire.webp",
    imageAlt: "Glass checklist panels linked to filled security documents",
    imgBorder: "border-white/15",
    span: "md:col-span-2 md:row-span-2",
  },
  {
    num: "02",
    title: "OWASP TOP 10 SCAN",
    desc: "Header checks, canary injection probes, exposed manifest detection, auth cookie flags.",
    bg: "bg-white",
    text: "text-[#0A0A0A]",
    descColor: "text-[#0A0A0A]/70",
    image: "/images/service-scan.webp",
    imageAlt: "Magnifying glass over code panels and violet radar rings",
    imgBorder: "border-black/[0.06]",
    span: "md:col-span-1",
  },
  {
    num: "03",
    title: "DEVELOPER-NATIVE DELIVERY",
    desc: "CLI + GitHub Action posts findings as a PR comment.",
    bg: "bg-white",
    text: "text-[#0A0A0A]",
    descColor: "text-[#0A0A0A]/70",
    image: "/images/service-delivery.webp",
    imageAlt: "Code panel sending a pull request comment to a repository",
    imgBorder: "border-black/[0.06]",
    span: "md:col-span-1",
  },
  {
    num: "04",
    title: "COMPLIANCE TASK TRACKER",
    desc: "SOC 2, GDPR, HIPAA checklists with status toggles and progress.",
    bg: "bg-[#0A0A0A]",
    text: "text-[#F5F3EF]",
    descColor: "text-[#F5F3EF]/75",
    image: "/images/service-compliance.webp",
    imageAlt: "Stacked glass compliance checklists with violet check marks",
    imgBorder: "border-white/10",
    border: "border border-white/10",
    span: "md:col-span-2",
  },
];

export function Services() {
  return (
    <section id="product" className="grid gap-2">
      <div className="flex flex-col gap-6 rounded-[30px] bg-[#0D0D12] p-6 text-white sm:p-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-4 text-[12px] uppercase tracking-[0.25em] text-[#A78BFA]">
            Product
          </p>
          <h2 className="font-display text-[clamp(2.5rem,5vw,5rem)] leading-[1.0] tracking-[-0.03em]">
            Two things buyers ask for in a review.
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 mt-8">
          <div>
            <p className="text-sm text-white/60 uppercase tracking-[0.1em] mb-3">A customer sent a security questionnaire</p>
            <p className="text-white/60 text-sm">Paste the questions. ShieldX returns template answers with a match score. You review and approve each one before it goes back to the customer.</p>
            <a href="/dashboard/questionnaire" className="text-[#A78BFA] hover:text-[#C4B5FD] underline text-sm mt-2 inline-block">See the questionnaire flow →</a>
          </div>
          <div>
            <p className="text-sm text-white/60 uppercase tracking-[0.1em] mb-3">A customer asked for evidence</p>
            <p className="text-white/60 text-sm">ShieldX scans your app, tracks readiness against the frameworks the customer named, and generates a public Trust Center link you send back. The customer sees your Trust Score, compliance coverage, and approved answers — not a spreadsheet.</p>
            <a href="/trust/demo" className="text-[#A78BFA] hover:text-[#C4B5FD] underline text-sm mt-2 inline-block">See a sample Trust Center →</a>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-3 md:auto-rows-[minmax(280px,auto)]">
        {services.map((s, i) => (
          <Reveal key={s.num} delay={i * 80} className={`h-full ${s.span}`}>
            <div
              className={[
                "relative flex h-full flex-col overflow-hidden rounded-[30px] p-6 sm:p-8",
                s.bg,
                s.text,
                s.border || "",
                ""
              ].join(" ")}
            >
              <div>
                <p className="mb-2 font-mono text-xs uppercase tracking-widest opacity-60">
                  {s.num}
                </p>
                <h3 className="break-words text-[20px] font-semibold leading-tight md:text-[24px]">
                  {s.title}
                </h3>
              </div>

              <p className={`mt-4 max-w-[48ch] text-sm leading-relaxed ${s.descColor}`}>
                {s.desc}
              </p>

              <div
                className={`relative mt-8 aspect-[16/10] w-full overflow-hidden rounded-[22px] border bg-[#0A0A0A] ${s.imgBorder}`}
              >
                <Image
                  src={s.image}
                  alt={s.imageAlt}
                  fill
                  sizes="(min-width: 768px) 45vw, 100vw"
                  className="object-cover transition duration-500 hover:scale-[1.03]"
                />
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}