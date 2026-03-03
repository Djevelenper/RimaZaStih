import { useState, useEffect } from 'react';
import { Feather, Search, Loader2, History, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { findRhymes, type RhymeResult } from './services/rhymeService';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [inputWord, setInputWord] = useState('');
  const [results, setResults] = useState<RhymeResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedHistory = localStorage.getItem('rhyme_history');
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  const saveToHistory = (word: string) => {
    const newHistory = [word, ...history.filter(w => w !== word)].slice(0, 10);
    setHistory(newHistory);
    localStorage.setItem('rhyme_history', JSON.stringify(newHistory));
  };

  const handleSearch = async (wordToSearch?: string) => {
    const word = wordToSearch || inputWord;
    if (!word.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const rhymes = await findRhymes(word);
      setResults(rhymes);
      saveToHistory(word);
      if (wordToSearch) setInputWord(wordToSearch);
    } catch (err) {
      setError('Došlo je do greške prilikom pretrage. Pokušajte ponovo.');
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('rhyme_history');
  };

  return (
    <div className="min-h-screen flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Header / Logo */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center mb-12"
      >
        <div className="bg-nord-10 p-4 rounded-full shadow-lg mb-4">
          <Feather className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-4xl font-serif font-bold text-nord-0 tracking-tight">
          RimaZaStih
        </h1>
        <p className="text-nord-3 mt-2 font-light italic">Pronađi savršenu rimu za svoj stih</p>
        
        <div className="mt-4 flex items-center gap-2 px-3 py-1 bg-nord-4/50 rounded-full border border-nord-4">
          <div className="w-2 h-2 bg-nord-14 rounded-full" />
          <span className="text-[10px] uppercase tracking-widest font-semibold text-nord-3">
            Baza: 115.000+ srpskih reči
          </span>
        </div>
      </motion.div>

      {/* Search Section */}
      <div className="w-full max-w-3xl">
        <div className="scandi-card p-8 mb-8 shadow-md border-nord-4/50">
          <div className="flex flex-col gap-4">
            <label className="text-xs font-bold uppercase tracking-[0.2em] text-nord-3 ml-1">
              Unesite reč za koju tražite rimu
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-grow group">
                <input
                  type="text"
                  value={inputWord}
                  onChange={(e) => setInputWord(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="npr. planina, srce, ljubav..."
                  className="scandi-input w-full pl-4 pr-4 h-14 text-lg shadow-inner bg-nord-6/50 border border-transparent focus:border-nord-9/30"
                />
              </div>
              <button
                onClick={() => handleSearch()}
                disabled={loading}
                className="scandi-button h-14 px-8 flex items-center justify-center gap-2 min-w-[180px] shadow-lg shadow-nord-10/20"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "Pretraži"
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-nord-11/10 border border-nord-11 text-nord-11 px-4 py-3 rounded-md mb-6 text-center text-sm font-medium"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results Info */}
        {results.length > 0 && !loading && (
          <div className="flex justify-between items-center mb-6 px-2">
            <span className="text-xs font-bold uppercase tracking-widest text-nord-3">
              Pronađeno: {results.length} reči
            </span>
            <div className="h-[1px] flex-grow mx-4 bg-nord-4/50" />
          </div>
        )}

        {/* Results Section */}
        <div className="space-y-6">
          {results.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2"
            >
              {results.map((res, idx) => (
                <motion.div
                  key={`${res.word}-${idx}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.01, 0.5) }}
                  className="scandi-card p-2 flex flex-col items-center justify-center hover:border-nord-9 hover:shadow-md transition-all cursor-default group border-nord-4/20"
                >
                  <span className="text-sm font-medium text-nord-0 group-hover:text-nord-10 transition-colors text-center break-words w-full">
                    {res.word}
                  </span>
                  <span className="text-[9px] text-nord-3 mt-0.5 uppercase tracking-tighter font-bold opacity-40">
                    {res.syllables}s
                  </span>
                </motion.div>
              ))}
            </motion.div>
          )}

          {results.length === 0 && !loading && !error && inputWord === '' && history.length > 0 && (
            <div className="flex flex-col items-center opacity-60">
              <div className="flex items-center gap-2 text-nord-3 mb-4">
                <History className="w-4 h-4" />
                <span className="text-sm font-medium uppercase tracking-wider">Nedavne pretrage</span>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {history.map((word) => (
                  <button
                    key={word}
                    onClick={() => handleSearch(word)}
                    className="px-3 py-1 bg-nord-4 hover:bg-nord-3 hover:text-white rounded-full text-sm transition-colors"
                  >
                    {word}
                  </button>
                ))}
                <button 
                  onClick={clearHistory}
                  className="p-1 text-nord-11 hover:bg-nord-11/10 rounded-full transition-colors"
                  title="Obriši istoriju"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {results.length === 0 && !loading && !error && inputWord !== '' && (
            <div className="text-center py-12 text-nord-3">
              <p>Nema rezultata. Pokušajte sa drugom rečju.</p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-auto pt-12 text-nord-3 text-[10px] tracking-[0.3em] uppercase opacity-60">
        &copy; {new Date().getFullYear()} RimaZaStih &bull; powered by UTvikler
      </footer>
    </div>
  );
}
