

import React, { useState } from 'react';
import Level1 from './components/Level1';
import LessonModal from './components/LessonModal';

type Screen = 'menu' | 'stage1';

interface StartScreenProps {
  onStart: () => void;
}

const StartScreen: React.FC<StartScreenProps> = ({ onStart }) => {
  const [isLeaving, setIsLeaving] = React.useState(false);
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div
        className={
          "max-w-3xl w-full bg-slate-900/95 rounded-2xl border border-slate-700 shadow-[0_0_60px_rgba(15,23,42,0.9)] relative overflow-hidden transform transition-all duration-500 " +
          (isLeaving ? "opacity-0 translate-y-4 scale-[0.97]" : "opacity-100 translate-y-0 scale-100")
        }> 

        {/* 復古像素感背景裝飾 */}
        <div className="pointer-events-none absolute inset-0 opacity-30">
          {/* 上方微妙像素格子感 */}
          <div className="absolute inset-x-0 top-0 h-24 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#111827_1px,transparent_1px)] bg-[size:8px_8px]" />
          {/* 底部 office 隧道感 */}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-800 to-transparent" />
        </div>

        {/* 內容 */}
        <div className="relative px-6 sm:px-8 py-7 sm:py-8 text-slate-100">
          {/* badge + title */}
          <div className="flex items-center gap-3 mb-4">
            <span className="text-[10px] uppercase tracking-[0.25em] text-slate-400 bg-slate-800/80 border border-slate-700 rounded-full px-3 py-1">
              Prototype · Stage 1
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-['Press_Start_2P'] leading-tight mb-2">
            Blank-Sheet Intern
          </h1>
          <p className="text-sm sm:text-base text-sky-300 mb-5">
            小白子的第一份實習
          </p>

          {/* tagline */}
          <p className="text-sm sm:text-[15px] leading-relaxed mb-2 text-slate-200 max-w-xl">
            A tiny platformer about being a new intern in a software team, feeling lost,
            and slowly learning that sometimes the bravest move is to stop and observe.
          </p>
          <p className="text-xs sm:text-sm text-slate-400 mb-6">
            這不是考試，而是一場「我希望有人早點告訴我」的職場新手體驗。
          </p>

          {/* CTA + 快速操作說明 */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            {/* 現代風按鈕 */}
            <button
              onClick={() => {
                if (isLeaving) return;        // 防止連點
                setIsLeaving(true);           // 開始播放淡出動畫
                setTimeout(() => {
                  onStart();                  // 動畫結束後才真正進入 Level 1
                }, 500);                      // 500ms 對應下面的 duration-500
              }}
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300 text-slate-900 font-semibold px-7 py-3 text-sm shadow-[0_12px_30px_rgba(56,189,248,0.35)] hover:shadow-[0_16px_40px_rgba(56,189,248,0.5)] hover:brightness-105 active:translate-y-[1px] transition-all"
            >
              START THE JOURNEY
            </button>


            <div className="text-[11px] sm:text-xs text-slate-300">
              <p className="font-semibold mb-1">Quick controls</p>
              <p>Move: A / D or ← / → · Jump: SPACE / W / ↑</p>
            </div>
          </div>

          {/* 對象 badge */}
          <div className="flex flex-wrap gap-2 text-[11px] sm:text-xs text-slate-200 mb-4">
            <span className="px-2.5 py-1 rounded-full bg-slate-800/80 border border-slate-700 flex items-center gap-1">
              🎓 <span>First-time interns</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-800/80 border border-slate-700 flex items-center gap-1">
              🧑‍🎓 <span>Fresh grads</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-800/80 border border-slate-700 flex items-center gap-1">
              🧑‍🏫 <span>Mentors &amp; HR</span>
            </span>
          </div>

          <p className="text-[11px] text-slate-500">
            * Headphones recommended – includes subtle office ambience and footstep sounds.
          </p>

        </div>
      </div>
    </div>
  );
};



const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [levelCleared, setLevelCleared] = useState(false);
  const [showLesson, setShowLesson] = useState(false);

  const handleLevelCleared = () => {
    setLevelCleared(true);
    setTimeout(() => {
      setShowLesson(true);
    }, 1000);
  };

  const handleNextLevel = () => {
    alert('Level 2 Coming Soon! End of Prototype.');
    window.location.reload();
  };

  if (screen === 'menu') {
    return <StartScreen onStart={() => setScreen('stage1')} />;
  }

  // screen === 'stage1'
  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
      <header className="mb-6 text-center">
        <h1
          className="text-3xl md:text-4xl font-bold text-white mb-2 font-mono tracking-tighter"
          style={{ textShadow: '4px 4px 0 #000' }}
        >
          BLANK-SHEET INTERN
        </h1>
        <p className="text-slate-400 font-mono text-xs md:text-sm">
          Level 1: The Endless Office Tunnel
        </p>
      </header>

      <main className="relative">
        <Level1 onLevelCleared={handleLevelCleared} />
        {showLesson && <LessonModal onNextLevel={handleNextLevel} />}
      </main>

      <div className="mt-6 text-xs md:text-sm text-slate-400 font-mono bg-slate-950/60 border border-slate-700 rounded-lg px-4 py-3 w-full max-w-xl">
        <p className="mb-2 text-slate-300 font-semibold">Controls</p>
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center justify-start gap-2">
            <span className="bg-slate-800 px-2 py-1 rounded border border-slate-700">
              A / D
            </span>
            <span>/</span>
            <span className="bg-slate-800 px-2 py-1 rounded border border-slate-700">
              ← / →
            </span>
            <span>Move</span>
          </div>
          <div className="flex items-center justify-start gap-2">
            <span className="bg-slate-800 px-2 py-1 rounded border border-slate-700">
              SPACE
            </span>
            <span>/</span>
            <span className="bg-slate-800 px-2 py-1 rounded border border-slate-700">
              W / ↑
            </span>
            <span>Jump</span>
          </div>
        </div>
        <p className="mt-4 opacity-50">
          Objective: Notice what happens when you stop running.
        </p>
      </div>
    </div>
  );
};

export default App;
