export interface StarStory {
  id: string;
  situation: string;
  task: string;
  action:string;
  result: string;
}

export interface Question {
  id: string;
  text: string;
}

export interface CompanyResearchData {
  mission: string;
  values: string;
  recentNews: string;
  products: string;
  competitors: string;
}

export interface InterviewPrepData {
  jobDetails: {
    companyName: string;
    jobTitle: string;
    jobDescription: string;
  };
  companyResearch: CompanyResearchData;
  elevatorPitch: string;
  resume: string;
  starStories: StarStory[];
  questionsForInterviewer: Question[];
  notes: string;
}

export interface GeminiAnalysisResult {
  keyResponsibilities: string[];
  requiredSkills: string[];
  suggestedQuestions: string[];
  starStoryPrompts: string[];
}

export type CompanyResearchResult = CompanyResearchData;

export interface StarStorySuggestion {
  action: string;
  result: string;
}