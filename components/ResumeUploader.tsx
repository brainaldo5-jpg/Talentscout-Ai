import React, { useCallback, useState } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, X } from 'lucide-react';
import { parseResume } from '../services/geminiService';
import { CandidateProfile } from '../types';
import { Button } from './Button';

interface ResumeUploaderProps {
  onUploadComplete: (candidates: CandidateProfile[]) => void;
}

export const ResumeUploader: React.FC<ResumeUploaderProps> = ({ onUploadComplete }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const handleFiles = (newFiles: File[]) => {
    // Filter for PDF/TXT
    const validFiles = newFiles.filter(f => 
      f.type === 'application/pdf' || f.type === 'text/plain'
    );
    
    if (validFiles.length !== newFiles.length) {
      setErrors(prev => [...prev, "Some files were skipped. Only PDF and TXT are supported currently."]);
    }
    
    setFiles(prev => [...prev, ...validFiles]);
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const processFiles = async () => {
    setIsProcessing(true);
    setProcessedCount(0);
    setErrors([]);
    const candidates: CandidateProfile[] = [];

    for (const file of files) {
      try {
        const candidate = await parseResume(file);
        candidates.push(candidate);
      } catch (err) {
        console.error(err);
        setErrors(prev => [...prev, `Failed to parse ${file.name}`]);
      } finally {
        setProcessedCount(prev => prev + 1);
      }
    }

    setIsProcessing(false);
    if (candidates.length > 0) {
      onUploadComplete(candidates);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-sm border border-gray-200">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">Upload Resumes</h2>
      
      <div 
        className={`relative border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
          isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300 hover:border-gray-400'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <Upload className="mx-auto h-12 w-12 text-gray-400" />
        <div className="mt-4 flex text-sm text-gray-600 justify-center">
          <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
            <span>Upload a file</span>
            <input id="file-upload" name="file-upload" type="file" className="sr-only" multiple onChange={handleFileInput} accept=".pdf,.txt" />
          </label>
          <p className="pl-1">or drag and drop</p>
        </div>
        <p className="text-xs text-gray-500 mt-2">PDF or TXT up to 10MB</p>
      </div>

      {files.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-medium text-gray-900 mb-3">Selected Files ({files.length})</h3>
          <ul className="divide-y divide-gray-200 border border-gray-200 rounded-md max-h-60 overflow-y-auto">
            {files.map((file, index) => (
              <li key={index} className="pl-3 pr-4 py-3 flex items-center justify-between text-sm">
                <div className="w-0 flex-1 flex items-center">
                  <FileText className="flex-shrink-0 h-5 w-5 text-gray-400" />
                  <span className="ml-2 flex-1 w-0 truncate text-gray-700">{file.name}</span>
                  <span className="ml-2 text-gray-500 text-xs">{(file.size / 1024).toFixed(0)} KB</span>
                </div>
                {!isProcessing && (
                  <button onClick={() => removeFile(index)} className="ml-4 flex-shrink-0 text-gray-400 hover:text-red-500">
                    <X className="h-5 w-5" />
                  </button>
                )}
                {isProcessing && index < processedCount && (
                  <CheckCircle className="ml-4 h-5 w-5 text-green-500" />
                )}
                {isProcessing && index === processedCount && (
                  <div className="ml-4 h-5 w-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {errors.length > 0 && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <AlertCircle className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Processing Errors</h3>
              <div className="mt-2 text-sm text-red-700">
                <ul className="list-disc pl-5 space-y-1">
                  {errors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 flex justify-end">
        <Button 
          onClick={processFiles} 
          disabled={files.length === 0 || isProcessing}
          isLoading={isProcessing}
        >
          {isProcessing ? `Processing (${processedCount}/${files.length})...` : 'Process Resumes'}
        </Button>
      </div>
    </div>
  );
};
