
import React from 'react';

interface LoadingSpinnerProps {
  message: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ message }) => {
  return (
    <div className="flex flex-col items-center justify-center space-y-4 my-8 p-4 bg-gray-800/50 rounded-lg">
      <div className="w-12 h-12 border-4 border-t-4 border-gray-600 border-t-cyan-400 rounded-full animate-spin"></div>
      <p className="text-cyan-300 font-medium">{message}</p>
    </div>
  );
};

export default LoadingSpinner;
