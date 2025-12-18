
import React from 'react';
import { Difficulty, Operation, Language } from '../types';
import { translations } from '../translations';

interface SettingsProps {
  difficulty: Difficulty;
  operation: Operation;
  language: Language;
  onDifficultyChange: (d: Difficulty) => void;
  onOperationChange: (o: Operation) => void;
  onStart: () => void;
}

const Settings: React.FC<SettingsProps> = ({ 
  difficulty, 
  operation, 
  language,
  onDifficultyChange, 
  onOperationChange,
  onStart 
}) => {
  const t = translations[language];
  const difficulties: Difficulty[] = ['Easy', 'Medium', 'Hard'];
  const operations: Operation[] = ['Addition', 'Subtraction', 'Multiplication', 'Division'];

  return (
    <div className="bg-white p-8 rounded-3xl shadow-2xl border-4 border-emerald-400 max-w-lg w-full">
      <h2 className="text-3xl font-fredoka text-emerald-600 mb-6 text-center">{t.setupTitle}</h2>
      
      <div className="space-y-6">
        <div>
          <label className="block text-indigo-900 font-bold mb-3">{t.difficultyLabel}</label>
          <div className="grid grid-cols-3 gap-2">
            {difficulties.map((d) => (
              <button
                key={d}
                onClick={() => onDifficultyChange(d)}
                className={`py-2 px-4 rounded-xl font-bold transition-all ${
                  difficulty === d 
                  ? 'bg-emerald-500 text-white shadow-lg scale-105' 
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-indigo-900 font-bold mb-3">{t.operationLabel}</label>
          <div className="grid grid-cols-2 gap-3">
            {operations.map((o) => (
              <button
                key={o}
                onClick={() => onOperationChange(o)}
                className={`py-3 px-4 rounded-xl font-bold transition-all text-left flex items-center justify-between ${
                  operation === o 
                  ? 'bg-indigo-600 text-white shadow-lg scale-105' 
                  : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                }`}
              >
                <span>{o}</span>
                <span className="text-xl">
                  {o === 'Addition' && '+'}
                  {o === 'Subtraction' && '-'}
                  {o === 'Multiplication' && '×'}
                  {o === 'Division' && '÷'}
                </span>
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={onStart}
          className="w-full py-4 bg-yellow-400 hover:bg-yellow-500 text-indigo-900 font-fredoka text-xl rounded-2xl shadow-xl transition-all transform hover:scale-[1.02] active:scale-95 mt-4"
        >
          {t.startButton}
        </button>
      </div>
    </div>
  );
};

export default Settings;
