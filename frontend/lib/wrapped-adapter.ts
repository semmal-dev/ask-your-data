import { AutoInsight } from './insight-types';
import { DatasetProfile } from './types';
import { WrappedStoryModel, WrappedSlide } from './wrapped-types';

export function normalizeWrappedData(
    datasetName: string,
    profile: DatasetProfile,
    insights: AutoInsight
): WrappedStoryModel {
    const slides: WrappedSlide[] = [];

    // 1. Intro Slide
    slides.push({
        id: 'intro',
        type: 'intro',
        title: 'Your Data, Wrapped',
        subtitle: `Analyzing ${datasetName} • ${profile.row_count} Rows`,
        colorTheme: 'indigo'
    });

    // 2. Hero Metric (from Brief[0])
    if (insights.brief && insights.brief.length > 0) {
        const hero = insights.brief[0];
        slides.push({
            id: 'hero',
            type: 'hero_metric',
            title: hero.description,
            metricLabel: hero.scope,
            metricValue: hero.label,
            colorTheme: 'purple'
        });
    }

    // 3. Trend (from Focus Chart if type is trend)
    if (insights.focus_chart && insights.focus_chart.type === 'trend') {
        slides.push({
            id: 'trend',
            type: 'trend',
            title: insights.focus_chart.title,
            subtitle: "How it flowed over time",
            chartData: insights.focus_chart.data,
            colorTheme: 'blue'
        });
    }

    // 4. Drivers (from Drivers logic)
    if (insights.drivers) {
        slides.push({
            id: 'driver',
            type: 'driver',
            title: "What Changed?",
            subtitle: `${insights.drivers.delta} vs previous period`,
            items: insights.drivers.items.map(i => ({
                name: i.name,
                value: i.value,
                delta: i.description // "Top contributor"
            })),
            colorTheme: 'emerald'
        });
    }

    // 5. Breakdown (from Focus Chart if bar, or skipped)
    if (insights.focus_chart && insights.focus_chart.type === 'bar') {
        slides.push({
            id: 'breakdown',
            type: 'breakdown',
            title: insights.focus_chart.title,
            subtitle: "Top performers",
            chartData: insights.focus_chart.data,
            colorTheme: 'pink'
        });
    }

    // 6. Forecast
    if (insights.forecast && insights.forecast.available) {
        slides.push({
            id: 'forecast',
            type: 'forecast',
            title: "The Outlook",
            subtitle: `Forecast for next 7 days`,
            forecast: {
                start: "Tomorrow",
                end: "Next Week",
                metric: insights.forecast.metric
            },
            chartData: insights.forecast.series,
            colorTheme: 'cyan'
        });
    }

    // 7. Health
    slides.push({
        id: 'health',
        type: 'health',
        title: "Data Health Check",
        healthStats: insights.data_health,
        colorTheme: 'slate'
    });

    // 8. Closing
    slides.push({
        id: 'closing',
        type: 'closing',
        title: "That's a wrap!",
        subtitle: "Dig deeper with your own questions.",
        colorTheme: 'violet'
    });

    return {
        datasetName,
        domain: insights.domain,
        slides,
        suggestedQuestions: insights.suggested_questions || []
    };
}
