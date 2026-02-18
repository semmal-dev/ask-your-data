'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { datasets } from '@/lib/api';
import { Dataset, QAHistory } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import InsightCard from '@/components/insight/InsightCard';
import { adaptToInsight } from '@/lib/insight-adapter';
import AutoInsightsView from '@/components/auto-insights/AutoInsightsView';
import { SlideOver } from '@/components/ui/SlideOver';
import { Database, Table as TableIcon, FileText } from 'lucide-react';
import { cn } from '@/lib/utils'; // Assuming cn exists, else standard className string

export default function DatasetPage() {
    const params = useParams();
    const id = params?.id as string;

    const [dataset, setDataset] = useState<Dataset | null>(null);
    const [history, setHistory] = useState<QAHistory[]>([]);
    const [question, setQuestion] = useState('');
    const [loading, setLoading] = useState(false);
    const [asking, setAsking] = useState(false);
    const [showDataDetails, setShowDataDetails] = useState(false);
    const [activeTab, setActiveTab] = useState<'schema' | 'preview'>('schema');
    const bottomRef = useRef<HTMLDivElement>(null);

    // Handler for auto-suggestions
    const handleSuggestion = (q: string) => {
        setQuestion(q);
        // Optional: auto-submit? Let's just fill for now as per "Click fills input"
    };

    useEffect(() => {
        if (id) {
            loadData();
        }
    }, [id]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [d, h] = await Promise.all([
                datasets.get(id),
                datasets.getHistory(id)
            ]);
            setDataset(d);
            setHistory(h.reverse());
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleAsk = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!question.trim()) return;

        setAsking(true);
        const q = question;
        setQuestion('');

        try {
            await datasets.ask(id, q);
            const h = await datasets.getHistory(id);
            setHistory(h.reverse());
        } catch (err) {
            alert("Failed to get answer");
        } finally {
            setAsking(false);
            setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        }
    };

    if (loading) return (
        <div className="flex items-center justify-center h-screen bg-gray-50">
            <div className="animate-pulse text-indigo-600 font-medium">Loading dataset...</div>
        </div>
    );
    if (!dataset) return <div className="p-10">Dataset not found</div>;

    const profile = dataset.profile;
    const schema = profile ? JSON.parse(profile.schema_json) : {};
    const preview = profile ? JSON.parse(profile.preview_json) : [];

    return (
        <div className="flex flex-col h-screen bg-gray-50/50">
            {/* Header */}
            <header className="bg-white/80 backdrop-blur-md border-b p-4 flex justify-between items-center shrink-0 sticky top-0 z-20">
                <div>
                    <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                        {dataset.name}
                    </h1>
                    <div className="text-xs text-gray-400 font-medium mt-0.5">
                        {dataset.original_filename} • {profile?.row_count.toLocaleString()} rows
                    </div>
                </div>

                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDataDetails(true)}
                    className="gap-2 text-gray-600 border-gray-200 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                >
                    <Database size={14} />
                    Data Profile
                </Button>
            </header>

            <div className="flex flex-1 overflow-hidden relative">

                {/* Main Chat Area */}
                <main className="flex-1 flex flex-col min-w-0 w-full bg-white shadow-sm">
                    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-8 scroll-smooth">

                        {/* Auto Insights Layer */}
                        <AutoInsightsView datasetId={id} onQuestionClick={handleSuggestion} />

                        {history.map((item) => (
                            <div key={item.id} className="space-y-4 animate-fade-in">
                                {/* User Question */}
                                <div className="flex justify-end">
                                    <div className="bg-gradient-to-br from-indigo-600 to-purple-700 text-white rounded-2xl rounded-tr-sm px-5 py-3 max-w-[85%] shadow-md shadow-indigo-100 text-sm md:text-base leading-relaxed">
                                        {item.question}
                                    </div>
                                </div>

                                {/* Assistant Answer */}
                                <div className="flex justify-start w-full">
                                    <InsightCard insight={adaptToInsight(item as any)} />
                                </div>
                            </div>
                        ))}
                        <div ref={bottomRef} />
                    </div>

                    {/* Input Area */}
                    <div className="p-4 bg-white border-t border-gray-100">
                        <form onSubmit={handleAsk} className="flex gap-3 relative">
                            <Input
                                value={question}
                                onChange={e => setQuestion(e.target.value)}
                                placeholder="Ask a question about your data..."
                                disabled={asking}
                                className="flex-1 h-12 pl-4 pr-12 rounded-xl text-base bg-gray-50 border-gray-200 focus:bg-white transition-all shadow-sm"
                            />
                            <Button
                                type="submit"
                                disabled={asking || !question.trim()}
                                className="absolute right-2 top-2 h-8 w-8 p-0 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all hover:scale-105"
                            >
                                {asking ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <div className="text-xs font-bold">→</div>}
                            </Button>
                        </form>
                        <div className="text-[10px] text-center text-gray-300 mt-2 font-medium">
                            AI can make mistakes. Verify important information.
                        </div>
                    </div>
                </main>
            </div>

            {/* Slide-over Panel for Data Details */}
            <SlideOver
                isOpen={showDataDetails}
                onClose={() => setShowDataDetails(false)}
                title="Data Profile"
            >
                {/* Tabs */}
                <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg mb-6">
                    <button
                        onClick={() => setActiveTab('schema')}
                        className={cn(
                            "flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-all",
                            activeTab === 'schema' ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                        )}
                    >
                        <FileText size={14} /> Schema
                    </button>
                    <button
                        onClick={() => setActiveTab('preview')}
                        className={cn(
                            "flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-all",
                            activeTab === 'preview' ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                        )}
                    >
                        <TableIcon size={14} /> Preview
                    </button>
                </div>

                {activeTab === 'schema' ? (
                    <div className="space-y-3">
                        {Object.entries(schema).map(([col, type]) => (
                            <div key={col} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100 hover:border-indigo-100 transition-colors">
                                <span className="font-mono text-sm font-semibold text-gray-700 truncate" title={col}>{col}</span>
                                <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-500 bg-indigo-50 px-2 py-1 rounded">{String(type)}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="overflow-x-auto border rounded-xl shadow-sm">
                        <table className="text-xs w-full text-left">
                            <thead className="bg-gray-50 text-gray-500 font-medium">
                                <tr className="border-b border-gray-100">
                                    {Object.keys(schema).slice(0, 4).map(k => (
                                        <th key={k} className="p-3 whitespace-nowrap">{k}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {preview.slice(0, 10).map((row: any, i: number) => (
                                    <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                                        {Object.keys(schema).slice(0, 4).map(k => (
                                            <td key={k} className="p-3 whitespace-nowrap truncate max-w-[120px] text-gray-600 font-mono">
                                                {String(row[k])}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="p-2 text-center text-xs text-gray-400 bg-gray-50 border-t">
                            Showing first 10 rows
                        </div>
                    </div>
                )}
            </SlideOver>
        </div>
    );
}

