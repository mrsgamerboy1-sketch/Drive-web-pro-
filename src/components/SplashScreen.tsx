import React from 'react';
import { ASSETS } from '../data/seedData';
import { ArrowRight } from 'lucide-react';

interface SplashScreenProps {
  onContinue: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onContinue }) => {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-950 text-white px-6">
      <div className="flex flex-col items-center text-center max-w-md">
        <div className="w-24 h-24 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 mb-6 bg-slate-900">
          <img
            src={ASSETS.appEmblem}
            alt="DriveWeb Pro emblem"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">DriveWeb Pro</h1>
        <p className="text-sm text-slate-400 mb-8">
          Private mobile browsing and official Android Auto companion
        </p>
        <button
          type="button"
          onClick={onContinue}
          className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 accent-ring"
        >
          <span>Continue</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
