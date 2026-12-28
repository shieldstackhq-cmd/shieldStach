"use client";

import { useState } from "react";
import { Reveal } from "./Reveal";

const faqs = [
  {
    q: "What is ShieldX?",
    a: "A security readiness tool that answers customer security questionnaires from a template library and scans your app for OWASP evidence.",
  },
  {
    q: "Does ShieldX certify SOC 2?",
    a: "No. ShieldX provides a readiness checklist and evidence. The audit is done by an independent auditor.",
  },
  {
    q: "Is the scan a penetration test?",
    a: "No. The scan runs 10 fetch-based OWASP checks. A pentest is manual and separate.",
  },
  {
    q: "What does the free plan include?",
    a: "1 scan per month, no card required. Questionnaire inbox, Trust Center preview, and compliance checklists are included.",
  },
  {
    q: "How does the Trust Center work?",
    a: "Publish a public page with your Trust Score, compliance coverage, and approved questionnaire answers. Share the link with a buyer instead of a spreadsheet.",
  },
  {
    q: "Does ShieldX replace a penetration test?",
    a: "No. ShieldX runs automated fetch-based OWASP checks and template-based questionnaire answers. It does not replace a manual penetration test or a full security assessment.",
  },
  {
    q: "What security frameworks does ShieldX cover?",
    a: "SOC 2, GDPR, and HIPAA checklists with status toggles and progress tracking. Evidence stays tenant-isolated.",
  },
  {
    q: "How does the questionnaire auto-answer work?",
    a: "Paste any security question. ShieldX returns a template answer with a 0–100 template match score and the framework control it maps to. Source is always template — never AI-generated.",
  },
  {
    q: "What does the OWASP scan check?",
    a: "Header checks, canary injection probes, exposed manifest detection, auth cookie flags, and exposed debug endpoints. Each finding ships with severity, endpoint, and a one-line fix.",
  },
  {
    q: "Is there a free plan?",
    a: "Yes. 1 free scan per month, no credit card required. Starter is $299/month flat — no per-seat pricing.",
  },
  {
    q: "Who is ShieldX for?",
    a: "1–50 person SaaS startups preparing for their first enterprise security review. No dedicated security team required.",
  },
];

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section id="faq" className="rounded-[30px] bg-[#F5F3EF] p-6 text-[#0A0A0A] sm:p-8 md:p-10">
      <div className="mb-8">
        <p className="mb-4 text-[12px] uppercase tracking-[0.25em] text-black/55">
          FAQ
        </p>
        <h2 className="font-display text-[clamp(2.5rem,5vw,5rem)] leading-[1.0] tracking-[-0.03em]">
          Questions buyers ask.
        </h2>
      </div>

      <div className="divide-y divide-black/10">
        {faqs.map((faq, i) => (
          <Reveal key={i} delay={i * 50}>
            <div className="py-6">
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                className="flex w-full items-center justify-between text-left"
                aria-expanded={openIndex === i}
              >
                <span className="text-[18px] font-medium text-[#0A0A0A]">{faq.q}</span>
                <span className="ml-4 text-2xl text-black/40 transition-transform duration-200" style={{ transform: openIndex === i ? "rotate(45deg)" : "rotate(0deg)" }}>
                  +
                </span>
              </button>
              {openIndex === i && (
                <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-black/60">
                  {faq.a}
                </p>
              )}
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}