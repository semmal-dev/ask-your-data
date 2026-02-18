import React, { useState, useEffect } from 'react';
import { AutoInsight } from '@/lib/insight-types';
import { datasets } from '@/lib/api';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, LineChart, Line, YAxis, CartesianGrid } from 'recharts';
import { Sparkles, TrendingUp, AlertTriangle, ArrowRight, Activity, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GlassCard } from '@/components/ui/GlassCard';

interface Props {
    datasetId: string;
    onQuestionClick: (q: string) => void;
}

export default function AutoInsightsView({ datasetId, onQuestionClick }: Props) {
    const [data, setData] = useState<AutoInsight | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [expanded, setExpanded] = useState(true);

    useEffect(() => {
        datasets.getAutoInsights(datasetId)
            .then(setData)
            .catch(err => {
                console.error(err);
                setError('Could not load insights');
            })
            .finally(() => setLoading(false));
    }, [datasetId]);

    if (loading) return (
        <div className="flex flex-col items-center justify-center p-12 space-y-4 animate-pulse">
            <Sparkles className="w-8 h-8 text-indigo-400 animate-spin-slow" />
            <p className="text-sm text-indigo-900/60 font-medium">Analyzing table structure...</p>
        </div>
    );
    if (!data) return null;

    return (
        <div className="mb-8 animate-fade-in">
            {/* Header */}
            <div className="flex justify-between items-end mb-6 px-1">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <Sparkles className="text-indigo-500 w-4 h-4" />
                        <span className="text-xs font-bold tracking-wider text-indigo-500 uppercase">AI Intelligence</span>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Executive Summary</h2>
                </div>

                <a
                    href={`/datasets/${datasetId}/wrapped`}
                    className="group flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full text-sm font-medium shadow-lg shadow-indigo-200 hover:shadow-indigo-300 transition-all hover:-translate-y-0.5"
                >
                    <Sparkles size={14} className="text-indigo-100" />
                    <span>View Story</span>
                </a>
            </div>

            {/* BENTO GRID LAYOUT */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-6">

                {/* 1. Brief Cards (Top Row) */}
                {data.brief.map((item, i) => (
                    <GlassCard key={i} hoverEffect className="md:col-span-1 flex flex-col justify-between min-h-[140px]">
                        <div>
                            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">{item.description}</p>
                            <h3 className="text-3xl font-extrabold text-gray-900 tracking-tighter">
                                {item.label}
                            </h3>
                        </div>
                        <div className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-1 rounded-md w-fit mt-3">
                            {item.scope}
                        </div>
                    </GlassCard>
                ))}

                {/* Filler for 4th column if only 3 items, or make one span 2 */}
                {data.brief.length < 4 && (
                    <GlassCard className="md:col-span-1 bg-gradient-to-br from-indigo-500 to-purple-600 text-white border-none flex flex-col justify-center items-center text-center p-6">
                        <div className="opacity-80 text-xs font-medium uppercase tracking-wider mb-1">Detected Domain</div>
                        <div className="text-xl font-bold">{data.domain.replace(/_/g, ' ')}</div>
                    </GlassCard>
                )}

                {/* 2. Main Focus Chart (Large) */}
                {data.focus_chart && (
                    <GlassCard className={cn("md:col-span-3 min-h-[300px]", !data.drivers && "md:col-span-4")}>
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">{data.focus_chart.title}</h3>
                                <p className="text-sm text-gray-500">Key trend detected in your data</p>
                            </div>
                            <div className="bg-gray-100 p-1.5 rounded-lg">
                                {data.focus_chart.type === 'trend' ? <Activity size={16} className="text-gray-500" /> : <TrendingUp size={16} className="text-gray-500" />}
                            </div>
                        </div>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                {data.focus_chart.type === 'trend' ? (
                                    <LineChart data={data.focus_chart.data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                        <defs>
                                            <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                        <XAxis dataKey="date" hide axisLine={false} tickLine={false} />
                                        <YAxis hide axisLine={false} tickLine={false} />
                                        <Tooltip
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                            cursor={{ stroke: '#cbd5e1', strokeWidth: 1 }}
                                        />
                                        <Line type="monotone" dataKey="val" stroke="#6366f1" strokeWidth={3} dot={{ r: 4, fill: '#6366f1', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} fill="url(#colorVal)" />
                                    </LineChart>
                                ) : (
                                    <BarChart data={data.focus_chart.data}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                        <XAxis dataKey="label" hide axisLine={false} tickLine={false} />
                                        <Tooltip
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                            cursor={{ fill: '#f1f5f9' }}
                                        />
                                        <Bar dataKey="val" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={60} />
                                    </BarChart>
                                )}
                            </ResponsiveContainer>
                        </div>
                    </GlassCard>
                )}

                {/* 3. Drivers Panel */}
                {data.drivers && (
                    <GlassCard className="md:col-span-1 flex flex-col">
                        <div className="mb-4">
                            <div className="flex items-center gap-2 mb-1 text-green-600 font-semibold bg-green-50 w-fit px-2 py-1 rounded">
                                <TrendingUp size={14} />
                                <span className="text-xs">Growth Driver</span>
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">Movers</h3>
                        </div>

                        <div className="flex-1 flex flex-col justify-center items-center py-4">
                            <span className="text-4xl font-extrabold text-gray-900 tracking-tight">{data.drivers.delta}</span>
                            <span className="text-sm text-gray-500 mt-1">Change vs Last Period</span>
                        </div>

                        <div className="mt-auto pt-4 border-t border-gray-100">
                            <div className="text-xs text-center text-gray-400">
                                Analyzing {data.drivers.metric}
                            </div>
                        </div>
                    </GlassCard>
                )}

                {/* 4. Forecast or Health */}
                {data.forecast && (
                    <GlassCard className="md:col-span-2 relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <Calendar size={100} />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 mb-1">AI Forecast</h3>
                        <p className="text-sm text-gray-500 mb-4">Predicted trend for next 7 days</p>

                        <div className="h-32">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={data.forecast.series}>
                                    <Line type="monotone" dataKey="value" stroke="#8b5cf6" strokeWidth={2} dot={false} strokeDasharray="5 5" />
                                    <Line type="monotone" dataKey="upper" stroke="none" fill="#8b5cf6" fillOpacity={0.1} />
                                    <Line type="monotone" dataKey="lower" stroke="none" />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </GlassCard>
                )}

                {/* Data Health */}
                <GlassCard className={cn("md:col-span-2", !data.forecast && "md:col-span-4")}>
                    <div className="flex items-start gap-4 h-full">
                        <div className={cn("p-3 rounded-full flex-shrink-0", data.data_health.duplicates > 0 ? "bg-amber-100 text-amber-600" : "bg-green-100 text-green-600")}>
                            {data.data_health.duplicates > 0 ? <AlertTriangle size={20} /> : <Sparkles size={20} />}
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-gray-900">Data Quality Score</h3>
                            <p className="text-sm text-gray-500 mt-1">
                                {data.data_health.duplicates === 0 && data.data_health.missing_cols.length === 0
                                    ? "Your dataset is perfectly clean. Great job!"
                                    : `${data.data_health.duplicates} duplicates and ${data.data_health.missing_cols.reduce((acc, curr) => acc + curr.count, 0)} missing values detected.`}
                            </p>
                        </div>
                    </div>
                </GlassCard>

            </div>

            {/* 5. Suggestions */}
            <div className="mt-8">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Recommended Actions</h3>
                <div className="flex flex-wrap gap-3">
                    {data.suggested_questions.map((q, i) => (
                        <button
                            key={i}
                            onClick={() => onQuestionClick(q)}
                            className="group px-5 py-2.5 bg-white border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 text-gray-600 text-sm font-medium rounded-xl transition-all shadow-sm hover:shadow hover:-translate-y-0.5 flex items-center gap-2"
                        >
                            {q}
                            <ArrowRight className="w-3.5 h-3.5 text-indigo-400 group-hover:translate-x-1 transition-transform" />
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
