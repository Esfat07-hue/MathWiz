
import React, { useState, useEffect, useCallback, useRef } from 'react';
import Professor from './components/Professor';
import Settings from './components/Settings';
import VeoStudio from './components/VeoStudio';
import { Difficulty, Operation, GameState, ProfessorState, MathProblem, Language, GameMode } from './types';
import { generateProblem, getProfessorFeedback, transcribeAudio } from './geminiService';
import { translations } from './translations';
import { 
  Trophy, 
  Flame, 
  RefreshCcw, 
  BrainCircuit, 
  ArrowRight,
  HelpCircle,
  Lightbulb,
  Languages,
  Mic,
  Home,
  Calculator,
  Shapes,
  Gamepad2,
  Video,
  ChevronRight,
  Loader2,
  MicOff
} from 'lucide-react';

const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>('English');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [operation, setOperation] = useState<Operation>('Addition');
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userAnswer, setUserAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; explanation: string } | null>(null);
  const [isListening, setIsListening] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const t = translations[language];

  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    streak: 0,
    level: 1,
    currentMode: 'Home',
    currentProblem: null,
    history: [],
  });

  const [professor, setProfessor] = useState<ProfessorState>({
    mood: 'Happy',
    message: t.greetings,
  });

  useEffect(() => {
    if (gameState.currentMode === 'Home') {
      setProfessor(prev => ({ ...prev, message: t.greetings }));
    }
  }, [language, t.greetings, gameState.currentMode]);

  const fetchNewProblem = useCallback(async (overrides?: Partial<GameState>) => {
    setLoading(true);
    setShowHint(false);
    setUserAnswer('');
    setFeedback(null);
    const mode = overrides?.currentMode || gameState.currentMode;
    const level = overrides?.level || gameState.level;

    if (mode === 'VeoStudio' || mode === 'Home') {
      setLoading(false);
      return;
    }

    try {
      setProfessor({ mood: 'Thinking', message: t.thinking });
      const problem = await generateProblem(mode as GameMode, difficulty, level, operation, language);
      setGameState(prev => ({ ...prev, currentProblem: problem }));
      
      setTimeout(() => {
        setProfessor({ mood: 'Happy', message: t.ready });
        setLoading(false);
      }, 800);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  }, [difficulty, operation, language, t.thinking, t.ready, gameState.currentMode, gameState.level]);

  const startVoiceCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          setLoading(true);
          setProfessor({ mood: 'Thinking', message: t.transcribing });
          try {
            const transcript = await transcribeAudio(base64Audio);
            if (transcript && transcript !== 'none') {
              setUserAnswer(transcript);
            }
          } catch (err) {
            console.error("Transcription error:", err);
          } finally {
            setLoading(false);
            setProfessor({ mood: 'Happy', message: t.ready });
          }
        };
      };

      mediaRecorder.start();
      setIsListening(true);
    } catch (err) {
      console.error("Microphone access denied:", err);
    }
  };

  const stopVoiceCapture = () => {
    if (mediaRecorderRef.current && isListening) {
      mediaRecorderRef.current.stop();
      setIsListening(false);
    }
  };

  const handleModeSelect = (mode: GameMode | 'Home') => {
    setGameState(prev => ({ ...prev, currentMode: mode }));
    if (mode !== 'Home' && mode !== 'VeoStudio' && mode !== 'Arithmetic') {
      setIsPlaying(true);
      fetchNewProblem({ currentMode: mode, level: 1 });
    }
  };

  const handleStartArithmetic = () => {
    setIsPlaying(true);
    fetchNewProblem({ currentMode: 'Arithmetic', level: 1 });
  };

  const handleReset = () => {
    setIsPlaying(false);
    setGameState(prev => ({
      ...prev,
      currentMode: 'Home',
      currentProblem: null,
    }));
    setProfessor({ mood: 'Happy', message: t.finished });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!gameState.currentProblem || !userAnswer || loading) return;

    const numAnswer = parseInt(userAnswer);
    const isCorrect = numAnswer === gameState.currentProblem.answer;

    setLoading(true);
    const profFeedback = await getProfessorFeedback(isCorrect, gameState.currentProblem, numAnswer, language);
    
    setProfessor({
      mood: profFeedback.mood,
      message: profFeedback.message,
    });

    setFeedback({
      isCorrect,
      explanation: gameState.currentProblem.explanation
    });

    setGameState(prev => {
      const newLevel = isCorrect ? Math.min(prev.level + 1, 10) : prev.level;
      return {
        ...prev,
        score: isCorrect ? prev.score + (prev.level * 10) : prev.score,
        streak: isCorrect ? prev.streak + 1 : 0,
        level: newLevel,
        history: [
          {
            problem: prev.currentProblem!.expression,
            userAnswer: numAnswer,
            correctAnswer: prev.currentProblem!.answer,
            isCorrect,
          },
          ...prev.history,
        ].slice(0, 5),
      };
    });
    setLoading(false);
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'English' ? 'Bangla' : 'English');
  };

  const GameCard = ({ mode, title, desc, icon: Icon, color }: any) => (
    <button 
      onClick={() => handleModeSelect(mode)}
      className={`group relative overflow-hidden bg-white p-6 rounded-3xl shadow-lg border-2 border-transparent hover:border-${color}-400 transition-all transform hover:-translate-y-1 text-left`}
    >
      <div className={`w-14 h-14 rounded-2xl bg-${color}-50 flex items-center justify-center text-${color}-600 mb-4 group-hover:scale-110 transition-transform`}>
        <Icon size={32} />
      </div>
      <h3 className="text-xl font-fredoka text-gray-800 mb-1">{title}</h3>
      <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
      <div className={`absolute top-4 right-4 text-${color}-200 opacity-0 group-hover:opacity-100 transition-opacity`}>
        <ChevronRight size={24} />
      </div>
    </button>
  );

  return (
    <div className={`min-h-screen flex flex-col items-center p-4 md:p-8 space-y-8 bg-emerald-50 ${language === 'Bangla' ? 'font-bangla' : ''}`}>
      {/* Header */}
      <div className="w-full max-w-5xl flex items-center justify-between bg-white px-6 py-4 rounded-3xl shadow-md border-b-4 border-indigo-200">
        <div 
          className="flex items-center space-x-2 cursor-pointer" 
          onClick={handleReset}
        >
          <BrainCircuit className="text-indigo-600 w-8 h-8" />
          <h1 className="text-xl md:text-2xl font-fredoka text-indigo-600 uppercase tracking-tight">{t.appTitle}</h1>
        </div>
        
        <div className="flex items-center space-x-2 md:space-x-4">
          <button 
            onClick={toggleLanguage}
            className="flex items-center space-x-1 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-full text-indigo-700 text-sm font-bold transition-colors border border-indigo-200"
          >
            <Languages size={18} />
            <span className="hidden sm:inline">{language === 'English' ? 'বাংলা' : 'English'}</span>
          </button>
          
          <div className="flex items-center space-x-3 bg-emerald-50 px-4 py-1.5 rounded-full border border-emerald-100">
            <div className="flex items-center space-x-1">
              <Trophy className="text-yellow-500 w-5 h-5" />
              <span className="text-lg font-bold text-indigo-900">{gameState.score}</span>
            </div>
            <div className="flex items-center space-x-1">
              <Flame className="text-orange-500 w-5 h-5" />
              <span className="text-lg font-bold text-indigo-900">{gameState.streak}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Professor View */}
        <div className="flex flex-col items-center justify-center lg:sticky lg:top-8 order-last lg:order-first">
          <Professor state={professor} />
          
          {gameState.currentMode !== 'Home' && (
            <button 
              onClick={handleReset}
              className="mt-6 flex items-center space-x-2 text-indigo-500 hover:text-indigo-700 font-bold transition-colors"
            >
              <Home size={18} />
              <span>{t.backToHome}</span>
            </button>
          )}
        </div>

        {/* Content View */}
        <div className="w-full">
          {gameState.currentMode === 'Home' ? (
            <div className="space-y-8">
              <div className="text-center lg:text-left">
                <h2 className="text-3xl font-fredoka text-indigo-800 mb-2">{t.homeSubtitle}</h2>
                <p className="text-indigo-400 font-medium">Progress Level: {gameState.level}/10</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <GameCard 
                  mode="Arithmetic" 
                  title={t.gameArithmetic} 
                  desc={t.gameArithmeticDesc} 
                  icon={Calculator} 
                  color="emerald" 
                />
                <GameCard 
                  mode="Shapes" 
                  title={t.gameShapes} 
                  desc={t.gameShapesDesc} 
                  icon={Shapes} 
                  color="blue" 
                />
                <GameCard 
                  mode="Logic" 
                  title={t.gameLogic} 
                  desc={t.gameLogicDesc} 
                  icon={Gamepad2} 
                  color="orange" 
                />
                <GameCard 
                  mode="VeoStudio" 
                  title={t.gameVeo} 
                  desc={t.gameVeoDesc} 
                  icon={Video} 
                  color="purple" 
                />
              </div>
            </div>
          ) : gameState.currentMode === 'Arithmetic' && !isPlaying ? (
            <Settings 
              difficulty={difficulty}
              operation={operation}
              language={language}
              onDifficultyChange={setDifficulty}
              onOperationChange={setOperation}
              onStart={handleStartArithmetic}
            />
          ) : gameState.currentMode === 'VeoStudio' ? (
            <VeoStudio language={language} />
          ) : (
            <div className="w-full bg-white p-6 md:p-8 rounded-3xl shadow-2xl border-4 border-indigo-400">
              <div className="flex justify-between items-center mb-6">
                <span className="bg-indigo-100 text-indigo-600 font-bold px-4 py-1 rounded-full text-sm">
                  {t.levelLabel} {gameState.level}
                </span>
                <span className="text-gray-400 text-xs font-bold uppercase tracking-widest">{gameState.currentMode}</span>
              </div>

              {loading && !gameState.currentProblem ? (
                <div className="flex flex-col items-center justify-center py-12 space-y-4">
                  <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
                  <p className="text-indigo-600 font-bold">{t.loadingProblem}</p>
                </div>
              ) : gameState.currentProblem && (
                <div className="space-y-6">
                  <div className="bg-indigo-50 p-6 rounded-2xl border-2 border-indigo-100 relative">
                    <p className="text-xl md:text-2xl text-indigo-900 font-medium leading-relaxed mb-4">
                      {gameState.currentProblem.problemText}
                    </p>
                    <div className="flex items-center justify-center bg-white p-6 rounded-xl border-dashed border-2 border-indigo-200">
                      <span className="text-3xl md:text-4xl font-fredoka text-indigo-600">
                        {gameState.currentProblem.expression} = ?
                      </span>
                    </div>
                  </div>

                  {!feedback ? (
                    <div className="space-y-4">
                      <div className="flex items-center space-x-2">
                        <input
                          autoFocus
                          type="number"
                          value={userAnswer}
                          onChange={(e) => setUserAnswer(e.target.value)}
                          placeholder={t.answerPlaceholder}
                          className="flex-1 text-center py-5 text-3xl font-fredoka rounded-2xl border-4 border-indigo-100 focus:border-indigo-400 focus:outline-none transition-all placeholder:text-indigo-200"
                        />
                        <button
                          onMouseDown={startVoiceCapture}
                          onMouseUp={stopVoiceCapture}
                          onMouseLeave={stopVoiceCapture}
                          className={`p-5 rounded-2xl border-4 transition-all ${
                            isListening 
                              ? 'bg-red-500 border-red-200 text-white animate-pulse' 
                              : 'bg-white border-indigo-100 text-indigo-400 hover:border-indigo-300'
                          }`}
                        >
                          {isListening ? <Mic size={32} /> : <MicOff size={32} />}
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
                        <button
                          onClick={() => setShowHint(true)}
                          className="flex-1 py-4 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-2xl font-bold flex items-center justify-center space-x-2 border-2 border-amber-200"
                        >
                          <Lightbulb size={20} />
                          <span>{t.hintButton}</span>
                        </button>
                        <button
                          onClick={() => handleSubmit()}
                          disabled={!userAnswer || loading}
                          className="flex-[2] py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-fredoka text-xl shadow-lg transition-all active:scale-95 disabled:opacity-50"
                        >
                          {t.submitButton}
                        </button>
                      </div>

                      {showHint && (
                        <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 flex items-start space-x-3">
                          <HelpCircle className="text-amber-500 shrink-0 mt-1" />
                          <p className="text-amber-800 text-sm">
                            <span className="font-bold">{t.hintPrefix}</span> {gameState.currentProblem.hint}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className={`p-6 rounded-2xl flex flex-col items-center text-center space-y-3 ${
                        feedback.isCorrect ? 'bg-emerald-50 border-2 border-emerald-200' : 'bg-red-50 border-2 border-red-200'
                      }`}>
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center text-white text-3xl mb-2 ${
                          feedback.isCorrect ? 'bg-emerald-500' : 'bg-red-500'
                        }`}>
                          {feedback.isCorrect ? '✓' : '✗'}
                        </div>
                        <h3 className={`text-2xl font-fredoka ${feedback.isCorrect ? 'text-emerald-700' : 'text-red-700'}`}>
                          {feedback.isCorrect ? t.correctTitle : t.incorrectTitle}
                        </h3>
                        <p className="text-indigo-800 italic">
                          {feedback.explanation}
                        </p>
                      </div>

                      <button
                        onClick={() => fetchNewProblem()}
                        className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-fredoka text-xl shadow-lg flex items-center justify-center space-x-3 transition-all transform active:scale-95"
                      >
                        <span>{t.nextButton}</span>
                        <ArrowRight />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Lab History Section */}
              {gameState.history.length > 0 && (
                <div className="mt-8 border-t-2 border-indigo-50 pt-6">
                  <h4 className="text-sm font-fredoka text-indigo-400 mb-4 uppercase tracking-widest">{t.historyTitle}</h4>
                  <div className="space-y-2">
                    {gameState.history.map((h, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-indigo-50 rounded-xl text-sm">
                        <span className="font-bold text-indigo-900">{h.problem}</span>
                        <div className="flex items-center space-x-3">
                          <span className={`px-2 py-0.5 rounded-md font-bold ${h.isCorrect ? 'bg-emerald-200 text-emerald-800' : 'bg-red-200 text-red-800'}`}>
                            {h.userAnswer}
                          </span>
                          {!h.isCorrect && (
                            <span className="text-xs text-indigo-400 font-bold">{t.correctIndicator} {h.correctAnswer}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      
      {/* Decorative BG Elements */}
      <div className="fixed top-20 left-10 text-emerald-100 -z-10 animate-pulse hidden lg:block">
        <BrainCircuit size={120} />
      </div>
      <div className="fixed bottom-20 right-10 text-indigo-100 -z-10 animate-bounce hidden lg:block">
        <Trophy size={140} />
      </div>
    </div>
  );
};

export default App;
