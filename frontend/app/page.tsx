'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { datasets } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sparkles, UploadCloud, ArrowRight } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';

export default function Home() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !name) {
      setError("Please select a file and provide a name");
      return;
    }

    setLoading(true);
    setError('');

    try {
      const dataset = await datasets.upload(file, name);
      // Wait a moment for "processing" feel
      setTimeout(() => {
        router.push(`/datasets/${dataset.id}`);
      }, 500);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Upload failed");
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 relative overflow-hidden">

      {/* Background Decor */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-purple-400/30 rounded-full blur-[100px] animate-fade-in" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-indigo-400/30 rounded-full blur-[100px] animate-fade-in delay-100" />
      </div>

      <div className="z-10 w-full max-w-lg animate-slide-up">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/50 backdrop-blur-sm rounded-full border border-white/40 mb-4 shadow-sm">
            <Sparkles size={14} className="text-indigo-600" />
            <span className="text-xs font-semibold text-indigo-700 tracking-wide uppercase">Universal Insight Engine</span>
          </div>
          <h1 className="text-5xl font-black text-gray-900 tracking-tighter mb-4 bg-clip-text text-transparent bg-gradient-to-br from-gray-900 to-gray-600">
            AskYourData
          </h1>
          <p className="text-lg text-gray-500 font-medium">
            Drop any spreadsheet. Get instant, stunning insights.
          </p>
        </div>

        <GlassCard className="p-8 border-white/60 shadow-2xl">
          <form onSubmit={handleUpload} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 ml-1">Project Name</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Q3 Financials"
                className="bg-white/50 border-gray-200 focus:bg-white transition-all h-12 text-lg"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 ml-1">Data Source</label>
              <div
                className="relative group cursor-pointer"
                onClick={() => document.getElementById('file-upload')?.click()}
              >
                <div className="absolute inset-0 bg-indigo-500/5 rounded-xl transition-all group-hover:bg-indigo-500/10" />
                <div className="border-2 border-dashed border-indigo-200 rounded-xl p-8 flex flex-col items-center justify-center text-center transition-all group-hover:border-indigo-400 group-hover:scale-[1.01]">
                  <UploadCloud className="w-10 h-10 text-indigo-400 mb-3 group-hover:text-indigo-600 transition-colors" />
                  <p className="text-sm font-medium text-gray-600">
                    {file ? file.name : "Click to browse CSV or Excel"}
                  </p>
                </div>
                <Input
                  id="file-upload"
                  type="file"
                  accept=".csv,.xlsx"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </div>
            </div>

            {error && <p className="text-red-500 text-sm font-medium text-center bg-red-50 py-2 rounded-lg">{error}</p>}

            <Button
              type="submit"
              className="w-full h-12 text-base font-bold bg-gray-900 hover:bg-indigo-600 transition-all shadow-lg hover:shadow-indigo-500/30"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Crunching numbers...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Analyye Data <ArrowRight size={18} />
                </span>
              )}
            </Button>
          </form>
        </GlassCard>

        <p className="text-center text-xs text-gray-400 mt-8 font-medium">
          Protected by Enterprise-Grade Security. No data leaves your session.
        </p>
      </div>
    </main>
  );
}
