import React, { useState } from 'react';
import { ExcelInsight } from '@/lib/insight-types';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

// --- SUB-COMPONENTS ---

function InsightHero({ insight }: { insight: ExcelInsight }) {
    const hasValue = !!insight.primary_value;
    return (
        <div className="mb-4">
            {hasValue ? (
                <>
                    <div className="text-4xl font-semibold text-gray-900 tracking-tight">
                        {insight.primary_value}
                    </div>
                    <div className="text-base text-gray-600 mt-1 font-medium">
                        {insight.headline}
                    </div>
                </>
            ) : (
                <div className="text-2xl font-semibold text-gray-900 leading-tight">
                    {insight.headline}
                </div>
            )}
            {insight.subtext && (
                <div className="text-sm text-gray-400 mt-1">{insight.subtext}</div>
            )}
        </div>
    );
}

function ContextChips({ chips }: { chips?: string[] }) {
    if (!chips?.length) return null;
    return (
        <div className="flex gap-2 mb-4 flex-wrap">
            {chips.map((chip, i) => (
                <span key={i} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full font-medium">
                    {chip}
                </span>
            ))}
        </div>
    );
}

function MiniTable({ table }: { table: { headers: string[], rows: any[][] } }) {
    if (!table) return null;
    return (
        <div className="overflow-hidden rounded-lg border border-gray-100 mt-4">
            <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-500 font-medium">
                    <tr>
                        {table.headers.map((h, i) => <th key={i} className="px-4 py-2 font-normal">{h}</th>)}
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                    {table.rows.slice(0, 5).map((row, i) => (
                        <tr key={i}>
                            {row.map((cell, j) => <td key={j} className="px-4 py-2 text-gray-700">{cell}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
            {table.rows.length > 5 && (
                <div className="px-4 py-2 text-xs text-gray-500 bg-gray-50 text-center font-medium border-t border-gray-100">
                    + {table.rows.length - 5} more rows
                </div>
            )}
        </div>
    );
}

function InsightChart({ insight }: { insight: ExcelInsight }) {
    if (!insight.breakdown?.data || insight.breakdown.data.length === 0) return null;
    const type = insight.breakdown.chart_type || "bar";
    const data = insight.breakdown.data;

    // Heuristic: find keys
    const keys = Object.keys(data[0]);
    // Assume 1st string is X, 1st number is Y
    const xKey = keys.find(k => typeof data[0][k] === 'string') || keys[0];
    const yKey = keys.find(k => typeof data[0][k] === 'number') || keys[1] || keys[0];

    return (
        <div className="h-64 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
                {type === 'bar' ? (
                    <BarChart data={data}>
                        <XAxis dataKey={xKey} hide axisLine={false} tickLine={false} />
                        <Tooltip cursor={{ fill: '#f3f4f6' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Bar dataKey={yKey} fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={40} />
                    </BarChart>
                ) : (
                    <LineChart data={data}>
                        <XAxis dataKey={xKey} hide axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Line type="monotone" dataKey={yKey} stroke="#4f46e5" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                )}
            </ResponsiveContainer>
        </div>
    )
}

function TrustNote() {
    return (
        <div className="mt-6 pt-4 border-t border-gray-50 flex items-center gap-1.5 text-xs text-gray-300">
            Calculated directly from your Excel data.
        </div>
    );
}

// --- MAIN COMPONENT ---

export default function InsightCard({ insight }: { insight: ExcelInsight }) {
    const [expanded, setExpanded] = useState(true);
    const hasBreakdown = !!insight.breakdown;

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 max-w-2xl transition-all hover:shadow-md animate-fade-in w-full">
            <InsightHero insight={insight} />
            <ContextChips chips={insight.context} />

            {hasBreakdown && (
                <div className="mt-4 border-t border-gray-50 pt-4">
                    <button
                        onClick={() => setExpanded(!expanded)}
                        className="flex items-center gap-1.5 text-xs text-gray-400 font-medium hover:text-indigo-600 transition-colors uppercase tracking-wider mb-2"
                    >
                        {expanded ? "Hide Details" : "Show Details"}
                        {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>

                    {expanded && (
                        <div className="mt-4">
                            {insight.breakdown?.chart_type ? (
                                <InsightChart insight={insight} />
                            ) : insight.breakdown?.table ? (
                                <MiniTable table={insight.breakdown.table} />
                            ) : (
                                <div className="p-4 text-center text-gray-400 text-sm bg-gray-50 rounded-lg">
                                    No detailed breakdown available.
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            <TrustNote />
        </div>
    );
}
