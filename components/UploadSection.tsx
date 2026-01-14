
import React, { useState } from 'react';
import { ReadingHistoryItem } from '../App';

interface UploadSectionProps {
  onStart: (text: string, title?: string, id?: string, index?: number, wpm?: number) => void;
  history: ReadingHistoryItem[];
  onDeleteHistory: (id: string) => void;
}

declare global {
  interface Window {
    mammoth: any;
    pdfjsLib: any;
    JSZip: any;
  }
}

export const UploadSection: React.FC<UploadSectionProps> = ({ onStart, history, onDeleteHistory }) => {
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState('');

  const parsePDF = async (arrayBuffer: ArrayBuffer): Promise<string> => {
    const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(' ');
      fullText += pageText + '\n';
      setStatus(`Parsing PDF: Page ${i} of ${pdf.numPages}`);
    }
    return fullText;
  };

  const parseDocx = async (arrayBuffer: ArrayBuffer): Promise<string> => {
    const result = await window.mammoth.extractRawText({ arrayBuffer });
    return result.value;
  };

  const parseEpub = async (arrayBuffer: ArrayBuffer): Promise<string> => {
    const zip = await window.JSZip.loadAsync(arrayBuffer);
    let fullText = '';
    const files = Object.keys(zip.files).filter(name => name.endsWith('.xhtml') || name.endsWith('.html'));
    
    for (let i = 0; i < files.length; i++) {
      const content = await zip.files[files[i]].async('string');
      const doc = new DOMParser().parseFromString(content, 'text/html');
      fullText += (doc.body.textContent || '') + '\n';
      setStatus(`Parsing EPUB: Part ${i + 1} of ${files.length}`);
    }
    return fullText;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setStatus('Reading file...');

    try {
      const extension = file.name.split('.').pop()?.toLowerCase();
      const reader = new FileReader();
      const fileName = file.name;

      const finishUpload = (text: string) => {
        setInputText(text);
        setIsProcessing(false);
        onStart(text, fileName);
      };

      if (extension === 'pdf') {
        reader.onload = async (event) => {
          const buffer = event.target?.result as ArrayBuffer;
          const text = await parsePDF(buffer);
          finishUpload(text);
        };
        reader.readAsArrayBuffer(file);
      } else if (extension === 'docx') {
        reader.onload = async (event) => {
          const buffer = event.target?.result as ArrayBuffer;
          const text = await parseDocx(buffer);
          finishUpload(text);
        };
        reader.readAsArrayBuffer(file);
      } else if (extension === 'epub') {
        reader.onload = async (event) => {
          const buffer = event.target?.result as ArrayBuffer;
          const text = await parseEpub(buffer);
          finishUpload(text);
        };
        reader.readAsArrayBuffer(file);
      } else {
        reader.onload = (event) => {
          finishUpload(event.target?.result as string);
        };
        reader.readAsText(file);
      }
    } catch (error) {
      console.error('Extraction error:', error);
      setStatus('Error extracting text. Try another file.');
      setIsProcessing(false);
    }
  };

  const sampleText = "Velocity reading, also known as Rapid Serial Visual Presentation (RSVP), is a digital method for reading that involves displaying one word at a time in the center of the screen. This technique eliminates the natural movement of the eyes (saccades) and reduces inner speech (subvocalization), allowing the brain to process text significantly faster. Most adults read at 200-250 words per minute. With practice, RSVP can help you reach speeds of 500, 700, or even 1000 WPM while maintaining high levels of comprehension. Just focus your gaze on the center red character and let your brain do the work!";

  return (
    <div className="w-full max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="text-center space-y-4">
        <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
          Read Faster. Focus Sharper.
        </h1>
        <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto">
          Upload any document to experience high-speed reading.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl relative">
            {isProcessing && (
              <div className="absolute inset-0 bg-slate-900/90 z-10 rounded-2xl flex flex-col items-center justify-center p-6 text-center backdrop-blur-sm">
                <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-white font-medium">{status}</p>
                <p className="text-slate-500 text-sm mt-2">Processing large documents...</p>
              </div>
            )}

            <textarea
              className="w-full h-64 bg-slate-950 border border-slate-800 rounded-xl p-4 text-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition resize-none"
              placeholder="Paste text here or upload a file..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />

            <div className="mt-6 flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="flex flex-wrap gap-3 items-center">
                <button
                  onClick={() => setInputText(sampleText)}
                  className="text-xs text-slate-500 hover:text-indigo-400 transition underline underline-offset-4"
                >
                  Use sample text
                </button>
                <div className="h-3 w-px bg-slate-800 mx-1"></div>
                <label className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 rounded-full border border-indigo-500/20">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  Upload File
                  <input type="file" accept=".txt,.md,.pdf,.docx,.epub" className="hidden" onChange={handleFileUpload} />
                </label>
              </div>

              <button
                disabled={!inputText.trim() || isProcessing}
                onClick={() => onStart(inputText)}
                className={`px-8 py-3 rounded-full font-bold text-white transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-indigo-500/20 ${
                  inputText.trim() && !isProcessing
                    ? 'bg-indigo-600 hover:bg-indigo-500' 
                    : 'bg-slate-800 cursor-not-allowed text-slate-500 shadow-none'
                }`}
              >
                Start Reading
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { title: "Universal Formats", desc: "PDF, Word, EPUB, and Text support." },
              { title: "Optimal Focus", desc: "ORP engine highlights the sweet spot." },
              { title: "Extreme Speed", desc: "Read up to 1200 WPM instantly." }
            ].map((feature, i) => (
              <div key={i} className="bg-slate-900/40 p-4 rounded-xl border border-slate-800/50">
                <h3 className="font-semibold text-indigo-400 text-sm mb-1">{feature.title}</h3>
                <p className="text-[11px] text-slate-500 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* History Sidebar */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-500">Recent Readings</h2>
            <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400 font-mono">{history.length}</span>
          </div>
          
          <div className="space-y-3 overflow-y-auto max-h-[500px] pr-2 scrollbar-thin">
            {history.length === 0 ? (
              <div className="bg-slate-900/30 border border-dashed border-slate-800 rounded-xl p-8 text-center">
                <p className="text-slate-600 text-sm italic">No history yet.</p>
              </div>
            ) : (
              history.map((item) => {
                const totalWords = item.text.split(/\s+/).filter(w => w.length > 0).length;
                const progress = Math.round(((item.lastIndex + 1) / totalWords) * 100);
                
                return (
                  <div key={item.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl group hover:border-indigo-500/50 transition-all shadow-sm">
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-bold text-white truncate group-hover:text-indigo-400 transition-colors">
                          {item.title}
                        </h3>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Last read: {new Date(item.timestamp).toLocaleDateString()}
                        </p>
                      </div>
                      <button 
                        onClick={() => onDeleteHistory(item.id)}
                        className="text-slate-600 hover:text-red-400 transition p-1"
                        title="Delete"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-[10px] text-slate-400">
                        <span>{progress}% complete</span>
                        <span className="font-mono">{item.wpm} WPM</span>
                      </div>
                      <div className="w-full bg-slate-950 h-1 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-indigo-500 transition-all duration-300" 
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <button
                        onClick={() => onStart(item.text, item.title, item.id, item.lastIndex, item.wpm)}
                        className="w-full mt-2 py-2 bg-slate-800 hover:bg-indigo-600 text-white rounded-lg text-xs font-bold transition transform active:scale-95 flex items-center justify-center gap-2"
                      >
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                        </svg>
                        Resume Reading
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
