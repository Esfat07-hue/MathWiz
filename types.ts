
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type Operation = 'Addition' | 'Subtraction' | 'Multiplication' | 'Division';
export type Language = 'English' | 'Bangla';
export type GameMode = 'Arithmetic' | 'Shapes' | 'Logic' | 'VeoStudio';

export interface MathProblem {
  problemText: string;
  expression: string;
  answer: number;
  explanation: string;
  hint: string;
}

export interface GameState {
  score: number;
  streak: number;
  level: number;
  currentMode: GameMode | 'Home';
  currentProblem: MathProblem | null;
  history: {
    problem: string;
    userAnswer: number | string;
    correctAnswer: number | string;
    isCorrect: boolean;
  }[];
}

export interface ProfessorState {
  mood: 'Happy' | 'Thinking' | 'Encouraging' | 'Surprised';
  message: string;
}
