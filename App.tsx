import React, { useState, useCallback, useEffect, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import type { Story } from './types';
import * as geminiService from './services/geminiService';
import Header from './components/Header';
import LoadingSpinner from './components/LoadingSpinner';
import NarrationControls from './components/NarrationControls';

// Helper to split text into sentences
const getSentences = (text: string): string[] => {
    if (!text) return [];
    // This regex splits text by sentence-ending punctuation (. ! ?) while keeping the punctuation with the sentence.
    return text.match(/[^.!?]+[.!?]*/g) || [text];
};


const App: React.FC = () => {
    const [topic, setTopic] = useState<string>('');
    const [story, setStory] = useState<Story | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [loadingMessage, setLoadingMessage] = useState<string>('');
    const [errorMessage, setErrorMessage] = useState<string>('');
    const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);

    // Narration state
    const [isNarrating, setIsNarrating] = useState<boolean>(false);
    const [isNarrationPaused, setIsNarrationPaused] = useState<boolean>(false);
    const [currentSentenceIndex, setCurrentSentenceIndex] = useState<number>(-1);
    const [currentSceneIndex, setCurrentSceneIndex] = useState<number>(-1);
    const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
    const storySentencesRef = useRef<string[][]>([]);


    useEffect(() => {
        // Cleanup speech synthesis on component unmount
        return () => {
            if (speechSynthesis.speaking) {
                speechSynthesis.cancel();
            }
        };
    }, []);
    
    const handleGenerateStory = useCallback(async () => {
        if (!topic) {
            setErrorMessage('Please enter a topic to begin.');
            return;
        }
        setIsLoading(true);
        setLoadingMessage('Dreaming up your story...');
        setErrorMessage('');
        setStory(null);
        if (speechSynthesis.speaking) speechSynthesis.cancel();


        try {
            const newStory = await geminiService.generateStoryFromTopic(topic);
            
            storySentencesRef.current = newStory.story_text.map(paragraph => getSentences(paragraph));

            setStory({
                ...newStory,
                scenes: newStory.scenes.map(s => ({...s, imageIsGenerating: true }))
            });
            setLoadingMessage('Painting the pictures...');

            await Promise.all(newStory.scenes.map(async (scene, index) => {
                try {
                    const imageUrl = await geminiService.generateImageForScene(scene.image_prompt);
                    setStory(prevStory => {
                        if (!prevStory) return null;
                        const updatedScenes = [...prevStory.scenes];
                        updatedScenes[index] = { ...updatedScenes[index], imageUrl, imageIsGenerating: false };
                        return { ...prevStory, scenes: updatedScenes };
                    });
                } catch (imgError) {
                    console.error(`Failed to generate image for scene ${scene.scene_number}`, imgError);
                    setStory(prevStory => {
                       if (!prevStory) return null;
                        const updatedScenes = [...prevStory.scenes];
                        updatedScenes[index] = { ...updatedScenes[index], imageUrl: 'error', imageIsGenerating: false };
                        return { ...prevStory, scenes: updatedScenes };
                    });
                }
            }));
            
            setIsLoading(false);

        } catch (error) {
            console.error(error);
            setErrorMessage('Failed to generate the story. Please check your API key and try again.');
            setIsLoading(false);
        }
    }, [topic]);

    const handleNarrationPlayPause = () => {
        if (isNarrating && !isNarrationPaused) {
            // Pause
            speechSynthesis.pause();
            setIsNarrationPaused(true);
        } else if (isNarrating && isNarrationPaused) {
            // Resume
            speechSynthesis.resume();
            setIsNarrationPaused(false);
        } else {
            // Start new narration
            if (!story) return;

            const fullStoryText = story.story_text.join(' ');
            const utterance = new SpeechSynthesisUtterance(fullStoryText);
            utteranceRef.current = utterance;

            // Voice selection logic
            const voices = speechSynthesis.getVoices();
            // Prefer a female, local voice if available, otherwise pick a default English voice.
            let selectedVoice = voices.find(v => v.name.includes('Female') && v.localService) || 
                                voices.find(v => v.lang.startsWith('en') && v.name.includes('Female')) ||
                                voices.find(v => v.lang.startsWith('en-US')) ||
                                voices[0];
            utterance.voice = selectedVoice;
            utterance.rate = 0.95;
            utterance.pitch = 1.1;

            let sentenceCounter = 0;
            let sceneCounter = 0;
            const sceneSentenceCounts = storySentencesRef.current.map(s => s.length);

            utterance.onboundary = (event) => {
                 if (event.name === 'sentence') {
                    setCurrentSceneIndex(sceneCounter);
                    setCurrentSentenceIndex(sentenceCounter);

                    sentenceCounter++;
                    if (sentenceCounter >= sceneSentenceCounts[sceneCounter]) {
                        sentenceCounter = 0;
                        sceneCounter++;
                    }
                }
            };
            
            utterance.onend = () => {
                setIsNarrating(false);
                setIsNarrationPaused(false);
                setCurrentSentenceIndex(-1);
                setCurrentSceneIndex(-1);
                utteranceRef.current = null;
            };

            utterance.onerror = (event) => {
                console.error('SpeechSynthesisUtterance.onerror', event);
                setIsNarrating(false);
                setIsNarrationPaused(false);
                setCurrentSentenceIndex(-1);
                setCurrentSceneIndex(-1);
            };

            speechSynthesis.speak(utterance);
            setIsNarrating(true);
            setIsNarrationPaused(false);
        }
    };
    
    const handleNarrationStop = () => {
        if (speechSynthesis.speaking) {
            speechSynthesis.cancel();
        }
        setIsNarrating(false);
        setIsNarrationPaused(false);
        setCurrentSentenceIndex(-1);
        setCurrentSceneIndex(-1);
        utteranceRef.current = null;
    };
    
    const startOver = () => {
        handleNarrationStop();
        setTopic('');
        setStory(null);
        setErrorMessage('');
        setIsLoading(false);
    };

    const handleDownloadPdf = async () => {
        if (!story) return;
        setIsDownloadingPdf(true);
        try {
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pageWidth = pdf.internal.pageSize.getWidth();
            const margin = 15;
            let yPos = margin;

            // Title
            pdf.setFontSize(22);
            pdf.text(story.title, pageWidth / 2, yPos, { align: 'center' });
            yPos += 15;

            // Characters
            const charactersElement = document.getElementById('characters-section');
            if (charactersElement) {
                const canvas = await html2canvas(charactersElement, { backgroundColor: '#111827' }); // bg-gray-900
                const imgData = canvas.toDataURL('image/png');
                const imgWidth = pageWidth - margin * 2;
                const imgHeight = (canvas.height * imgWidth) / canvas.width;
                pdf.addImage(imgData, 'PNG', margin, yPos, imgWidth, imgHeight);
                yPos += imgHeight + 10;
            }
            
            // Scenes
            for (let i = 0; i < story.scenes.length; i++) {
                const sceneElement = document.getElementById(`scene-${i}`);
                if (sceneElement) {
                    const canvas = await html2canvas(sceneElement, { backgroundColor: '#1f2937', useCORS: true }); // bg-gray-800
                    const imgData = canvas.toDataURL('image/jpeg', 0.9);
                    const imgWidth = pageWidth - margin * 2;
                    const imgHeight = (canvas.height * imgWidth) / canvas.width;

                    if (yPos + imgHeight > pdf.internal.pageSize.getHeight() - margin) {
                        pdf.addPage();
                        yPos = margin;
                    }

                    pdf.addImage(imgData, 'JPEG', margin, yPos, imgWidth, imgHeight);
                    yPos += imgHeight + 5;
                }
            }
            
            pdf.save(`${story.title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
        } catch (error) {
            console.error("Failed to generate PDF", error);
            setErrorMessage("Sorry, something went wrong while creating the PDF.");
        } finally {
            setIsDownloadingPdf(false);
        }
    };

    const renderInitialView = () => (
        <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold mb-4">What is your story about?</h2>
            <p className="text-gray-400 mb-6">Enter a topic, a theme, or a simple idea. The AI will write and illustrate a short story for you, perfect for bedtime.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., A friendly dragon who loves to bake"
                    className="w-full flex-grow p-3 bg-gray-800 border border-gray-600 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                    aria-label="Story topic input"
                    onKeyDown={(e) => e.key === 'Enter' && handleGenerateStory()}
                />
                <button 
                    onClick={handleGenerateStory} 
                    disabled={isLoading}
                    className="px-8 py-3 bg-cyan-600 text-white font-bold rounded-md hover:bg-cyan-700 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed"
                >
                    Create Story
                </button>
            </div>
            {errorMessage && <p className="mt-4 text-red-400">{errorMessage}</p>}
        </div>
    );

    const renderStoryView = () => {
        if (!story) return null;
        return (
            <div className="flex flex-col items-center space-y-12">
                <div className="text-center">
                    <h2 className="text-4xl md:text-5xl font-bold">{story.title}</h2>
                </div>
                
                 <NarrationControls
                    isNarrating={isNarrating}
                    isPaused={isNarrationPaused}
                    onPlayPause={handleNarrationPlayPause}
                    onStop={handleNarrationStop}
                />

                <div id="characters-section" className="w-full p-6 bg-gray-800/50 border border-gray-700 rounded-lg">
                    <h3 className="text-3xl font-bold text-center mb-6">Meet the Characters</h3>
                     <div className="flex flex-wrap justify-center items-start gap-6">
                        {story.characters.map((char, index) => (
                            <div key={index} className="flex-shrink-0 p-4 bg-gray-800 rounded-lg shadow-md max-w-xs text-center">
                                <h4 className="text-xl font-bold text-cyan-400">{char.name}</h4>
                                <p className="mt-1 text-gray-300 italic">{char.description}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                    {story.scenes.map((scene, sceneIdx) => (
                        <div id={`scene-${sceneIdx}`} key={sceneIdx} className="bg-gray-800/50 border border-gray-700 rounded-lg overflow-hidden flex flex-col h-full">
                            <div className="relative">
                                {scene.imageIsGenerating ? (
                                    <div className="w-full aspect-square bg-gray-700 rounded-t-lg flex items-center justify-center animate-pulse">
                                        <LoadingSpinner message="" />
                                    </div>
                                ) : scene.imageUrl === 'error' ? (
                                    <div className="w-full aspect-square bg-red-900/50 rounded-t-lg flex items-center justify-center border-b border-red-500">
                                      <p className="text-center">Could not paint<br/>this scene.</p>
                                    </div>
                                ) : (
                                    <img src={scene.imageUrl} alt={`Illustration for ${story.title} - scene ${scene.scene_number}`} className="w-full object-cover aspect-square" />
                                )}
                                <div className="absolute top-2 left-2 w-10 h-10 bg-black/60 rounded-full flex items-center justify-center text-white font-bold text-xl border-2 border-white/50">
                                    {scene.scene_number}
                                </div>
                            </div>
                           
                            <div className="p-4 md:p-6 flex-grow">
                                <p className="text-gray-300 leading-relaxed">
                                    {storySentencesRef.current[sceneIdx]?.map((sentence, sentenceIdx) => {
                                        const isCurrentlySpoken = currentSceneIndex === sceneIdx && currentSentenceIndex === sentenceIdx;
                                        
                                        const highlightClasses = isCurrentlySpoken
                                            ? 'bg-cyan-400/20 text-cyan-100 rounded-md ring-1 ring-cyan-400'
                                            : '';

                                        return (
                                            <span
                                                key={sentenceIdx}
                                                className={`${highlightClasses} transition-all duration-300 ease-in-out`}
                                            >
                                                {sentence}
                                            </span>
                                        );
                                    })}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
                
                <div className="flex flex-col sm:flex-row items-center gap-4 mt-8">
                    <button 
                        onClick={handleDownloadPdf} 
                        disabled={isDownloadingPdf} 
                        className="px-8 py-3 bg-emerald-600 text-white font-bold rounded-md hover:bg-emerald-700 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed"
                    >
                        {isDownloadingPdf ? 'Creating PDF...' : 'Download as PDF'}
                    </button>
                    <button onClick={startOver} className="px-8 py-3 bg-purple-600 text-white font-bold rounded-md hover:bg-purple-700 transition-colors">
                        Start a New Story
                    </button>
                </div>
                {errorMessage && <p className="mt-4 text-red-400">{errorMessage}</p>}
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-slate-900 text-gray-100">
            <Header />
            <main className="container mx-auto px-4 py-8 md:py-12 max-w-7xl">
                {!story && !isLoading && renderInitialView()}
                {isLoading && !story && <LoadingSpinner message={loadingMessage} />}
                {story && renderStoryView()}
                {isLoading && story && (
                     <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm">
                        <LoadingSpinner message={loadingMessage} />
                    </div>
                )}
            </main>
        </div>
    );
};

export default App;