
import React, { useState } from 'react';
import { analyzeJobDescription } from '../services/geminiService';
import type { GeminiAnalysisResult } from '../types';
import { SparklesIcon } from '../constants';

interface GeminiAnalysisProps {
  jobDescription: string;
}

const GeminiAnalysis: React.FC<GeminiAnalysisProps> = ({ jobDescription }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeminiAnalysisResult | null>(null);

  const handleAnalyze = async () => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      const analysis = await analyzeJobDescription(jobDescription);
      if (analysis) {
        setResult(analysis);
      } else {
        setError('Failed to get analysis. The result was empty.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const AnalysisSection: React.FC<{ title: string; items?: string[] }> = ({ title, items }) => {
    if (!items || items.length === 0) return null;
    return (
        <div className="mb-4">
            <h4 className="font-semibold text-brand-blue mb-2">{title}</h4>
            <ul className="list-disc list-inside space-y-1 text-slate-300">
                {items.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
        </div>
    );
  };


  return (
    <div>
      <button
        onClick={handleAnalyze}
        disabled={!jobDescription || isLoading}
        className="w-full flex items-center justify-center gap-2 bg-brand-blue hover:bg-brand-blue-dark disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-md transition duration-300"
      >
        {isLoading ? (
          <>
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            Analyzing...
          </>
        ) : (
          <>
            <SparklesIcon />
            Generate AI Insights
          </>
        )}
      </button>
      
      {error && <div className="mt-4 text-red-400 bg-red-900/50 p-3 rounded-md">{error}</div>}
      
      {result && (
        <div className="mt-4 space-y-4 bg-slate-900/50 p-4 rounded-lg">
            <h3 className="text-lg font-bold text-slate-100 border-b border-slate-700 pb-2 mb-2">AI-Generated Insights</h3>
            <AnalysisSection title="Key Responsibilities" items={result.keyResponsibilities} />
            <AnalysisSection title="Required Skills" items={result.requiredSkills} />
            <AnalysisSection title="Suggested Questions for Interviewer" items={result.suggestedQuestions} />
            <AnalysisSection title="STAR Story Prompts" items={result.starStoryPrompts} />
        </div>
      )}
    </div>
  );
};

export default GeminiAnalysis;
