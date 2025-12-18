
import React, { useState } from 'react';
import { Language } from '../types';
import { translations } from '../translations';
import { generateVeoVideo } from '../geminiService';
import { Upload, Play, Loader2, Key } from 'lucide-react';

interface VeoStudioProps {
  language: Language;
}

const VeoStudio: React.FC<VeoStudioProps> = ({ language }) => {
  const t = translations[language];
  const [image, setImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9'>('16:9');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasKey, setHasKey] = useState(false);

  const checkKey = async () => {
    // @ts-ignore
    const selected = await window.aistudio.hasSelectedApiKey();
    if (selected) {
      setHasKey(true);
    } else {
      // @ts-ignore
      await window.aistudio.openSelectKey();
      setHasKey(true);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setImage(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!image || !prompt) return;
    setLoading(true);
    setVideoUrl(null);
    try {
      const b64 = image.split(',')[1];
      const url = await generateVeoVideo(b64, prompt, aspectRatio);
      setVideoUrl(url);
    } catch (err) {
      console.error(err);
      if (err instanceof Error && err.message.includes("Requested entity was not found")) {
        setHasKey(false);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!hasKey) {
    return (
      <div className="bg-white p-8 rounded-3xl shadow-xl border-4 border-indigo-400 text-center max-w-md w-full">
        <Key className="mx-auto w-12 h-12 text-indigo-500 mb-4" />
        <h2 className="text-2xl font-fredoka text-indigo-700 mb-4">Paid API Key Required</h2>
        <p className="text-gray-600 mb-6 text-sm">To use Veo Video generation, you must select your own API key from a paid GCP project.</p>
        <button 
          onClick={checkKey}
          className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors w-full"
        >
          Select API Key
        </button>
        <a 
          href="https://ai.google.dev/gemini-api/docs/billing" 
          target="_blank" 
          rel="noopener noreferrer"
          className="block mt-4 text-xs text-indigo-400 underline"
        >
          Billing Documentation
        </a>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 md:p-8 rounded-3xl shadow-2xl border-4 border-purple-400 w-full max-w-2xl">
      <h2 className="text-3xl font-fredoka text-purple-600 mb-6 text-center">{t.gameVeo}</h2>
      
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col space-y-2">
            <label className="text-sm font-bold text-gray-700">1. Upload Image</label>
            <label className="border-2 border-dashed border-purple-200 rounded-xl h-40 flex flex-col items-center justify-center cursor-pointer hover:bg-purple-50 transition-colors overflow-hidden">
              {image ? (
                <img src={image} className="w-full h-full object-cover" alt="Upload" />
              ) : (
                <>
                  <Upload className="text-purple-400" />
                  <span className="text-xs text-purple-400 mt-2">Click to upload</span>
                </>
              )}
              <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
            </label>
          </div>
          
          <div className="flex flex-col space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">2. Select Aspect Ratio</label>
              <div className="flex space-x-2">
                <button 
                  onClick={() => setAspectRatio('16:9')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg border-2 ${aspectRatio === '16:9' ? 'bg-purple-600 text-white border-purple-600' : 'border-purple-200 text-purple-600'}`}
                >
                  {t.veoLandscape}
                </button>
                <button 
                  onClick={() => setAspectRatio('9:16')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg border-2 ${aspectRatio === '9:16' ? 'bg-purple-600 text-white border-purple-600' : 'border-purple-200 text-purple-600'}`}
                >
                  {t.veoPortrait}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">3. Animation Prompt</label>
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={t.veoPromptPlaceholder}
                className="w-full p-3 rounded-xl border-2 border-purple-100 focus:border-purple-400 outline-none text-sm resize-none h-20"
              />
            </div>
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading || !image || !prompt}
          className="w-full py-4 bg-purple-600 text-white font-fredoka text-xl rounded-2xl shadow-lg hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center space-x-3 transition-transform active:scale-95"
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" />
              <span>{t.videoGenerating}</span>
            </>
          ) : (
            <>
              <Play fill="white" />
              <span>{t.generateVideo}</span>
            </>
          )}
        </button>

        {videoUrl && (
          <div className="mt-6 rounded-2xl overflow-hidden shadow-xl border-2 border-purple-100">
            <video src={videoUrl} controls autoPlay className="w-full" />
          </div>
        )}
      </div>
    </div>
  );
};

export default VeoStudio;
