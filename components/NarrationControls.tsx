import React from 'react';

// SVG icons for better visual feedback
const PlayIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const PauseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const StopIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
    </svg>
);


interface NarrationControlsProps {
    isNarrating: boolean;
    isPaused: boolean;
    onPlayPause: () => void;
    onStop: () => void;
}

const NarrationControls: React.FC<NarrationControlsProps> = ({ isNarrating, isPaused, onPlayPause, onStop }) => {
    return (
        <div className="flex items-center justify-center gap-4 p-4 mb-6 bg-gray-800/60 rounded-lg">
            <button
                onClick={onPlayPause}
                className="flex items-center gap-2 px-6 py-2 font-bold text-white bg-cyan-600 rounded-md hover:bg-cyan-700 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500"
                aria-label={isNarrating && !isPaused ? "Pause narration" : "Play narration"}
            >
                {isNarrating && !isPaused ? <PauseIcon /> : <PlayIcon />}
                <span>{isNarrating && !isPaused ? 'Pause' : 'Read Aloud'}</span>
            </button>
            {isNarrating && (
                <button
                    onClick={onStop}
                    className="flex items-center gap-2 px-6 py-2 font-bold text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
                    aria-label="Stop narration"
                >
                    <StopIcon />
                    <span>Stop</span>
                </button>
            )}
        </div>
    );
};

export default NarrationControls;
