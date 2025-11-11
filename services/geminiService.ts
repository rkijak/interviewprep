import { GoogleGenAI, Type } from '@google/genai';
import type { GeminiAnalysisResult, CompanyResearchResult, StarStorySuggestion } from '../types';

export const analyzeJobDescription = async (jobDescription: string): Promise<GeminiAnalysisResult | null> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set. Please configure it in your environment.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
    Analyze the following job description and extract key information. Provide the output in a structured JSON format. Do not include markdown formatting like \`\`\`json in your response.

    Job Description:
    ---
    ${jobDescription}
    ---

    Based on the description, provide:
    1.  A list of the key responsibilities of the role.
    2.  A list of the most important required skills (both technical and soft skills).
    3.  A list of suggested questions a candidate could ask the interviewer based on this role and company.
    4.  A list of prompts for STAR method stories that would be relevant to this role's responsibilities and required skills.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            keyResponsibilities: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: 'A list of key responsibilities for the job.'
            },
            requiredSkills: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: 'A list of the most important required skills, both technical and soft.'
            },
            suggestedQuestions: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: 'A list of insightful questions the candidate could ask the interviewer.'
            },
            starStoryPrompts: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: 'A list of prompts for STAR method stories relevant to this role.'
            },
          },
        },
      },
    });

    const parsed = JSON.parse(response.text.trim());
    return parsed as GeminiAnalysisResult;
  } catch (error) {
    console.error("Error analyzing job description with Gemini:", error);
    return null;
  }
};

export const researchCompany = async (companyName: string): Promise<CompanyResearchResult | null> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set. Please configure it in your environment.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
    Conduct research on the company "${companyName}". Provide the output in a structured JSON format. Do not include markdown formatting like \`\`\`json in your response.
    
    For "${companyName}", please provide:
    1.  A concise summary of their mission or vision statement.
    2.  A list of their stated core values or guiding principles.
    3.  A summary of recent significant news, product launches, or initiatives (within the last 6-12 months).
    4.  A brief overview of their main products or services.
    5.  A list of their key competitors in the market.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            mission: {
              type: Type.STRING,
              description: "The company's mission or vision statement."
            },
            values: {
              type: Type.STRING,
              description: "A summary of the company's core values or principles."
            },
            recentNews: {
              type: Type.STRING,
              description: "A summary of recent significant news or initiatives."
            },
            products: {
              type: Type.STRING,
              description: "An overview of the company's main products or services."
            },
            competitors: {
              type: Type.STRING,
              description: "A list of the company's key competitors."
            },
          },
        },
      },
    });

    const parsed = JSON.parse(response.text.trim());
    return parsed as CompanyResearchResult;
  } catch (error) {
    console.error(`Error researching company "${companyName}" with Gemini:`, error);
    return null;
  }
};

export const generateStarStory = async (jobDescription: string, situation: string, task: string, resume: string): Promise<StarStorySuggestion | null> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    let prompt = `
        Based on the provided job description, and the user-defined Situation and Task for a STAR method story, generate a plausible Action and Result. The tone should be professional and achievement-oriented. Provide the output in a structured JSON format.

        Job Description:
        ---
        ${jobDescription}
        ---

        Situation: "${situation}"
        Task: "${task}"
    `;
    
    if (resume) {
        prompt += `

        Reference the following resume to make the 'Action' and 'Result' sections more specific and grounded in real, plausible experiences from the candidate's background. The examples should be consistent with the skills and accomplishments listed in the resume.

        Resume:
        ---
        ${resume}
        ---
        `;
    }

    prompt += `
        
        Generate the 'action' and 'result' parts of the story. Ensure the result is quantifiable or clearly demonstrates a positive impact.
    `;


    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        action: {
                            type: Type.STRING,
                            description: "The 'action' part of the STAR story. A detailed description of the steps taken, reflecting experiences from the provided resume."
                        },
                        result: {
                            type: Type.STRING,
                            description: "The 'result' part of the STAR story. The positive outcome, preferably with metrics, reflecting experiences from the provided resume."
                        },
                    },
                },
            },
        });

        const parsed = JSON.parse(response.text.trim());
        return parsed as StarStorySuggestion;
    } catch (error) {
        console.error("Error generating STAR story with Gemini:", error);
        return null;
    }
};

export const generateInterviewQuestions = async (jobDescription: string, companyName: string): Promise<string[] | null> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = `
        Based on the following job description and company name, generate a list of 3-5 insightful questions a candidate could ask the interviewer. The questions should be specific and demonstrate genuine interest in the role, team, and company strategy. Avoid generic questions like "What's the company culture like?". Provide the output as a JSON object with a single key "questions" which is an array of strings.

        Company Name: "${companyName}"

        Job Description:
        ---
        ${jobDescription}
        ---
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        questions: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                            description: "A list of 3-5 insightful questions for the interviewer."
                        }
                    },
                },
            },
        });

        const parsed = JSON.parse(response.text.trim());
        return parsed.questions as string[];
    } catch (error) {
        console.error("Error generating interview questions with Gemini:", error);
        return null;
    }
};