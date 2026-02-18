export interface AutoInsight {
    domain: string;
    brief: {
        label: string;
        description: string;
        scope: string;
    }[];
    drivers?: {
        metric: string;
        period: string;
        delta: string;
        current_val: string;
        items: {
            name: string;
            value: string;
            description: string;
        }[];
    };
    focus_chart?: {
        type: "trend" | "bar";
        title: string;
        data: any[];
    };
    forecast?: {
        available: boolean;
        metric: string;
        series: {
            date: string;
            value: number;
            lower: number;
            upper: number;
        }[];
    };
    data_health: {
        missing_cols: { col: string; count: number }[];
        duplicates: number;
    };
    suggested_questions: string[];
}

export interface ExcelInsight {
    insight_type: "summary" | "top_n" | "trend" | "grouped" | "unknown";
    headline: string;
    primary_value?: string;
    subtext?: string;
    context?: string[];
    explanation?: string;
    breakdown?: {
        chart_type?: "bar" | "line";
        data?: any[];
        table?: {
            headers: string[];
            rows: any[][];
        };
    };
}
