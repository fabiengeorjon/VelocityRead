
import React, { useState, useCallback, useEffect } from 'react';
import { UploadSection } from './components/UploadSection';
import { ReaderView } from './components/ReaderView';
import { Navbar } from './components/Navbar';

export interface ReadingHistoryItem {
  id: string;
  title: string;
  text: string;
  lastIndex: number;
  wpm: number;
  timestamp: number;
}

const App: React.FC = () => {
  const [text, setText] = useState<string>('');
  const [isReading, setIsReading] = useState<boolean>(false);
  const [history, setHistory] = useState<ReadingHistoryItem[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [initialIndex, setInitialIndex] = useState(0);
  const [initialWpm, setInitialWpm] = useState(300);

  // Load history on mount
  useEffect(() => {
    const saved = localStorage.getItem('velocity_read_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  const saveHistory = useCallback((items: ReadingHistoryItem[]) => {
    setHistory(items);
    localStorage.setItem('velocity_read_history', JSON.stringify(items));
  }, []);

  const handleStartReading = useCallback((inputText: string, title?: string, existingId?: string, savedIndex = 0, savedWpm = 300) => {
    if (inputText.trim()) {
      const id = existingId || Date.now().toString();
      const sessionTitle = title || inputText.slice(0, 30).trim() + "...";
      
      setText(inputText);
      setInitialIndex(savedIndex);
      setInitialWpm(savedWpm);
      setActiveSessionId(id);
      setIsReading(true);

      // Add to history if new
      if (!existingId) {
        const newItem: ReadingHistoryItem = {
          id,
          title: sessionTitle,
          text: inputText,
          lastIndex: savedIndex,
          wpm: savedWpm,
          timestamp: Date.now()
        };
        saveHistory([newItem, ...history.filter(h => h.id !== id)].slice(0, 10));
      }
    }
  }, [history, saveHistory]);

  const handleProgressUpdate = useCallback((index: number, wpm: number) => {
    if (activeSessionId) {
      const updatedHistory = history.map(item => 
        item.id === activeSessionId 
          ? { ...item, lastIndex: index, wpm, timestamp: Date.now() } 
          : item
      );
      saveHistory(updatedHistory);
    }
  }, [activeSessionId, history, saveHistory]);

  const handleDeleteHistory = useCallback((id: string) => {
    saveHistory(history.filter(item => item.id !== id));
  }, [history, saveHistory]);

  const handleExitReader = useCallback(() => {
    setIsReading(false);
    setActiveSessionId(null);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />
      
      <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-8">
        {!isReading ? (
          <UploadSection 
            onStart={handleStartReading} 
            history={history}
            onDeleteHistory={handleDeleteHistory}
          />
        ) : (
          <ReaderView 
            text={text} 
            startIndex={initialIndex}
            startWpm={initialWpm}
            onExit={handleExitReader} 
            onProgressUpdate={handleProgressUpdate}
          />
        )}
      </main>

      <footer className="py-6 text-center text-slate-500 text-sm">
        <p>&copy; 2024 VelocityRead. Master your reading speed.</p>
      </footer>
    </div>
  );
};

export default App;
