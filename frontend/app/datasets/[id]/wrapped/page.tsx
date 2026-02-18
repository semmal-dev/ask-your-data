'use client';

import React, { useRef, useState, useEffect } from 'react';
import { AutoInsight } from '@/lib/insight-types';
import { WrappedStoryModel, WrappedSlide } from '@/lib/wrapped-types';
import { normalizeWrappedData } from '@/lib/wrapped-adapter';
import WrappedSlideComponent from '@/components/wrapped/WrappedSlide';
import { ArrowLeft, ChevronDown, ChevronUp, MessageSquare, Send } from 'lucide-react';
import { datasets } from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Dataset } from '@/lib/types';

export default function WrappedStoryPage() {
    const params = useParams();
    const id = params?.id as string;
    const router = useRouter();

    const [dataset, setDataset] = useState<Dataset | null>(null);
    const [model, setModel] = useState<WrappedStoryModel | null>(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const [question, setQuestion] = useState('');

    // Fetch Data
    useEffect(() => {
        if (!id) return;
        Promise.all([
            datasets.get(id),
            datasets.getAutoInsights(id)
        ]).then(([d, ins]) => {
            setDataset(d);
            setModel(normalizeWrappedData(d.name, d.profile!, ins));
        }).catch(err => console.error(err));
    }, [id]);

    // Scroll Snap Logic
    const containerRef = useRef<HTMLDivElement>(null);

    const handleScroll = () => {
        if (!containerRef.current) return;
        const h = window.innerHeight;
        const idx = Math.round(containerRef.current.scrollTop / h);
        if (idx !== activeIndex) setActiveIndex(idx);
    };

    const scrollToSlide = (idx: number) => {
        if (!containerRef.current) return;
        containerRef.current.scrollTo({
            top: idx * window.innerHeight,
            behavior: 'smooth'
        });
    }

    if (!model) return <div className="bg-black text-white h-screen flex items-center justify-center">Preparing your story...</div>;

    const currentSlide = model.slides[activeIndex];
    const themeColor = currentSlide?.colorTheme || 'indigo';

    // Tailwind map for themes
    const bgMap: Record<string, string> = {
        indigo: 'from-indigo-900 via-purple-900 to-black',
        purple: 'from-purple-900 via-fuchsia-900 to-black',
        blue: 'from-blue-900 via-cyan-900 to-black',
        emerald: 'from-emerald-900 via-teal-900 to-black',
        pink: 'from-pink-900 via-rose-900 to-black',
        cyan: 'from-cyan-900 via-blue-900 to-black',
        slate: 'from-slate-800 via-gray-900 to-black',
        violet: 'from-violet-900 via-indigo-900 to-black',
    };

    return (
        <div className="fixed inset-0 z-50 bg-black overflow-hidden font-sans">
            {/* 1. Background Layer */}
            <div className={cn("absolute inset-0 bg-gradient-to-br transition-colors duration-1000", bgMap[themeColor])} />

            {/* Noise & Texture */}
            <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'url("https://t3.ftcdn.net/jpg/03/54/27/38/360_F_354273826_Rz9o891E67a875k5d787071981048682.jpg")', backgroundSize: '200px' }} />

            {/* 2. Top Bar */}
            <div className="absolute top-0 inset-x-0 p-4 flex justify-between items-center z-50 text-white/50">
                <button onClick={() => router.back()} className="hover:text-white transition-colors bg-black/20 p-2 rounded-full backdrop-blur-md">
                    <ArrowLeft size={20} />
                </button>
                <div className="flex gap-1">
                    {model.slides.map((_, i) => (
                        <button key={i} onClick={() => scrollToSlide(i)} className={cn("h-1 rounded-full transition-all duration-300", i === activeIndex ? "w-8 bg-white" : "w-2 bg-white/30")} />
                    ))}
                </div>
                <div className="text-xs font-bold tracking-widest uppercase opacity-50">
                    Rows: {dataset?.profile?.row_count}
                </div>
            </div>

            {/* 3. Main Snap Container */}
            <div
                ref={containerRef}
                onScroll={handleScroll}
                className="h-full w-full overflow-y-scroll snap-y snap-mandatory no-scrollbar scroll-smooth"
            >
                {model.slides.map((slide, i) => (
                    <section key={slide.id} className="h-full w-full snap-start relative flex items-center justify-center">
                        <div className="w-full max-w-4xl px-4">
                            <WrappedSlideComponent slide={slide} />
                        </div>
                    </section>
                ))}
            </div>

            {/* 4. Sticky Ask Bar */}
            <div className="absolute bottom-6 inset-x-4 md:inset-x-auto md:w-[600px] md:left-1/2 md:-translate-x-1/2 z-50">
                {/* Suggested Chips (Only on last slide?) OR always? User requested always. */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar mb-3 pb-1 mask-linear-fade">
                    {model.suggestedQuestions.map((q, i) => (
                        <button key={i} onClick={() => setQuestion(q)} className="whitespace-nowrap px-4 py-1.5 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white/90 text-sm rounded-full border border-white/10 transition-colors">
                            {q}
                        </button>
                    ))}
                </div>

                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-2 flex gap-2 shadow-2xl ring-1 ring-white/10">
                    <div className="p-2 bg-indigo-500 rounded-xl">
                        <MessageSquare className="text-white w-5 h-5" />
                    </div>
                    <input
                        value={question}
                        onChange={e => setQuestion(e.target.value)}
                        placeholder="Ask anything about your file..."
                        className="bg-transparent border-none outline-none text-white placeholder-white/50 flex-1 text-sm md:text-base min-w-0"
                    />
                    <button className="p-2 bg-white text-indigo-900 rounded-xl font-bold hover:scale-105 transition-transform" onClick={() => {
                        // Pass query back to main chat?
                        // For now, let's just alert or redirect
                        router.push(`/datasets/${id}?q=${encodeURIComponent(question)}`);
                    }}>
                        <Send size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
}
