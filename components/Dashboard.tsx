import React, { useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';
import { CandidateProfile, MatchResult, JobDescription } from '../types';
import { Download, ChevronDown, ChevronUp, MessageSquare, Briefcase, Award } from 'lucide-react';
import { Button } from './Button';

interface DashboardProps {
  candidates: CandidateProfile[];
  matches: MatchResult[];
  jobDescription: JobDescription;
  onOpenChat: () => void;
  onReset: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  candidates, 
  matches, 
  jobDescription,
  onOpenChat,
  onReset
}) => {
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Combine data for easier rendering
  const combinedData = candidates.map(c => {
    const match = matches.find(m => m.candidateId === c.id);
    return { ...c, match };
  }).sort((a, b) => (b.match?.score || 0) - (a.match?.score || 0));

  const filteredData = filter === 'all' 
    ? combinedData 
    : combinedData.filter(d => d.match?.matchLabel.toLowerCase() === filter);

  // Chart Data Preparation
  const scoreDistribution = [
    { name: 'High (80-100)', value: matches.filter(m => m.score >= 80).length, color: '#16a34a' },
    { name: 'Medium (50-79)', value: matches.filter(m => m.score >= 50 && m.score < 80).length, color: '#ca8a04' },
    { name: 'Low (0-49)', value: matches.filter(m => m.score < 50).length, color: '#dc2626' },
  ];

  const exportCSV = () => {
    const headers = ["Name", "Email", "Experience (Years)", "Match Score", "Label", "Summary"];
    const rows = combinedData.map(c => [
      c.name,
      c.email,
      c.totalExperienceYears,
      c.match?.score,
      c.match?.matchLabel,
      `"${c.match?.summary.replace(/"/g, '""')}"`
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "candidates_shortlist.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getScoreColor = (score?: number) => {
    if (!score) return 'bg-gray-100 text-gray-800';
    if (score >= 80) return 'bg-green-100 text-green-800';
    if (score >= 50) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Talent Analysis Dashboard</h2>
          <p className="text-sm text-gray-500">Job: {jobDescription.title}</p>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" onClick={onReset}>New Job</Button>
            <Button variant="secondary" icon={<MessageSquare className="w-4 h-4"/>} onClick={onOpenChat}>AI Assistant</Button>
            <Button variant="primary" icon={<Download className="w-4 h-4"/>} onClick={exportCSV}>Export Report</Button>
        </div>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-lg shadow border border-gray-200">
           <h3 className="text-sm font-medium text-gray-500">Total Candidates</h3>
           <p className="text-3xl font-bold text-indigo-600">{candidates.length}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border border-gray-200">
           <h3 className="text-sm font-medium text-gray-500">Avg Match Score</h3>
           <p className="text-3xl font-bold text-indigo-600">
             {Math.round(matches.reduce((acc, curr) => acc + curr.score, 0) / matches.length)}%
           </p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border border-gray-200 h-40">
            <h3 className="text-sm font-medium text-gray-500 mb-2">Match Distribution</h3>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={scoreDistribution}>
                    <XAxis dataKey="name" hide />
                    <Tooltip cursor={{fill: 'transparent'}} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                        {scoreDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 border-b border-gray-200 pb-2">
         {(['all', 'high', 'medium', 'low'] as const).map((f) => (
             <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-1.5 text-sm font-medium rounded-full capitalize transition-colors ${
                    filter === f 
                    ? 'bg-indigo-100 text-indigo-700' 
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
             >
                 {f} Matches
             </button>
         ))}
      </div>

      {/* Candidate List */}
      <div className="space-y-4">
        {filteredData.map((candidate) => {
            const isExpanded = expandedId === candidate.id;
            return (
                <div key={candidate.id} className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden hover:border-indigo-300 transition-all">
                    <div 
                        className="p-4 flex items-center justify-between cursor-pointer"
                        onClick={() => setExpandedId(isExpanded ? null : candidate.id)}
                    >
                        <div className="flex items-center space-x-4">
                            <div className="h-12 w-12 rounded-full bg-gray-200 flex items-center justify-center text-lg font-bold text-gray-500">
                                {candidate.name.charAt(0)}
                            </div>
                            <div>
                                <h3 className="text-lg font-medium text-gray-900">{candidate.name}</h3>
                                <p className="text-sm text-gray-500">{candidate.totalExperienceYears} years exp • {candidate.education[0]?.degree || 'No Degree Listed'}</p>
                            </div>
                        </div>

                        <div className="flex items-center space-x-6">
                            <div className="text-right hidden sm:block">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getScoreColor(candidate.match?.score)}`}>
                                    {candidate.match?.score}% Match
                                </span>
                            </div>
                            {isExpanded ? <ChevronUp className="h-5 w-5 text-gray-400"/> : <ChevronDown className="h-5 w-5 text-gray-400"/>}
                        </div>
                    </div>

                    {isExpanded && candidate.match && (
                        <div className="px-4 pb-4 bg-gray-50 border-t border-gray-100">
                            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <h4 className="text-sm font-semibold text-gray-900 mb-2 flex items-center"><Award className="w-4 h-4 mr-1"/> Strengths</h4>
                                    <ul className="list-disc pl-5 space-y-1 text-sm text-green-700">
                                        {candidate.match.strengths.map((s, i) => <li key={i}>{s}</li>)}
                                    </ul>
                                </div>
                                <div>
                                    <h4 className="text-sm font-semibold text-gray-900 mb-2 flex items-center"><Briefcase className="w-4 h-4 mr-1"/> Gaps & Considerations</h4>
                                    <ul className="list-disc pl-5 space-y-1 text-sm text-red-700">
                                        {candidate.match.gaps.map((g, i) => <li key={i}>{g}</li>)}
                                    </ul>
                                </div>
                            </div>
                            <div className="mt-4">
                                <h4 className="text-sm font-semibold text-gray-900 mb-1">AI Summary</h4>
                                <p className="text-sm text-gray-600 italic">"{candidate.match.summary}"</p>
                            </div>
                            
                            <div className="mt-4">
                                <h4 className="text-sm font-semibold text-gray-900 mb-2">Top Skills</h4>
                                <div className="flex flex-wrap gap-2">
                                    {candidate.skills.slice(0, 10).map((skill, idx) => (
                                        <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            );
        })}
        {filteredData.length === 0 && (
            <div className="text-center py-10 text-gray-500">
                No candidates found with this filter.
            </div>
        )}
      </div>
    </div>
  );
};
