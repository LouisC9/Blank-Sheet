import React from 'react';

interface LessonModalProps {
  onNextLevel: () => void;
}

const LessonModal: React.FC<LessonModalProps> = ({ onNextLevel }) => {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white p-8 rounded-lg max-w-lg border-4 border-slate-800 shadow-[0_0_20px_rgba(255,255,255,0.2)]">
        <h2 className="text-2xl font-bold mb-4 text-slate-800 font-mono border-b-4 border-slate-800 pb-2">
          LEVEL 1 CLEARED
        </h2>
        
        <div className="space-y-4 font-mono text-sm text-slate-700 leading-relaxed">
          <p>
            <strong className="text-slate-900">The Lesson:</strong>
          </p>
          <p>
            Sometimes, when you feel like a blank sheet in a new environment, running around frantically trying to prove your worth only leads to burnout.
          </p>
          <p>
            The hardest skill for a junior engineer (or anyone new) is often the ability to <em className="bg-yellow-200 px-1">stop, observe, and breathe</em>.
          </p>
          <p>
             You found the exit by doing nothing. You found clarity in stillness.
          </p>
        </div>

        <div className="mt-8 flex justify-end">
          <button
            onClick={onNextLevel}
            className="bg-slate-800 text-white px-6 py-3 font-mono hover:bg-slate-700 active:translate-y-1 transition-all border-b-4 border-slate-950"
          >
            NEXT STAGE &gt;
          </button>
        </div>
      </div>
    </div>
  );
};

export default LessonModal;