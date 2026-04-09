

import React, { useState, useRef, useEffect } from 'react';
import Level1 from './components/Level1';
import Level2 from './components/Level2';
import LessonModal from './components/LessonModal';
import StartScreen from './components/StartScreen';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Modality } from "@google/genai";

type Screen = 'menu' | 'stage1' | 'stage2';

interface LessonData {
  title: string;
  lesson: string;
  highlight: string;
  conclusion: string;
}

const LESSONS: Record<string, LessonData> = {
  stage1: {
    title: 'LEVEL 1 CLEARED',
    lesson: 'Sometimes, when you feel like a blank sheet in a new environment, running around frantically trying to prove your worth only leads to burnout.',
    highlight: 'stop, observe, and breathe',
    conclusion: 'You found the exit by doing nothing. You found clarity in stillness.',
  },
  stage2: {
    title: 'LEVEL 2 CLEARED',
    lesson: 'Asking for help is not a sign of weakness; it is a sign of maturity and respect for your team\'s collective knowledge.',
    highlight: 'communicate and collaborate',
    conclusion: 'You opened the door by reaching out. You found progress in connection.',
  }
};


const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [levelCleared, setLevelCleared] = useState(false);
  const [showLesson, setShowLesson] = useState(false);
  
  // Music State
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isGeneratingMusic, setIsGeneratingMusic] = useState(false);
  const [hasSelectedKey, setHasSelectedKey] = useState<boolean | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      const aistudio = (window as any).aistudio;
      if (aistudio?.hasSelectedApiKey) {
        const selected = await aistudio.hasSelectedApiKey();
        setHasSelectedKey(selected);
      } else {
        setHasSelectedKey(true); // Fallback for environments without the helper
      }
    };
    checkKey();
  }, []);

  const handleOpenSelectKey = async () => {
    const aistudio = (window as any).aistudio;
    if (aistudio?.openSelectKey) {
      await aistudio.openSelectKey();
      setHasSelectedKey(true); // Assume success per guidelines
    }
  };

  const handleGenerateMusic = async () => {
    if (!hasSelectedKey) {
      await handleOpenSelectKey();
    }

    setIsGeneratingMusic(true);
    try {
      // Create instance right before call to use latest key
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContentStream({
        model: "lyria-3-clip-preview",
        contents: "Generate a 30-second atmospheric, lo-fi office ambient track with a hint of mystery and hope. Minimalist and calm.",
        config: {
          responseModalities: [Modality.AUDIO],
        }
      });

      let audioBase64 = "";
      let mimeType = "audio/wav";

      for await (const chunk of response) {
        const parts = chunk.candidates?.[0]?.content?.parts;
        if (!parts) continue;
        for (const part of parts) {
          if (part.inlineData?.data) {
            if (!audioBase64 && part.inlineData.mimeType) {
              mimeType = part.inlineData.mimeType;
            }
            audioBase64 += part.inlineData.data;
          }
        }
      }

      const binary = atob(audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mimeType });
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
      
      // Auto play if possible
      if (audioRef.current) {
        audioRef.current.src = url;
        audioRef.current.loop = true;
        audioRef.current.play().catch(e => console.log("Autoplay blocked:", e));
      }
    } catch (error) {
      console.error("Error generating music:", error);
    } finally {
      setIsGeneratingMusic(false);
    }
  };

  const handleLevelCleared = () => {
    setLevelCleared(true);
    setTimeout(() => {
      setShowLesson(true);
    }, 1000);
  };

  const handleNextLevel = () => {
    setShowLesson(false);
    setLevelCleared(false);
    if (screen === 'stage1') {
      setScreen('stage2');
    } else {
      alert('Congratulations! You have completed the prototype.');
      setScreen('menu');
    }
  };

  if (screen === 'menu') {
    return (
      <>
        <audio ref={audioRef} />
        <StartScreen 
          onStart={() => setScreen('stage1')} 
          onGenerateMusic={handleGenerateMusic}
          isGeneratingMusic={isGeneratingMusic}
          hasMusic={!!audioUrl}
          hasSelectedKey={!!hasSelectedKey}
          onSelectKey={handleOpenSelectKey}
        />
      </>
    );
  }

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
          {screen === 'stage1' ? 'Level 1: The Endless Office Tunnel' : 'Level 2: The Meeting Room Maze'}
        </p>
      </header>

      <main className="relative">
        <AnimatePresence mode="wait">
          {screen === 'stage1' && (
            <motion.div
              key="stage1"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
            >
              <Level1 onLevelCleared={handleLevelCleared} />
            </motion.div>
          )}
          {screen === 'stage2' && (
            <motion.div
              key="stage2"
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -100 }}
            >
              <Level2 onLevelCleared={handleLevelCleared} />
            </motion.div>
          )}
        </AnimatePresence>
        
        <AnimatePresence>
          {showLesson && (
            <LessonModal 
              data={LESSONS[screen]} 
              onNextLevel={handleNextLevel} 
            />
          )}
        </AnimatePresence>
      </main>

      <div className="mt-6 text-xs md:text-sm text-slate-400 font-mono bg-slate-950/60 border border-slate-700 rounded-lg px-4 py-3 w-full max-w-xl">
        <p className="mb-2 text-slate-300 font-semibold">Controls</p>
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center justify-start gap-2">
            <span className="bg-slate-800 px-2 py-1 rounded border border-slate-700">
              A / D
            </span>
            <span>Move</span>
          </div>
          <div className="flex items-center justify-start gap-2">
            <span className="bg-slate-800 px-2 py-1 rounded border border-slate-700">
              SPACE
            </span>
            <span>Jump</span>
          </div>
          {screen === 'stage2' && (
            <div className="flex items-center justify-start gap-2">
              <span className="bg-slate-800 px-2 py-1 rounded border border-slate-700">
                E
              </span>
              <span>Interact</span>
            </div>
          )}
        </div>
        <p className="mt-4 opacity-50">
          {screen === 'stage1' 
            ? 'Objective: Notice what happens when you stop running.' 
            : 'Objective: Find the access card to exit.'}
        </p>
      </div>
    </div>
  );
};

export default App;
