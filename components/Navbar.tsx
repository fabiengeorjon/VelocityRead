
import React from 'react';

export const Navbar: React.FC = () => {
  return (
    <nav className="w-full border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-white">VelocityRead</span>
        </div>
        <div className="hidden md:flex gap-6 text-sm text-slate-400">
          <span className="hover:text-indigo-400 cursor-pointer transition">About RSVP</span>
          <span className="hover:text-indigo-400 cursor-pointer transition">Technique</span>
          <span className="hover:text-indigo-400 cursor-pointer transition">Tips</span>
        </div>
      </div>
    </nav>
  );
};
