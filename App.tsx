import React, { useState, useEffect, useCallback } from 'react';
import type { InterviewPrepData, StarStory, Question } from './types';
import SectionCard from './components/SectionCard';
import EditableField from './components/EditableField';
import GeminiAnalysis from './components/GeminiAnalysis';
import { PlusIcon, TrashIcon, SparklesIcon } from './constants';
import { researchCompany, generateStarStory, generateInterviewQuestions } from './services/geminiService';

const LOCAL_STORAGE_KEY = 'interview-prep-data-v1';

const getInitialState = (): InterviewPrepData => {
  const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (savedData) {
    try {
      return JSON.parse(savedData);
    } catch (e) {
      console.error("Failed to parse saved data", e);
    }
  }
  return {
    jobDetails: { companyName: '', jobTitle: '', jobDescription: '' },
    companyResearch: { mission: '', values: '', recentNews: '', products: '', competitors: '' },
    elevatorPitch: '',
    resume: '',
    starStories: [{
      id: crypto.randomUUID(),
      situation: 'After a major hailstorm, our claims department experienced a 300% surge in auto damage claims.',
      task: 'My goal was to process the claims efficiently while maintaining high customer satisfaction and avoiding backlog.',
      action: 'I developed a new triage system, coordinated a team of temporary adjusters, and implemented proactive communication templates to keep policyholders informed.',
      result: 'We reduced the average claim processing time by 40% compared to previous surge events and received a 15% higher customer satisfaction score.'
    }],
    questionsForInterviewer: [{ id: crypto.randomUUID(), text: 'What does success look like in this role in the first 90 days?' }],
    notes: '',
  };
};

const App: React.FC = () => {
  const [prepData, setPrepData] = useState<InterviewPrepData>(getInitialState);
  const [isResearching, setIsResearching] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [generatingStoryId, setGeneratingStoryId] = useState<string | null>(null);
  const [storyError, setStoryError] = useState<{ [key: string]: string | null }>({});
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(prepData));
  }, [prepData]);

  const handleFieldChange = useCallback(<T extends keyof InterviewPrepData, K extends keyof InterviewPrepData[T]>(
    section: T,
    field: K,
    value: string
  ) => {
    setPrepData(prev => ({
      ...prev,
      [section]: {
        ...(prev[section] as object),
        [field]: value,
      },
    }));
  }, []);

  const handleSimpleFieldChange = useCallback((field: keyof InterviewPrepData, value: string) => {
    setPrepData(prev => ({ ...prev, [field]: value }));
  }, []);
  
  const handleResearchCompany = async () => {
    if (!prepData.jobDetails.companyName) return;
    setIsResearching(true);
    setResearchError(null);
    try {
      const result = await researchCompany(prepData.jobDetails.companyName);
      if (result) {
        setPrepData(prev => ({
          ...prev,
          companyResearch: {
            mission: result.mission || prev.companyResearch.mission,
            values: result.values || prev.companyResearch.values,
            recentNews: result.recentNews || prev.companyResearch.recentNews,
            products: result.products || prev.companyResearch.products,
            competitors: result.competitors || prev.companyResearch.competitors,
          }
        }));
      } else {
        setResearchError('Failed to get company research. The result was empty.');
      }
    } catch (e) {
      setResearchError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setIsResearching(false);
    }
  };

  const handleGenerateStarStory = useCallback(async (storyId: string) => {
    const story = prepData.starStories.find(s => s.id === storyId);
    if (!story || !story.situation || !story.task || !prepData.jobDetails.jobDescription) return;
    
    setGeneratingStoryId(storyId);
    setStoryError(prev => ({ ...prev, [storyId]: null }));
    
    try {
      const result = await generateStarStory(prepData.jobDetails.jobDescription, story.situation, story.task, prepData.resume);
      if (result) {
        // Use functional updates to ensure we're updating based on the latest state
        setPrepData(prev => ({
            ...prev,
            starStories: prev.starStories.map(s => 
                s.id === storyId ? { ...s, action: result.action, result: result.result } : s
            )
        }));
      } else {
        setStoryError(prev => ({ ...prev, [storyId]: 'Failed to generate story suggestions.' }));
      }
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setStoryError(prev => ({ ...prev, [storyId]: errorMessage }));
    } finally {
      setGeneratingStoryId(null);
    }
  }, [prepData.jobDetails.jobDescription, prepData.starStories, prepData.resume]);

  const handleGenerateQuestions = async () => {
      if (!prepData.jobDetails.jobDescription) return;
      setIsGeneratingQuestions(true);
      setQuestionsError(null);
      try {
        const result = await generateInterviewQuestions(prepData.jobDetails.jobDescription, prepData.jobDetails.companyName);
        if (result && result.length > 0) {
          const newQuestions = result.map(text => ({ id: crypto.randomUUID(), text }));
          setPrepData(prev => ({
            ...prev,
            questionsForInterviewer: [...prev.questionsForInterviewer, ...newQuestions]
          }));
        } else {
          setQuestionsError('Failed to generate questions. The result was empty.');
        }
      } catch (e) {
        setQuestionsError(e instanceof Error ? e.message : 'An unknown error occurred.');
      } finally {
        setIsGeneratingQuestions(false);
      }
    };

  const addStarStory = useCallback(() => {
    const newStory: StarStory = { id: crypto.randomUUID(), situation: '', task: '', action: '', result: '' };
    setPrepData(prev => ({ ...prev, starStories: [...prev.starStories, newStory] }));
  }, []);

  const updateStarStory = useCallback((id: string, field: keyof Omit<StarStory, 'id'>, value: string) => {
    setPrepData(prev => ({
      ...prev,
      starStories: prev.starStories.map(story =>
        story.id === id ? { ...story, [field]: value } : story
      ),
    }));
  }, []);
  
  const removeStarStory = useCallback((id: string) => {
    setPrepData(prev => ({ ...prev, starStories: prev.starStories.filter(story => story.id !== id) }));
  }, []);

  const addQuestion = useCallback(() => {
    const newQuestion: Question = { id: crypto.randomUUID(), text: '' };
    setPrepData(prev => ({ ...prev, questionsForInterviewer: [...prev.questionsForInterviewer, newQuestion] }));
  }, []);

  const updateQuestion = useCallback((id: string, value: string) => {
    setPrepData(prev => ({
      ...prev,
      questionsForInterviewer: prev.questionsForInterviewer.map(q =>
        q.id === id ? { ...q, text: value } : q
      ),
    }));
  }, []);

  const removeQuestion = useCallback((id: string) => {
    setPrepData(prev => ({ ...prev, questionsForInterviewer: prev.questionsForInterviewer.filter(q => q.id !== id) }));
  }, []);
  
  const handleClearData = () => {
    if (window.confirm("Are you sure you want to clear all data? This action cannot be undone.")) {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      // Reset to a state with empty values but preserving the initial structure
       setPrepData({
          jobDetails: { companyName: '', jobTitle: '', jobDescription: '' },
          companyResearch: { mission: '', values: '', recentNews: '', products: '', competitors: '' },
          elevatorPitch: '',
          resume: '',
          starStories: [],
          questionsForInterviewer: [],
          notes: '',
       });
    }
  };


  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8 bg-slate-900 bg-gradient-to-br from-slate-900 to-slate-800">
      <header className="text-center mb-8">
        <h1 className="text-4xl font-extrabold text-white tracking-tight">AI-Powered Interview Prep Dashboard</h1>
        <p className="text-slate-400 mt-2">Your all-in-one workspace to ace the next interview.</p>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column */}
        <div className="space-y-8">
          <SectionCard title="Job Details">
            <EditableField label="Company Name" value={prepData.jobDetails.companyName} onChange={e => handleFieldChange('jobDetails', 'companyName', e.target.value)} placeholder="e.g., Google" />
            <EditableField label="Job Title" value={prepData.jobDetails.jobTitle} onChange={e => handleFieldChange('jobDetails', 'jobTitle', e.target.value)} placeholder="e.g., Senior Frontend Engineer" />
            <EditableField label="Job Description" value={prepData.jobDetails.jobDescription} onChange={e => handleFieldChange('jobDetails', 'jobDescription', e.target.value)} placeholder="Paste the job description here..." isTextarea rows={8} />
          </SectionCard>
          
          <SectionCard title="Your Resume">
            <EditableField 
              label="Paste Your Resume Text" 
              value={prepData.resume} 
              onChange={e => handleSimpleFieldChange('resume', e.target.value)} 
              placeholder="Paste the full text of your resume here to get personalized STAR story examples..." 
              isTextarea 
              rows={10} 
            />
          </SectionCard>

          <SectionCard title="AI Analysis">
             <GeminiAnalysis jobDescription={prepData.jobDetails.jobDescription} />
          </SectionCard>

          <SectionCard 
            title="Company Research"
            actions={
              <button 
                onClick={handleResearchCompany} 
                disabled={!prepData.jobDetails.companyName || isResearching}
                className="flex items-center gap-2 text-sm bg-brand-blue hover:bg-brand-blue-dark text-white font-semibold py-1 px-3 rounded-md transition disabled:bg-slate-600 disabled:cursor-not-allowed"
              >
                {isResearching ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Researching...
                  </>
                ) : (
                  <>
                    <SparklesIcon /> Generate AI Research
                  </>
                )}
              </button>
            }
          >
            {researchError && <div className="mb-4 text-red-400 bg-red-900/50 p-3 rounded-md">{researchError}</div>}
            <EditableField label="Mission / Vision" value={prepData.companyResearch.mission} onChange={e => handleFieldChange('companyResearch', 'mission', e.target.value)} placeholder="What is the company's core purpose?" isTextarea />
            <EditableField label="Core Values" value={prepData.companyResearch.values} onChange={e => handleFieldChange('companyResearch', 'values', e.target.value)} placeholder="What principles guide them?" isTextarea />
            <EditableField label="Recent News / Initiatives" value={prepData.companyResearch.recentNews} onChange={e => handleFieldChange('companyResearch', 'recentNews', e.target.value)} placeholder="Recent product launches, earnings calls, etc." isTextarea />
            <EditableField label="Products / Services" value={prepData.companyResearch.products} onChange={e => handleFieldChange('companyResearch', 'products', e.target.value)} placeholder="What do they sell or offer?" isTextarea />
            <EditableField label="Key Competitors" value={prepData.companyResearch.competitors} onChange={e => handleFieldChange('companyResearch', 'competitors', e.target.value)} placeholder="Who are their main rivals?" isTextarea />
          </SectionCard>
        </div>

        {/* Right Column */}
        <div className="space-y-8">
          <SectionCard title="Your 'Tell Me About Yourself' Pitch">
            <EditableField label="My 90-Second Pitch" value={prepData.elevatorPitch} onChange={e => handleSimpleFieldChange('elevatorPitch', e.target.value)} placeholder="Craft your compelling career story here..." isTextarea rows={6} />
          </SectionCard>
          
          <SectionCard title="STAR Method Stories" actions={
            <button onClick={addStarStory} className="flex items-center gap-1 text-sm bg-brand-blue hover:bg-brand-blue-dark text-white font-semibold py-1 px-3 rounded-md transition"><PlusIcon /> Add Story</button>
          }>
            <div className="w-24 h-1 bg-brand-blue rounded-full mx-auto mb-6"></div>
            <div className="space-y-4">
              {prepData.starStories.map((story, index) => (
                <div key={story.id} className="bg-slate-700/50 p-4 rounded-lg border border-slate-600">
                  <div className="flex justify-between items-center mb-2">
                     <h3 className="font-bold text-slate-200">Story #{index + 1}</h3>
                     <button
                        onClick={() => handleGenerateStarStory(story.id)}
                        disabled={!story.situation || !story.task || !prepData.jobDetails.jobDescription || generatingStoryId === story.id}
                        className="flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:text-cyan-300 transition disabled:text-slate-500 disabled:cursor-not-allowed"
                     >
                        {generatingStoryId === story.id ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-cyan-300"></div>
                            <span>Generating...</span>
                          </>
                        ) : (
                          'Generate responses'
                        )}
                      </button>
                     <button onClick={() => removeStarStory(story.id)} className="text-slate-400 hover:text-red-400 transition"><TrashIcon /></button>
                  </div>
                   {storyError[story.id] && <div className="mb-2 text-sm text-red-400 bg-red-900/50 p-2 rounded-md">{storyError[story.id]}</div>}
                  <EditableField label="Situation" value={story.situation} onChange={e => updateStarStory(story.id, 'situation', e.target.value)} isTextarea rows={2} />
                  <EditableField label="Task" value={story.task} onChange={e => updateStarStory(story.id, 'task', e.target.value)} isTextarea rows={2} />
                  <EditableField label="Action" value={story.action} onChange={e => updateStarStory(story.id, 'action', e.target.value)} isTextarea rows={2} />
                  <EditableField label="Result" value={story.result} onChange={e => updateStarStory(story.id, 'result', e.target.value)} isTextarea rows={2} />
                </div>
              ))}
              {prepData.starStories.length === 0 && <p className="text-slate-400 text-center py-4">No stories added yet. Click 'Add Story' to begin.</p>}
            </div>
          </SectionCard>
          
          <SectionCard 
            title="Questions for the Interviewer" 
            actions={
              <div className="flex items-center gap-4">
                  <button
                    onClick={handleGenerateQuestions}
                    disabled={isGeneratingQuestions || !prepData.jobDetails.jobDescription}
                    className="flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:text-cyan-300 transition disabled:text-slate-500 disabled:cursor-not-allowed"
                  >
                    {isGeneratingQuestions ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-cyan-300"></div>
                        <span>Generating...</span>
                      </>
                    ) : (
                      'Generate questions'
                    )}
                  </button>
                  <button onClick={addQuestion} className="flex items-center gap-1 text-sm bg-brand-blue hover:bg-brand-blue-dark text-white font-semibold py-1 px-3 rounded-md transition"><PlusIcon /> Add Question</button>
              </div>
            }
          >
            {questionsError && <div className="mb-2 text-red-400 bg-red-900/50 p-3 rounded-md">{questionsError}</div>}
            <div className="space-y-2">
              {prepData.questionsForInterviewer.map(q => (
                <div key={q.id} className="flex items-center gap-2">
                  <input type="text" value={q.text} onChange={e => updateQuestion(q.id, e.target.value)} placeholder="Type your question here..." className="flex-grow bg-slate-700/50 border border-slate-600 rounded-md p-2 text-slate-200 placeholder-slate-400 focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition duration-200" />
                  <button onClick={() => removeQuestion(q.id)} className="text-slate-400 hover:text-red-400 transition flex-shrink-0"><TrashIcon /></button>
                </div>
              ))}
              {prepData.questionsForInterviewer.length === 0 && <p className="text-slate-400 text-center py-4">No questions added yet. Asking thoughtful questions is key!</p>}
            </div>
          </SectionCard>
          
          <SectionCard title="General Notes">
            <EditableField label="Brain Dump" value={prepData.notes} onChange={e => handleSimpleFieldChange('notes', e.target.value)} placeholder="Jot down any other thoughts, names, or follow-up actions here." isTextarea rows={5} />
          </SectionCard>
        </div>
      </main>
      
      <footer className="text-center mt-8">
        <button 
          onClick={handleClearData} 
          className="bg-red-800 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition duration-300 text-sm"
        >
          Clear All Data
        </button>
        <p className="text-slate-500 mt-4 text-sm">All data is saved locally in your browser.</p>
      </footer>
    </div>
  );
};

export default App;