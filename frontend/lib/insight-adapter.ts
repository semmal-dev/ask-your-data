import { QueryResponse, QueryPlan } from './types';
import { ExcelInsight } from './insight-types';

export function adaptToInsight(res: any): ExcelInsight {
    // Determine plan and table from either QueryResponse or HistoryItem
    let plan = res.query_plan;
    let table = res.table;

    // If it's a history item (has queryplan_json), parse it
    if (!plan && res.queryplan_json && typeof res.queryplan_json === 'string') {
        try {
            plan = JSON.parse(res.queryplan_json);
        } catch (e) {
            console.error("Failed to parse query plan", e);
        }
    } else if (!plan && res.queryplan_json && typeof res.queryplan_json === 'object') {
        // Sometimes it might be pre-parsed
        plan = res.queryplan_json;
    }

    // If table is missing but table_json exists (history item)
    if ((!table || table.length === 0) && res.table_json) {
        try {
            table = JSON.parse(res.table_json);
        } catch (e) {
            console.error("Failed to parse table json", e);
            table = [];
        }
    }

    table = table || [];

    // Default Fallback
    const baseInsight: ExcelInsight = {
        insight_type: "unknown",
        headline: res.answer_text,
        context: [],
        explanation: "Calculated from your Excel data."
    };

    if (!plan) return baseInsight;

    // Helper to generate breakdown
    const getBreakdown = () => {
        if (!table || table.length === 0) return undefined;
        return {
            table: {
                headers: Object.keys(table[0]),
                rows: table.map((r: any) => Object.values(r))
            }
        };
    };

    // --- 1. SUMMARY (Single Value) ---
    if (table.length === 1 && Object.keys(table[0]).length === 1) {
        const key = Object.keys(table[0])[0];
        const val = table[0][key];

        return {
            insight_type: "summary",
            headline: key.replace(/_/g, ' '),
            primary_value: formatValue(val),
            subtext: "Computed from all rows",
            context: ["All rows"],
            explanation: "Calculated directly from your Excel data.",
            breakdown: getBreakdown() // Attach table even for single value
        };
    }

    // --- 2. TOP N / GROUPED ---
    if (plan.intent === 'top_n' || plan.intent === 'groupby' || plan.intent === 'summary') {
        if (table.length > 0) {
            const keys = Object.keys(table[0]);
            let dim = keys.find(k => typeof table[0][k] === 'string') || keys[0];
            let met = keys.find(k => typeof table[0][k] === 'number') || keys[1] || keys[0];

            const limit = plan.limit || table.length;
            let headline = `Top ${table.length} ${dim} by ${met}`;
            if (plan.intent === 'summary') headline = `${met} by ${dim}`;

            return {
                insight_type: "top_n",
                headline: capitalize(headline.replace(/_/g, ' ')),
                subtext: `${table.length} items found`,
                context: [`Top ${limit}`, "Sorted by value"],
                breakdown: {
                    chart_type: "bar",
                    data: table,
                    table: {
                        headers: keys,
                        rows: table.map((r: any) => keys.map((k: string) => r[k]))
                    }
                },
                explanation: "Calculated directly from your Excel data."
            };
        }
    }

    // --- 3. TREND ---
    if (plan.intent === 'trend' || (plan.time_grain && table.length > 1)) {
        return {
            insight_type: "trend",
            headline: `Trend over time`,
            subtext: `${table.length} data points`,
            context: ["Historical data"],
            breakdown: {
                chart_type: "line",
                data: table,
                table: {
                    headers: Object.keys(table[0]),
                    rows: table.map((r: any) => Object.values(r))
                }
            },
            explanation: "Calculated directly from your Excel data."
        };
    }

    // --- 4. FILTER / LIST (Fallback) ---
    // Only use answer_text if it's descriptive, otherwise use a generic 'Data Results'
    const isGeneric = res.answer_text.startsWith("Found ") && res.answer_text.endsWith(" rows.");

    return {
        insight_type: "grouped",
        headline: isGeneric ? "Here are the results you asked for:" : res.answer_text,
        subtext: `${table.length} rows found`,
        context: ["Filtered view"],
        breakdown: getBreakdown(),
        explanation: "Calculated directly from your Excel data."
    };
}

function formatValue(val: any): string {
    if (typeof val === 'number') {
        // Currency heuristic? If column name has 'price', 'cost', 'sales', 'revenue'
        // For now, just pretty print number
        if (val > 1000) return val.toLocaleString();
        return val.toString();
    }
    return String(val);
}

function capitalize(s: string) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}
