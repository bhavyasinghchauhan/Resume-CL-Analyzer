'use client';

import type { CompareChange } from '@/types';

interface ComparisonTableProps {
  changes: CompareChange[];
}

export default function ComparisonTable({ changes }: ComparisonTableProps) {
  if (!changes || changes.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
        No comparison data available.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th scope="col" className="w-12 px-4 py-3 font-semibold">#</th>
              <th scope="col" className="px-4 py-3 font-semibold">Original</th>
              <th scope="col" className="px-4 py-3 font-semibold">Improved</th>
              <th scope="col" className="px-4 py-3 font-semibold">Why it&apos;s better</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {changes.map((c, i) => (
              <tr key={i} className="align-top hover:bg-slate-50">
                <td className="px-4 py-4 font-mono text-slate-400">{i + 1}</td>
                <td className="px-4 py-4 text-slate-700">
                  <span className="block rounded-md bg-red-50 px-3 py-2 text-red-900">
                    {c.original}
                  </span>
                </td>
                <td className="px-4 py-4 text-slate-700">
                  <span className="block rounded-md bg-emerald-50 px-3 py-2 text-emerald-900">
                    {c.updated}
                  </span>
                </td>
                <td className="px-4 py-4 text-slate-600">{c.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
