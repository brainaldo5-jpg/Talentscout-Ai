export interface Education {
  degree: string;
  institution: string;
  year: string;
}

export interface Experience {
  role: string;
  company: string;
  duration: string;
  description: string;
}

export interface CandidateProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  skills: string[];
  education: Education[];
  experience: Experience[];
  totalExperienceYears: number;
  fileName: string;
}

export interface MatchResult {
  candidateId: string;
  score: number; // 0-100
  matchLabel: 'High' | 'Medium' | 'Low';
  strengths: string[];
  gaps: string[];
  summary: string;
}

export interface JobDescription {
  title: string;
  requirements: string[];
  rawText: string;
}

export enum AppState {
  SETUP_JOB = 'SETUP_JOB',
  UPLOAD_RESUMES = 'UPLOAD_RESUMES',
  ANALYSIS = 'ANALYSIS',
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}
