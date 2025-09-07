import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="text-center py-8 md:py-12 border-b-2 border-cyan-500/30">
        <h1 className="text-4xl md:text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">
            Sleepy Stories AI
        </h1>
        <p className="mt-4 text-lg text-gray-400">
            Create magical bedtime stories in seconds
        </p>
    </header>
  );
};

export default Header;