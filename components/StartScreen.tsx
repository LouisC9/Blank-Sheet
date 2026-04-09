import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Play, Music, Users, Gamepad2, Info } from 'lucide-react';

interface StartScreenProps {
  onStart: () => void;
  onGenerateMusic: () => Promise<void>;
  isGeneratingMusic: boolean;
  hasMusic: boolean;
  hasSelectedKey: boolean;
  onSelectKey: () => Promise<void>;
}

const StartScreen: React.FC<StartScreenProps> = ({ 
  onStart, 
  onGenerateMusic, 
  isGeneratingMusic,
  hasMusic,
  hasSelectedKey,
  onSelectKey
}) => {
  const [isLeaving, setIsLeaving] = useState(false);

  const handleStart = () => {
    if (isLeaving) return;
    setIsLeaving(true);
    setTimeout(() => {
      onStart();
    }, 500);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 overflow-hidden relative">
      {/* Background Decorative Elements */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#1e293b_0%,transparent_70%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#111827_1px,transparent_1px)] bg-[size:32px_32px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ 
          opacity: isLeaving ? 0 : 1, 
          y: isLeaving ? 20 : 0, 
          scale: isLeaving ? 0.95 : 1 
        }}
        transition={{ duration: 0.5 }}
        className="max-w-4xl w-full bg-slate-900/90 backdrop-blur-xl rounded-3xl border border-slate-700 shadow-[0_0_80px_rgba(0,0,0,0.5)] relative overflow-hidden"
      >
        {/* Header Image/Pattern */}
        <div className="h-32 bg-gradient-to-r from-sky-600 via-indigo-600 to-purple-600 relative">
          <div className="absolute inset-0 opacity-30 bg-[url('https://picsum.photos/seed/office/1200/400')] bg-cover bg-center mix-blend-overlay" />
          <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-slate-900 to-transparent" />
        </div>

        <div className="px-8 pb-10 pt-2 relative">
          {/* Title Section */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-[10px] font-bold tracking-widest uppercase">
                Interactive Experience
              </span>
              {hasMusic && (
                <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold tracking-widest uppercase flex items-center gap-1">
                  <Music size={10} /> Audio Ready
                </span>
              )}
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-white mb-2 tracking-tight">
              BLANK-SHEET <span className="text-sky-400">INTERN</span>
            </h1>
            <p className="text-slate-400 text-lg font-medium">
              小白子的第一份實習 — A journey of self-discovery in the corporate maze.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-10">
            {/* Left Column: Info */}
            <div className="space-y-6">
              <section>
                <div className="flex items-center gap-2 text-sky-400 mb-2">
                  <Info size={18} />
                  <h3 className="font-bold uppercase text-xs tracking-wider">The Story</h3>
                </div>
                <p className="text-slate-300 text-sm leading-relaxed">
                  Step into the shoes of Xiao, a fresh intern lost in an endless office tunnel. 
                  In a world that demands constant motion, you'll learn that sometimes the 
                  most productive thing you can do is stop and observe.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-2 text-indigo-400 mb-2">
                  <Users size={18} />
                  <h3 className="font-bold uppercase text-xs tracking-wider">Who it's for</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['First-time Interns', 'Fresh Grads', 'Mentors', 'HR Professionals'].map(tag => (
                    <span key={tag} className="px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs">
                      {tag}
                    </span>
                  ))}
                </div>
              </section>
            </div>

            {/* Right Column: Controls & Music */}
            <div className="space-y-6">
              <section className="bg-slate-950/50 rounded-2xl p-5 border border-slate-800">
                <div className="flex items-center gap-2 text-emerald-400 mb-4">
                  <Gamepad2 size={18} />
                  <h3 className="font-bold uppercase text-xs tracking-wider">Controls</h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase font-bold">Movement</p>
                    <p className="text-slate-200 text-sm font-mono">A / D or ← / →</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase font-bold">Jump</p>
                    <p className="text-slate-200 text-sm font-mono">SPACE / W / ↑</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase font-bold">Interact</p>
                    <p className="text-slate-200 text-sm font-mono">E</p>
                  </div>
                </div>
              </section>

              <section className="flex flex-col gap-3">
                {!hasSelectedKey ? (
                  <button
                    onClick={onSelectKey}
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20 transition-all"
                  >
                    <Info size={16} />
                    <span className="text-sm font-bold uppercase tracking-wider">
                      Select Paid API Key
                    </span>
                  </button>
                ) : (
                  <button
                    onClick={onGenerateMusic}
                    disabled={isGeneratingMusic}
                    className={`flex items-center justify-center gap-2 w-full py-3 rounded-xl border transition-all ${
                      isGeneratingMusic 
                        ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed' 
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <Music size={16} className={isGeneratingMusic ? 'animate-spin' : ''} />
                    <span className="text-sm font-bold uppercase tracking-wider">
                      {isGeneratingMusic ? 'Composing Theme...' : hasMusic ? 'Regenerate Theme' : 'Generate AI Theme Music'}
                    </span>
                  </button>
                )}
                <div className="flex flex-col gap-1 text-center">
                  <p className="text-[10px] text-slate-500">
                    Powered by Lyria AI • Headphones recommended
                  </p>
                  <a 
                    href="https://ai.google.dev/gemini-api/docs/billing" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-[9px] text-sky-500 hover:underline"
                  >
                    Learn about Gemini API Billing
                  </a>
                </div>
              </section>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex justify-center">
            <button
              onClick={handleStart}
              className="group relative inline-flex items-center justify-center px-12 py-4 font-bold text-white transition-all duration-200 bg-sky-600 font-pj rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-600 hover:bg-sky-500 shadow-[0_10px_40px_rgba(14,165,233,0.3)]"
            >
              <span className="flex items-center gap-2">
                START THE JOURNEY <Play size={18} fill="currentColor" />
              </span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default StartScreen;
