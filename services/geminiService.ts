import { GoogleGenAI, Type, Schema } from "@google/genai";
import { CandidateProfile, MatchResult, JobDescription } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// --- Schemas ---

const resumeSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    email: { type: Type.STRING },
    phone: { type: Type.STRING },
    skills: { type: Type.ARRAY, items: { type: Type.STRING } },
    education: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          degree: { type: Type.STRING },
          institution: { type: Type.STRING },
          year: { type: Type.STRING },
        },
      },
    },
    experience: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          role: { type: Type.STRING },
          company: { type: Type.STRING },
          duration: { type: Type.STRING },
          description: { type: Type.STRING },
        },
      },
    },
    totalExperienceYears: { type: Type.NUMBER, description: "Estimated total years of professional experience based on history" },
  },
  required: ["name", "skills", "totalExperienceYears"],
};

const matchSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    score: { type: Type.INTEGER, description: "Match score between 0 and 100" },
    matchLabel: { type: Type.STRING, enum: ["High", "Medium", "Low"] },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    gaps: { type: Type.ARRAY, items: { type: Type.STRING } },
    summary: { type: Type.STRING, description: "A brief 2-sentence summary of the fit." },
  },
  required: ["score", "matchLabel", "strengths", "gaps", "summary"],
};

// --- Service Functions ---

export const parseResume = async (file: File): Promise<CandidateProfile> => {
  const base64Data = await fileToGenerativePart(file);
  
  const modelId = "gemini-2.5-flash"; // Good balance of speed/cost for parsing
  
  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: file.type,
              data: base64Data
            }
          },
          {
            text: "Extract the candidate profile information from this resume. If specific fields are missing, make a best reasonable guess or leave empty. Return strict JSON."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: resumeSchema,
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    const data = JSON.parse(text);
    
    return {
      id: crypto.randomUUID(),
      fileName: file.name,
      ...data
    };

  } catch (error) {
    console.error("Error parsing resume:", error);
    throw error;
  }
};

export const analyzeJobDescription = async (text: string): Promise<JobDescription> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Extract the job title and a list of key technical and soft skill requirements from this job description: 
      
      ${text}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            requirements: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });

    const data = JSON.parse(response.text || "{}");
    return {
      title: data.title || "Unknown Role",
      requirements: data.requirements || [],
      rawText: text
    };
  } catch (error) {
    console.error("Error analyzing JD:", error);
    throw error;
  }
};

export const matchCandidateToJob = async (candidate: CandidateProfile, job: JobDescription): Promise<MatchResult> => {
  const prompt = `
    Job Role: ${job.title}
    Job Requirements: ${job.requirements.join(", ")}
    Job Description: ${job.rawText.substring(0, 1000)}...

    Candidate: ${candidate.name}
    Skills: ${candidate.skills.join(", ")}
    Experience: ${candidate.totalExperienceYears} years.
    History: ${JSON.stringify(candidate.experience)}

    Evaluate the candidate against the job description. Be critical but fair.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: matchSchema
      }
    });

    const data = JSON.parse(response.text || "{}");
    return {
      candidateId: candidate.id,
      score: data.score,
      matchLabel: data.matchLabel,
      strengths: data.strengths,
      gaps: data.gaps,
      summary: data.summary
    };
  } catch (error) {
    console.error("Error matching candidate:", error);
    // Fallback in case of error
    return {
      candidateId: candidate.id,
      score: 0,
      matchLabel: 'Low',
      strengths: [],
      gaps: ["Error analyzing candidate"],
      summary: "Analysis failed."
    };
  }
};

// Helper to convert File to Base64 (minus the data URL prefix)
async function fileToGenerativePart(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data url prefix (e.g. "data:application/pdf;base64,")
      const base64Content = base64String.split(',')[1];
      resolve(base64Content);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Chat functionality
export const createChatSession = (jobContext: string, candidates: CandidateProfile[], matches: MatchResult[]) => {
    const systemInstruction = `You are a helpful HR Assistant. 
    You have context about a job opening: "${jobContext}".
    You have access to a list of candidates and their calculated match scores.
    
    Data:
    ${JSON.stringify(candidates.map(c => ({
        name: c.name,
        skills: c.skills,
        experience: c.totalExperienceYears,
        match: matches.find(m => m.candidateId === c.id)
    })))}

    Answer questions about who is the best fit, who lacks specific skills, etc. Keep answers concise.
    `;

    return ai.chats.create({
        model: "gemini-2.5-flash",
        config: { systemInstruction }
    });
};
