import React from 'react';
import { motion } from 'motion/react';

interface LessonData {
  title: string;
  lesson: string;
  highlight: string;
  conclusion: string;
}

interface LessonModalProps {
  data: LessonData;
  onNextLevel: () => void;
}

const LessonModal: React.FC<LessonModalProps> = ({ data, onNextLevel }) => {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 flex items-center justify-center bg-black/80 z-50 backdrop-blur-sm"
    >
      <motion.div 
        initial={{ scale: 0.8, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.8, y: 20 }}
        className="bg-white p-8 rounded-lg max-w-lg border-4 border-slate-800 shadow-[0_0_40px_rgba(255,255,255,0.1)]"
      >
        <h2 className="text-2xl font-bold mb-4 text-slate-800 font-mono border-b-4 border-slate-800 pb-2">
          {data.title}
        </h2>
        
        <div className="space-y-4 font-mono text-sm text-slate-700 leading-relaxed">
          <p>
            <strong className="text-slate-900">The Lesson:</strong>
          </p>
          <p>
            {data.lesson}
          </p>
          <p>
            The hardest skill for a junior engineer (or anyone new) is often the ability to <em className="bg-yellow-200 px-1 font-bold">{data.highlight}</em>.
          </p>
          <p className="italic text-slate-500 border-l-4 border-slate-200 pl-4">
             {data.conclusion}
          </p>
        </div>

        <div className="mt-8 flex justify-end">
          <button
            onClick={onNextLevel}
            className="group relative bg-slate-800 text-white px-8 py-3 font-mono hover:bg-slate-700 active:translate-y-1 transition-all border-b-4 border-slate-950 overflow-hidden"
          >
            <span className="relative z-10">NEXT STAGE &gt;</span>
            <motion.div 
              className="absolute inset-0 bg-sky-500/20 translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-300"
            />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default LessonModal;
