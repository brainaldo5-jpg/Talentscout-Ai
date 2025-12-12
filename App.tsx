import React, { useState } from 'react';
import { AppState, CandidateProfile, JobDescription, MatchResult } from './types';
import { ResumeUploader } from './components/ResumeUploader';
import { Dashboard } from './components/Dashboard';
import { analyzeJobDescription, matchCandidateToJob } from './services/geminiService';
import { Button } from './components/Button';
import { Briefcase, Users, Brain, Check } from 'lucide-react';
import { ChatAssistant } from './components/ChatAssistant';

const App: React.FC = () => {
  const [currentState, setCurrentState] = useState<AppState>(AppState.SETUP_JOB);
  const [jobDescription, setJobDescription] = useState<JobDescription | null>(null);
  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  
  const [jdInput, setJdInput] = useState('');
  const [isJdLoading, setIsJdLoading] = useState(false);
  const [isMatching, setIsMatching] = useState(false);
  const [showChat, setShowChat] = useState(false);

  const handleJdSubmit = async () => {
    if (!jdInput.trim()) return;
    setIsJdLoading(true);
    try {
      const parsedJd = await analyzeJobDescription(jdInput);
      setJobDescription(parsedJd);
      setCurrentState(AppState.UPLOAD_RESUMES);
    } catch (error) {
      alert("Failed to analyze job description. Please try again.");
    } finally {
      setIsJdLoading(false);
    }
  };

  const handleResumeUpload = async (uploadedCandidates: CandidateProfile[]) => {
    setCandidates(uploadedCandidates);
    setCurrentState(AppState.ANALYSIS);
    await performMatching(uploadedCandidates);
  };

  const performMatching = async (candidateList: CandidateProfile[]) => {
    if (!jobDescription) return;
    setIsMatching(true);
    
    const results: MatchResult[] = [];
    
    // Process one by one to avoid rate limits or UI freezing, 
    // although Promise.all is faster for small batches. 
    // For demo visual effect, we could update state incrementally, but let's do bulk for simplicity.
    const promises = candidateList.map(c => matchCandidateToJob(c, jobDescription));
    const matchResults = await Promise.all(promises);
    
    setMatches(matchResults);
    setIsMatching(false);
  };

  const resetApp = () => {
    setCurrentState(AppState.SETUP_JOB);
    setJobDescription(null);
    setCandidates([]);
    setMatches([]);
    setJdInput('');
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <Brain className="h-8 w-8 text-indigo-600" />
                <span className="ml-2 text-xl font-bold text-gray-900">TalentScout AI</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
               {/* Progress Steps */}
               <div className="hidden md:flex items-center space-x-2 text-sm">
                  <span className={`px-3 py-1 rounded-full ${currentState === AppState.SETUP_JOB ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-gray-500'}`}>1. Job Details</span>
                  <span className="text-gray-300">→</span>
                  <span className={`px-3 py-1 rounded-full ${currentState === AppState.UPLOAD_RESUMES ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-gray-500'}`}>2. Upload Resumes</span>
                  <span className="text-gray-300">→</span>
                  <span className={`px-3 py-1 rounded-full ${currentState === AppState.ANALYSIS ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-gray-500'}`}>3. Analysis</span>
               </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {currentState === AppState.SETUP_JOB && (
          <div className="max-w-3xl mx-auto">
            <div className="bg-white shadow sm:rounded-lg overflow-hidden">
              <div className="px-4 py-5 sm:px-6 bg-gray-50 border-b border-gray-200">
                <h3 className="text-lg leading-6 font-medium text-gray-900 flex items-center">
                  <Briefcase className="mr-2 h-5 w-5 text-gray-500"/>
                  Define the Role
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-gray-500">
                  Paste the job description below. The AI will extract key requirements.
                </p>
              </div>
              <div className="p-6">
                <label htmlFor="jd" className="block text-sm font-medium text-gray-700">Job Description</label>
                <div className="mt-1">
                  <textarea
                    id="jd"
                    rows={10}
                    className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 mt-1 block w-full sm:text-sm border border-gray-300 rounded-md p-3"
                    placeholder="e.g. Senior React Developer needed with 5+ years experience..."
                    value={jdInput}
                    onChange={(e) => setJdInput(e.target.value)}
                  />
                </div>
                <div className="mt-6 flex justify-end">
                   <Button 
                     onClick={handleJdSubmit} 
                     disabled={!jdInput.trim() || isJdLoading}
                     isLoading={isJdLoading}
                   >
                     Analyze & Continue
                   </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentState === AppState.UPLOAD_RESUMES && jobDescription && (
          <div className="space-y-6">
            <div className="bg-indigo-50 border-l-4 border-indigo-400 p-4 mb-6">
              <div className="flex">
                <div className="flex-shrink-0">
                  <Briefcase className="h-5 w-5 text-indigo-400" aria-hidden="true" />
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-indigo-800">Active Job: {jobDescription.title}</h3>
                  <div className="mt-2 text-sm text-indigo-700">
                    <p>Key Requirements: {jobDescription.requirements.slice(0, 5).join(", ")}...</p>
                  </div>
                </div>
              </div>
            </div>
            
            <ResumeUploader onUploadComplete={handleResumeUpload} />
          </div>
        )}

        {currentState === AppState.ANALYSIS && jobDescription && (
          <div>
            {isMatching ? (
               <div className="flex flex-col items-center justify-center py-20">
                  <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-indigo-600 mb-4"></div>
                  <h2 className="text-xl font-semibold text-gray-800">AI Scoring in Progress...</h2>
                  <p className="text-gray-500">Analyzing skills, calculating gaps, and generating summaries.</p>
               </div>
            ) : (
               <Dashboard 
                 candidates={candidates}
                 matches={matches}
                 jobDescription={jobDescription}
                 onOpenChat={() => setShowChat(true)}
                 onReset={resetApp}
               />
            )}
          </div>
        )}
      </main>

      {showChat && jobDescription && (
         <ChatAssistant 
            candidates={candidates}
            matches={matches}
            jobDescription={jobDescription}
            onClose={() => setShowChat(false)}
         />
      )}
    </div>
  );
};

export default App;
