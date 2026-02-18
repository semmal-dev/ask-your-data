import React, { useEffect, useRef, useState } from 'react';
import { WrappedSlide, SlideType } from '@/lib/wrapped-types';
import { cn } from '@/lib/utils';
import { Sparkles, TrendingUp, AlertTriangle, ArrowRight, BarChart3, Calendar } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis } from 'recharts';

// --- ANIMATION UTILS ---
// simple hook to delay mounting content for "enter" effect
function useSlideEnter(delay = 100) {
    const [show, setShow] = useState(false);
    useEffect(() => {
        const t = setTimeout(() => setShow(true), delay);
        return () => clearTimeout(t);
    }, [delay]);
    return show;
}

// --- SUB-COMPONENTS ---

function SlideIntro({ slide }: { slide: WrappedSlide }) {
    const show = useSlideEnter();
    return (
        <div className="flex flex-col items-center justify-center p-8 text-center h-full">
            <div className={cn("transition-all duration-1000 transform", show ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0")}>
                <div className="mb-6 w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mx-auto backdrop-blur-md border border-white/20">
                    <Sparkles className="text-yellow-300 w-12 h-12 animate-pulse" />
                </div>
                <h1 className="text-4xl md:text-6xl font-black text-white tracking-tighter mb-4">
                    {slide.title}
                </h1>
                <p className="text-xl md:text-2xl text-indigo-200 font-medium">
                    {slide.subtitle}
                </p>
            </div>
        </div>
    );
}

function SlideHero({ slide }: { slide: WrappedSlide }) {
    const show = useSlideEnter();
    return (
        <div className="flex flex-col items-center justify-center p-8 text-center h-full">
            <div className={cn("transition-all duration-1000 delay-300 transform", show ? "scale-100 opacity-100" : "scale-90 opacity-0")}>
                <div className="text-lg text-purple-200 uppercase tracking-widest font-bold mb-4">{slide.title}</div>
                <div className="text-7xl md:text-9xl font-black text-white tracking-tighter drop-shadow-lg leading-none">
                    {slide.metricValue}
                </div>
                <div className="text-2xl text-purple-300 mt-6 font-medium bg-purple-900/40 px-6 py-2 rounded-full inline-block backdrop-blur-sm">
                    {slide.metricLabel}
                </div>
            </div>
        </div>
    );
}

function SlideTrend({ slide }: { slide: WrappedSlide }) {
    const show = useSlideEnter();
    return (
        <div className="flex flex-col items-center justify-center p-8 h-full">
            <div className={cn("text-center mb-8 transition-all duration-700", show ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4")}>
                <h2 className="text-3xl md:text-5xl font-bold text-white mb-2">{slide.title}</h2>
                <p className="text-blue-200 text-lg">{slide.subtitle}</p>
            </div>

            <div className={cn("w-full h-64 md:h-96 bg-black/20 rounded-3xl p-6 backdrop-blur-sm border border-white/10 shadow-2xl transition-all duration-1000 delay-300", show ? "opacity-100 scale-100" : "opacity-0 scale-95")}>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={slide.chartData}>
                        <Line type="monotone" dataKey="val" stroke="#60a5fa" strokeWidth={6} dot={false} animationDuration={2000} />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}

function SlideDrivers({ slide }: { slide: WrappedSlide }) {
    const show = useSlideEnter();
    return (
        <div className="flex flex-col items-center justify-center p-8 h-full">
            <div className="text-center mb-10">
                <h2 className="text-3xl md:text-5xl font-bold text-white mb-2">{slide.title}</h2>
                <div className="text-emerald-300 text-xl font-mono">{slide.subtitle}</div>
            </div>

            <div className="w-full max-w-md space-y-4">
                {slide.items?.map((item, i) => (
                    <div key={i}
                        style={{ transitionDelay: `${i * 200 + 500}ms` }}
                        className={cn("bg-white/10 backdrop-blur-md rounded-xl p-4 flex justify-between items-center border border-white/10 transition-all duration-700 transform", show ? "translate-x-0 opacity-100" : "translate-x-10 opacity-0")}>
                        <div>
                            <div className="text-white font-bold text-lg">{item.name}</div>
                            <div className="text-emerald-200 text-xs">{item.delta}</div>
                        </div>
                        <div className="text-2xl font-black text-white">{item.value}</div>
                    </div>
                ))}
            </div>
        </div>
    )
}

function SlideBreakdown({ slide }: { slide: WrappedSlide }) {
    const show = useSlideEnter();
    return (
        <div className="flex flex-col items-center justify-center p-8 h-full">
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-8 text-center">{slide.title}</h2>
            <div className={cn("w-full h-80 max-w-3xl transition-all duration-1000 delay-300", show ? "opacity-100" : "opacity-0")}>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={slide.chartData} layout="vertical">
                        <XAxis type="number" hide />
                        <Bar dataKey="val" fill="#f472b6" radius={[0, 4, 4, 0]} barSize={40} animationDuration={1500}>
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
                {/* Custom Labels Overlay because Recharts labels are tricky in responsive */}
                <div className="absolute inset-0 flex flex-col justify-around pointer-events-none pb-6">
                    {slide.chartData?.slice(0, 5).map((d, i) => (
                        <div key={i} className="flex justify-between px-4 text-white font-bold drop-shadow-md">
                            <span>{d.label}</span>
                            <span>{d.val}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

function SlideForecast({ slide }: { slide: WrappedSlide }) {
    const show = useSlideEnter();
    return (
        <div className="flex flex-col items-center justify-center p-8 h-full relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-full bg-gradient-to-b from-cyan-900/20 to-transparent pointer-events-none" />

            <h2 className="text-3xl md:text-5xl font-bold text-white mb-2 z-10">{slide.title}</h2>
            <p className="text-cyan-200 text-lg mb-10 z-10">{slide.subtitle}</p>

            <div className={cn("w-full h-64 bg-black/40 backdrop-blur-xl rounded-2xl border border-cyan-500/30 p-4 transition-all duration-1000 delay-300 z-10", show ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0")}>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={slide.chartData}>
                        <Line type="monotone" dataKey="value" stroke="#22d3ee" strokeWidth={4} dot={{ r: 4, fill: "#22d3ee" }} />
                        <Line type="monotone" dataKey="upper" stroke="#22d3ee" strokeDasharray="3 3" opacity={0.5} strokeWidth={1} dot={false} />
                        <Line type="monotone" dataKey="lower" stroke="#22d3ee" strokeDasharray="3 3" opacity={0.5} strokeWidth={1} dot={false} />
                    </LineChart>
                </ResponsiveContainer>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-8 text-center z-10">
                <div>
                    <div className="text-cyan-400 text-xs uppercase tracking-widest">Start</div>
                    <div className="text-2xl font-bold text-white">{slide.forecast?.start}</div>
                </div>
                <div>
                    <div className="text-cyan-400 text-xs uppercase tracking-widest">End</div>
                    <div className="text-2xl font-bold text-white">{slide.forecast?.end}</div>
                </div>
            </div>
        </div>
    )
}

function SlideClosing({ slide }: { slide: WrappedSlide }) {
    return (
        <div className="flex flex-col items-center justify-center p-8 h-full text-center">
            <h2 className="text-5xl md:text-7xl font-black text-white mb-6">That's a wrap!</h2>
            <p className="text-xl text-violet-200 max-w-md mx-auto mb-10">
                You've seen the highlights. Now dig deeper into the details.
            </p>
            <div className="animate-bounce">
                <ArrowRight className="w-10 h-10 text-white rotate-90" />
            </div>
        </div>
    )
}


// --- MAIN SLIDE COMPONENT ---

export default function WrappedSlideComponent({ slide }: { slide: WrappedSlide }) {
    switch (slide.type) {
        case 'intro': return <SlideIntro slide={slide} />;
        case 'hero_metric': return <SlideHero slide={slide} />;
        case 'trend': return <SlideTrend slide={slide} />;
        case 'driver': return <SlideDrivers slide={slide} />;
        case 'breakdown': return <SlideBreakdown slide={slide} />;
        case 'forecast': return <SlideForecast slide={slide} />;
        case 'closing': return <SlideClosing slide={slide} />;
        default: return <div className="text-white">Unknown Slide</div>;
    }
}
