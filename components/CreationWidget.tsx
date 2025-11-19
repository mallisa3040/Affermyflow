
import React, { useState, useEffect } from 'react';
import { generateAffirmationIdeas } from '../services/geminiService';
import CopyIcon from './icons/CopyIcon';
import PencilIcon from './icons/PencilIcon';
import CheckIcon from './icons/CheckIcon';
import TrashIcon from './icons/TrashIcon';
import BulbIcon from './icons/BulbIcon';

interface CreationWidgetProps {
  onSaveToFavorites?: (text: string) => void;
  onUseAsJournal?: (text: string) => void;
}

const templates = [
  "I am worthy of...",
  "I forgive myself for...",
  "I choose to release...",
  "My strength lies in...",
];

const CreationWidget: React.FC<CreationWidgetProps> = ({ onSaveToFavorites, onUseAsJournal }) => {
  const [thought, setThought] = useState('');
  const [generatedResults, setGeneratedResults] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [snackbar, setSnackbar] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });

  useEffect(() => {
    const saved = localStorage.getItem('affirmation_drafts');
    if (saved) {
      setDrafts(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('affirmation_drafts', JSON.stringify(drafts));
  }, [drafts]);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setSnackbar({ show: true, message, type });
    setTimeout(() => setSnackbar(prev => ({ ...prev, show: false })), 3000);
  };

  const handleGenerate = async () => {
    if (!thought.trim()) return;
    setIsGenerating(true);
    setGeneratedResults([]); // Clear previous
    try {
      const results = await generateAffirmationIdeas(thought);
      setGeneratedResults(results);
      showNotification('Affirmations generated!');
    } catch (e) {
      showNotification('Failed to generate. Try again.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveDraft = (text: string) => {
    if (!drafts.includes(text)) {
      setDrafts([text, ...drafts]);
      showNotification('Saved to drafts');
    }
  };

  const handleDeleteDraft = (index: number) => {
    const newDrafts = [...drafts];
    newDrafts.splice(index, 1);
    setDrafts(newDrafts);
    showNotification('Draft deleted');
  };

  const handleStartEdit = (index: number, text: string) => {
    setEditingIndex(index);
    setEditText(text);
  };

  const handleSaveEdit = (index: number) => {
    const newDrafts = [...drafts];
    newDrafts[index] = editText;
    setDrafts(newDrafts);
    setEditingIndex(null);
    showNotification('Draft updated');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showNotification('Copied to clipboard');
  };

  return (
    <div className="w-full">
      {/* Title */}
      <div className="flex items-center space-x-2 mb-3">
        <BulbIcon className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200">Creation Studio</h2>
      </div>

      {/* Input Area */}
      <div className="bg-white/40 dark:bg-gray-800/60 backdrop-blur-md rounded-2xl p-4 shadow-lg transition-all duration-300 focus-within:shadow-cyan-500/20 focus-within:scale-[1.01]">
        <textarea
          value={thought}
          onChange={(e) => setThought(e.target.value)}
          placeholder="How are you feeling? Or choose a template..."
          className="w-full bg-transparent border-none focus:ring-0 resize-none h-20 text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500"
        />
        
        {/* Templates */}
        <div className="flex space-x-2 overflow-x-auto pb-2 mt-2 scrollbar-hide">
          {templates.map((t, i) => (
            <button
              key={i}
              onClick={() => setThought(prev => prev ? prev + ' ' + t : t)}
              className="flex-shrink-0 px-3 py-1.5 bg-cyan-100/50 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 text-xs rounded-full hover:bg-cyan-200 dark:hover:bg-cyan-800 transition-colors whitespace-nowrap"
            >
              {t}
            </button>
          ))}
        </div>

        {/* Action Button */}
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !thought.trim()}
          className={`w-full mt-4 py-3 rounded-xl text-white font-bold shadow-lg flex items-center justify-center space-x-2 transition-all duration-300 ${
            isGenerating || !thought.trim() 
              ? 'bg-gray-400 cursor-not-allowed' 
              : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 transform hover:scale-[1.02] shadow-cyan-500/30'
          }`}
        >
           {isGenerating ? (
             <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
           ) : (
             <>
               <span>Brainstorm</span>
               <span className="text-xl">✨</span>
             </>
           )}
        </button>
      </div>

      {/* Generated Results */}
      {generatedResults.length > 0 && (
        <div className="mt-6 space-y-3 animate-bloom">
          <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">Results</h3>
          {generatedResults.map((res, i) => (
            <div key={`res-${i}`} className="bg-white/60 dark:bg-gray-800/80 p-4 rounded-xl shadow-sm flex flex-col items-start gap-2 group hover:shadow-md transition-all">
              <p className="text-slate-700 dark:text-slate-200 text-sm font-medium">{res}</p>
              <div className="flex space-x-1 opacity-80 self-end">
                 {onUseAsJournal && (
                    <button onClick={() => onUseAsJournal(res)} className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 text-xs rounded-full hover:bg-blue-200 transition-colors">
                        Journal This
                    </button>
                 )}
                 <button onClick={() => handleSaveDraft(res)} className="p-2 text-cyan-600 hover:bg-cyan-100 dark:hover:bg-gray-700 rounded-full transition-colors" title="Save to Drafts">
                   <CheckIcon className="w-4 h-4" />
                 </button>
                 <button onClick={() => copyToClipboard(res)} className="p-2 text-slate-500 hover:bg-slate-200 dark:hover:bg-gray-700 rounded-full transition-colors" title="Copy">
                   <CopyIcon className="w-4 h-4" />
                 </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Saved Drafts */}
      {drafts.length > 0 && (
        <div className="mt-8 space-y-3">
           <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">My Drafts (Hive)</h3>
           <div className="space-y-3">
             {drafts.map((draft, i) => (
               <div key={i} className="bg-white/30 dark:bg-gray-800/40 backdrop-blur-sm p-4 rounded-xl border border-white/10 shadow-sm transition-all hover:bg-white/50 dark:hover:bg-gray-800/60">
                 {editingIndex === i ? (
                   <div className="flex flex-col space-y-2">
                     <textarea 
                       value={editText} 
                       onChange={(e) => setEditText(e.target.value)} 
                       className="w-full bg-white/50 dark:bg-black/20 rounded-lg p-2 text-sm focus:ring-2 focus:ring-cyan-400 outline-none"
                     />
                     <div className="flex justify-end space-x-2">
                       <button onClick={() => handleSaveEdit(i)} className="px-3 py-1 bg-green-500 text-white text-xs rounded-full">Save</button>
                       <button onClick={() => setEditingIndex(null)} className="px-3 py-1 bg-gray-400 text-white text-xs rounded-full">Cancel</button>
                     </div>
                   </div>
                 ) : (
                   <div className="flex justify-between items-start">
                     <p className="text-slate-800 dark:text-slate-200 text-sm leading-relaxed pr-2">{draft}</p>
                     <div className="flex flex-col space-y-1">
                       {onUseAsJournal && (
                         <button onClick={() => onUseAsJournal(draft)} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded-full transition-colors">
                           <PencilIcon className="w-4 h-4" />
                         </button>
                       )}
                       <button onClick={() => handleStartEdit(i, draft)} className="p-1.5 text-slate-400 hover:text-cyan-500 transition-colors">
                         <PencilIcon className="w-4 h-4" />
                       </button>
                       <button onClick={() => handleDeleteDraft(i)} className="p-1.5 text-slate-400 hover:text-red-500 transition-colors">
                         <TrashIcon className="w-4 h-4" />
                       </button>
                     </div>
                   </div>
                 )}
               </div>
             ))}
           </div>
        </div>
      )}

      {/* Snackbar */}
      {snackbar.show && (
        <div className={`fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 rounded-full shadow-2xl z-[60] flex items-center space-x-2 animate-bloom ${snackbar.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
          {snackbar.type === 'success' && <CheckIcon className="w-5 h-5" />}
          <span className="font-medium text-sm">{snackbar.message}</span>
        </div>
      )}
    </div>
  );
};

export default CreationWidget;
