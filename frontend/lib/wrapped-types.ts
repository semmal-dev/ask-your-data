export type SlideType =
    | 'intro'
    | 'hero_metric'
    | 'trend'
    | 'driver'
    | 'breakdown'
    | 'forecast'
    | 'health'
    | 'closing';

export interface WrappedSlide {
    id: string;
    type: SlideType;
    title?: string;
    subtitle?: string;
    // Specific data for each slide type
    metricValue?: string;
    metricLabel?: string;
    chartData?: any[];
    items?: { name: string; value: string; delta?: string }[];
    healthStats?: { duplicates: number; missing: { col: string, count: number }[] };
    forecast?: {
        start: string;
        end: string;
        metric: string;
    };
    colorTheme?: string; // e.g. "indigo", "purple", "pink"
}

export interface WrappedStoryModel {
    datasetName: string;
    domain: string;
    slides: WrappedSlide[];
    suggestedQuestions: string[];
}
