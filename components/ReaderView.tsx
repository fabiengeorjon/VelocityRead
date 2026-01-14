
import React, { useState, useEffect, useCallback, useRef } from 'react';

interface ReaderViewProps {
  text: string;
  startIndex?: number;
  startWpm?: number;
  onExit: () => void;
  onProgressUpdate?: (index: number, wpm: number) => void;
}

type ViewMode = 'landscape' | 'portrait';

export const ReaderView: React.FC<ReaderViewProps> = ({ 
  text, 
  startIndex = 0, 
  startWpm = 300,
  onExit, 
  onProgressUpdate 
}) => {
  const [words, setWords] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [isPlaying, setIsPlaying] = useState(false);
  const [wpm, setWpm] = useState(startWpm);
  const [viewMode, setViewMode] = useState<ViewMode>('landscape');
  const [isFullScreen, setIsFullScreen] = useState(false);
  
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Split text into words and filter out empties
  useEffect(() => {
    const splitWords = text
      .replace(/\n/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 0);
    setWords(splitWords);
    // Only reset if text changes radically or initial setup
    if (startIndex < splitWords.length) {
      setCurrentIndex(startIndex);
    } else {
      setCurrentIndex(0);
    }
  }, [text, startIndex]);

  // Notify parent of progress
  useEffect(() => {
    if (onProgressUpdate) {
      onProgressUpdate(currentIndex, wpm);
    }
  }, [currentIndex, wpm, onProgressUpdate]);

  const tick = useCallback(() => {
    setCurrentIndex(prev => {
      if (prev >= words.length - 1) {
        setIsPlaying(false);
        return prev;
      }
      return prev + 1;
    });
  }, [words.length]);

  useEffect(() => {
    if (isPlaying && currentIndex < words.length - 1) {
      const interval = 60000 / wpm;
      timerRef.current = setInterval(tick, interval);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, wpm, tick, currentIndex, words.length]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying(p => !p);
      } else if (e.code === 'ArrowLeft') {
        setCurrentIndex(c => Math.max(0, c - 10));
      } else if (e.code === 'ArrowRight') {
        setCurrentIndex(c => Math.min(words.length - 1, c + 10));
      } else if (e.code === 'Escape' && isFullScreen) {
        // Browser handles escape naturally, but good to know
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [words.length, isFullScreen]);

  // Full Screen Logic
  useEffect(() => {
    const handleFullScreenChange = () => {
      setIsFullScreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullScreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullScreenChange);
  }, []);

  const toggleFullScreen = async () => {
    if (!containerRef.current) return;
    
    if (!document.fullscreenElement) {
      try {
        await containerRef.current.requestFullscreen();
      } catch (err) {
        console.error("Error attempting to enable full-screen mode:", err);
      }
    } else {
      await document.exitFullscreen();
    }
  };

  const togglePlay = () => setIsPlaying(!isPlaying);
  const reset = () => {
    setIsPlaying(false);
    setCurrentIndex(0);
  };

  const currentWord = words[currentIndex] || '';

  // Improved Optimal Recognition Point (ORP) calculation
  const getOrpIndex = (word: string) => {
    const len = word.length;
    if (len === 1) return 0;
    if (len <= 5) return 1;
    if (len <= 9) return 2;
    if (len <= 13) return 3;
    return 4;
  };

  const orpIndex = getOrpIndex(currentWord);
  const beforeOrp = currentWord.substring(0, orpIndex);
  const orpChar = currentWord.charAt(orpIndex);
  const afterOrp = currentWord.substring(orpIndex + 1);

  return (
    <div 
      ref={containerRef}
      className={`transition-all duration-300 ${isFullScreen ? 'w-full h-full bg-slate-950 flex items-center justify-center p-4 overflow-y-auto' : 'w-full flex justify-center'}`}
    >
      <div className={`w-full flex flex-col gap-6 animate-in zoom-in-95 duration-500 transition-all ${viewMode === 'portrait' ? 'max-w-md' : 'max-w-4xl'}`}>
        <div className="flex justify-between items-center px-4">
          <button 
            onClick={onExit}
            className="text-slate-500 hover:text-white flex items-center gap-2 transition group"
          >
            <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className={viewMode === 'portrait' ? 'hidden sm:inline' : 'inline'}>Exit Reader</span>
          </button>
          
          <div className="flex items-center gap-3">
            <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800">
              <button 
                onClick={() => setViewMode('landscape')}
                className={`p-1.5 rounded-md transition-all ${viewMode === 'landscape' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                title="Landscape Mode"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <rect width="18" height="12" x="3" y="6" rx="2" strokeWidth="2"/>
                </svg>
              </button>
              <button 
                onClick={() => setViewMode('portrait')}
                className={`p-1.5 rounded-md transition-all ${viewMode === 'portrait' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                title="Portrait Mode"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <rect width="12" height="18" x="6" y="3" rx="2" strokeWidth="2"/>
                </svg>
              </button>
            </div>

            <button 
              onClick={toggleFullScreen}
              className="p-2 bg-slate-900 text-slate-500 hover:text-white rounded-lg border border-slate-800 hover:border-indigo-500/50 transition-all"
              title={isFullScreen ? "Exit Full Screen" : "Enter Full Screen"}
            >
              {isFullScreen ? (
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                 </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
              )}
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-indigo-400 text-sm font-mono font-bold bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">
              {Math.round(((currentIndex + 1) / (words.length || 1)) * 100)}%
            </div>
          </div>
        </div>

        {/* Reader Container */}
        <div className={`relative bg-slate-900 rounded-3xl border-2 border-slate-800 flex items-center justify-center overflow-hidden shadow-2xl transition-all duration-500 ${
          viewMode === 'portrait' ? 'h-[500px] md:h-[600px]' : 'h-64 md:h-80'
        }`}>
          <div className="absolute inset-0 pointer-events-none flex justify-center">
            <div className="w-px h-full bg-slate-800/20"></div>
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-8 h-1 bg-red-500/40 rounded-full"></div>
            <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-8 h-1 bg-red-500/40 rounded-full"></div>
          </div>

          <div className={`mono flex items-center select-none tracking-tight transition-all ${
            viewMode === 'portrait' ? 'text-4xl md:text-6xl flex-col h-full justify-center' : 'text-6xl md:text-8xl'
          }`}>
            {viewMode === 'landscape' ? (
              <>
                <div className="flex-1 text-right text-slate-500/80 pr-[0.1em]">
                  {beforeOrp}
                </div>
                <div className="text-red-500 font-bold px-[0.05em] relative">
                  {orpChar}
                  <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-1 h-8 bg-red-500/20 rounded-full hidden md:block"></div>
                  <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 w-1 h-8 bg-red-500/20 rounded-full hidden md:block"></div>
                </div>
                <div className="flex-1 text-left text-white pl-[0.1em]">
                  {afterOrp}
                </div>
              </>
            ) : (
              <div className="flex items-center">
                 <div className="text-right text-slate-500/80 pr-[0.1em] min-w-[2em]">
                  {beforeOrp}
                </div>
                <div className="text-red-500 font-bold px-[0.05em] relative">
                  {orpChar}
                  <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-1 h-12 bg-red-500/30 rounded-full"></div>
                  <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 w-1 h-12 bg-red-500/30 rounded-full"></div>
                </div>
                <div className="text-left text-white pl-[0.1em] min-w-[2em]">
                  {afterOrp}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800">
            <div 
              className="h-full bg-red-500 transition-all duration-100 ease-linear shadow-[0_0_10px_rgba(239,68,68,0.4)]"
              style={{ width: `${((currentIndex + 1) / (words.length || 1)) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-600 font-bold uppercase tracking-tighter">
            <span>{viewMode === 'portrait' ? 'S' : 'Start'}</span>
            <span>{Math.max(0, words.length - currentIndex)} words left</span>
            <span>{viewMode === 'portrait' ? 'E' : 'End'}</span>
          </div>
        </div>

        <div className={`bg-slate-900/80 backdrop-blur-md p-4 rounded-3xl border border-slate-800 flex flex-col gap-6 items-center justify-between transition-all ${
          viewMode === 'landscape' ? 'sm:flex-row' : ''
        }`}>
          <div className="flex items-center gap-3">
            <button
              onClick={reset}
              className="p-2.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-all"
              title="Restart"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>

            <button
              onClick={togglePlay}
              className={`p-4 rounded-2xl transition-all transform active:scale-95 flex items-center gap-3 px-6 font-bold ${
                isPlaying 
                  ? 'bg-slate-800 text-white hover:bg-slate-700' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/20'
              }`}
            >
              {isPlaying ? (
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
              )}
              <span className={viewMode === 'portrait' ? 'hidden sm:inline' : 'inline'}>{isPlaying ? 'Pause' : 'Resume'}</span>
            </button>

            <div className="flex flex-col ml-2">
              <span className="text-xl font-mono font-bold text-white leading-none">{wpm}</span>
              <span className="text-[10px] text-slate-500 uppercase font-black tracking-widest">WPM</span>
            </div>
          </div>

          <div className="flex-1 max-w-sm w-full space-y-3">
            <input
              type="range"
              min="100"
              max="1200"
              step="25"
              value={wpm}
              onChange={(e) => setWpm(parseInt(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <div className="flex justify-between items-center px-1">
               <div className="flex gap-1">
                 {[200, 400, 600, 800, 1000].map(val => (
                   <button 
                    key={val}
                    onClick={() => setWpm(val)}
                    className={`text-[9px] px-1.5 py-0.5 rounded border transition-all ${
                      wpm === val ? 'bg-indigo-500 border-indigo-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-500 hover:text-slate-300'
                    }`}
                   >
                     {val}
                   </button>
                 ))}
               </div>
               <span className="text-[10px] text-slate-600 font-bold uppercase italic hidden sm:inline">Speed Control</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
