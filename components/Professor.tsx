
import React from 'react';
import { ProfessorState } from '../types';

interface ProfessorProps {
  state: ProfessorState;
}

const Professor: React.FC<ProfessorProps> = ({ state }) => {
  const getAvatarUrl = () => {
    switch (state.mood) {
      case 'Happy': return 'https://api.dicebear.com/7.x/bottts/svg?seed=Professor&backgroundColor=b6e3f4&eyes=happy&mouth=smile01';
      case 'Thinking': return 'https://api.dicebear.com/7.x/bottts/svg?seed=Professor&backgroundColor=b6e3f4&eyes=round&mouth=diagram';
      case 'Encouraging': return 'https://api.dicebear.com/7.x/bottts/svg?seed=Professor&backgroundColor=b6e3f4&eyes=hearts&mouth=smile02';
      case 'Surprised': return 'https://api.dicebear.com/7.x/bottts/svg?seed=Professor&backgroundColor=b6e3f4&eyes=robocop&mouth=bite';
      default: return 'https://api.dicebear.com/7.x/bottts/svg?seed=Professor&backgroundColor=b6e3f4';
    }
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="relative">
        <div className="w-32 h-32 md:w-48 md:h-48 rounded-full border-4 border-indigo-400 overflow-hidden bg-indigo-50 shadow-xl transition-all duration-500 transform hover:scale-105">
          <img 
            src={getAvatarUrl()} 
            alt="The Professor" 
            className="w-full h-full object-cover"
          />
        </div>
        <div className="absolute -top-2 -right-2 bg-yellow-400 text-xs font-bold px-2 py-1 rounded-full shadow-md animate-bounce">
          MATH LAB
        </div>
      </div>
      
      <div className="relative max-w-xs md:max-w-md">
        <div className="bg-white p-4 rounded-2xl shadow-lg border-2 border-indigo-100 relative">
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white rotate-45 border-l-2 border-t-2 border-indigo-100"></div>
          <p className="text-indigo-800 font-medium text-center text-sm md:text-base italic">
            "{state.message}"
          </p>
        </div>
      </div>
    </div>
  );
};

export default Professor;
