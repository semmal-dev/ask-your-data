'use client';

import InsightCard from '@/components/insight/InsightCard';
import { ExcelInsight } from '@/lib/insight-types';

const MOCKS: ExcelInsight[] = [
    {
        insight_type: "summary",
        headline: "Total sales",
        primary_value: "₹15,086",
        subtext: "Dec 2 - Dec 8",
        context: ["Last 7 days", "All categories"],
        explanation: "Calculated directly from data"
    },
    {
        insight_type: "top_n",
        headline: "Top 3 products by revenue",
        subtext: "Account for 45% of total",
        context: ["Top 3", "By Revenue"],
        breakdown: {
            chart_type: "bar",
            data: [{ name: "Laptop", value: 5000 }, { name: "Phone", value: 3000 }, { name: "Watch", value: 1500 }],
            table: {
                headers: ["Product", "Revenue"],
                rows: [["Laptop", 5000], ["Phone", 3000], ["Watch", 1500]]
            }
        }
    },
    {
        insight_type: "trend",
        headline: "Revenue Trend",
        subtext: "Last 6 months",
        context: ["Monthly"],
        breakdown: {
            chart_type: "line",
            data: [
                { month: "Jan", val: 100 }, { month: "Feb", val: 120 }, { month: "Mar", val: 115 },
                { month: "Apr", val: 140 }, { month: "May", val: 160 }, { month: "Jun", val: 190 }
            ],
            table: {
                headers: ["Month", "Val"],
                rows: [["Jan", 100]]
            }
        }
    }
];

export default function InsightDevPage() {
    return (
        <div className="min-h-screen bg-gray-50 p-10 space-y-8">
            <h1 className="text-2xl font-bold mb-8">Insight UI Dev Kit</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {MOCKS.map((insight, i) => (
                    <div key={i}>
                        <div className="text-xs font-mono text-gray-400 mb-2 uppercase tracking-widest">{insight.insight_type}</div>
                        <InsightCard insight={insight} />
                    </div>
                ))}
            </div>
        </div>
    );
}
