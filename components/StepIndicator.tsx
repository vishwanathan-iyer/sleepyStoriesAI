
import React from 'react';

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

const StepIndicator: React.FC<StepIndicatorProps> = ({ currentStep, totalSteps }) => {
  const steps = [
    "Topic",
    "Idea",
    "Characters",
    "Scenes",
    "Story"
  ];

  return (
    <nav aria-label="Progress" className="my-8">
      <ol role="list" className="flex items-center justify-center">
        {steps.map((name, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < currentStep;
          const isCurrent = stepNumber === currentStep;

          return (
            <li key={name} className={`relative ${index !== steps.length - 1 ? 'flex-1' : ''}`}>
              {/* Connector line */}
              {index !== steps.length - 1 && (
                 <div
                  className={`absolute left-0 top-1/2 -translate-y-1/2 h-1 w-full transition-colors duration-500 ${isCompleted ? 'bg-cyan-500' : 'bg-gray-700'}`}
                  aria-hidden="true"
                >
                    <div className={`absolute left-0 h-1 w-full ${isCurrent ? 'bg-cyan-500 animate-pulse' : ''}`} />
                </div>
              )}

              <div className="relative flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold transition-colors duration-500 z-10 ${
                    isCompleted ? 'bg-cyan-500 text-white' : isCurrent ? 'bg-cyan-500 ring-4 ring-cyan-500/50 text-white' : 'bg-gray-700 text-gray-400'
                  }`}
                >
                  {isCompleted ? (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                  ) : (
                    stepNumber
                  )}
                </div>
                <span className={`mt-2 text-sm font-medium ${isCurrent ? 'text-cyan-400' : isCompleted ? 'text-gray-300' : 'text-gray-500'}`}>{name}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default StepIndicator;
