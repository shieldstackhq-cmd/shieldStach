"use client";

export default function Table({
  headers,
  children,
  className = "",
}: {
  headers: string[];
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`overflow-x-auto rounded-xl border border-white/7 bg-[#111827] ${className}`}>
      <table className="w-full">
        <thead>
          <tr className="border-b border-white/7">
            {headers.map((h, i) => (
              <th
                key={i}
                className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/7">{children}</tbody>
      </table>
    </div>
  );
}