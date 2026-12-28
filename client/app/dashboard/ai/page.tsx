"use client";

import { useState } from "react";
import Badge from "../../../components/dashboard/Badge";

export default function AiInventoryPage() {
  const systems = [
    { name: "Code Review Agent", provider: "OpenAI", data: "Code Snippets", zdr: "VERIFIED", risk: "High" },
    { name: "Questionnaire Assistant", provider: "Anthropic", data: "Questionnaire Text", zdr: "REVIEW", risk: "Medium" },
    { name: "Internal Classifier", provider: "Self-Hosted", data: "Customer Metadata", zdr: "VERIFIED", risk: "Low" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Security</p>
        <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-[1.05] mb-2">AI Inventory</h1>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">Active AI Models</p>
          <p className="font-mono text-3xl text-[#FAFAFA]">{systems.length}</p>
        </div>
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">Third-Party LLM APIs</p>
          <p className="font-mono text-3xl text-[#FAFAFA]">2</p>
        </div>
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">PII Training Opt-Out Verified</p>
          <p className="font-mono text-3xl text-[#FAFAFA]">1/2</p>
        </div>
      </div>

      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-3">AI Systems Registry</p>
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-[#27272A] text-[#A1A1AA] text-[11px] uppercase tracking-widest">
              <th className="text-left py-2 px-3">Feature / Agent Name</th>
              <th className="text-left py-2 px-3">Model Provider</th>
              <th className="text-left py-2 px-3">Data Sent</th>
              <th className="text-left py-2 px-3">Zero-Data-Retention</th>
              <th className="text-left py-2 px-3">Risk Tier</th>
            </tr>
          </thead>
          <tbody>
            {systems.map((s, i) => (
              <tr key={i} className="border-b border-[#27272A] last:border-0 hover:bg-[#18181F]">
                <td className="py-2 px-3 text-[#FAFAFA]">{s.name}</td>
                <td className="py-2 px-3 text-[#A1A1AA] text-[11px]">{s.provider}</td>
                <td className="py-2 px-3 text-[#A1A1AA] text-[11px]">{s.data}</td>
                <td className="py-2 px-3">
                  <Badge variant={s.zdr === "VERIFIED" ? "passed" : "medium"}>{s.zdr}</Badge>
                </td>
                <td className="py-2 px-3">
                  <Badge variant={s.risk.toLowerCase()}>{s.risk.toUpperCase()}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
