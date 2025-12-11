import React, { useState, useEffect } from 'react';
import { GENERATION_TABS } from './constants';
import { TabType, GeneratedImage, GenerationOption } from './types';
import { ImageUploader } from './components/ImageUploader';
import { ResultGallery } from './components/ResultGallery';
import { generateImageVariation } from './services/geminiService';
import { Sparkles, Wand2, Settings2, ChevronDown, ChevronUp, Info, X, Zap, ShieldCheck, AlertTriangle, Key, Save, Trash2 } from 'lucide-react';

const App: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);

  // Settings State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [useHighQuality, setUseHighQuality] = useState(false);
  const [customApiKey, setCustomApiKey] = useState<string>('');
  const [tempApiKey, setTempApiKey] = useState<string>('');

  // State for combined selections
  const [selections, setSelections] = useState<Record<TabType, GenerationOption | null>>({
    [TabType.VIEWS]: null,
    [TabType.ANGLES]: null,
    [TabType.EXPRESSIONS]: null,
    [TabType.POSES]: null,
    [TabType.ASPECT_RATIOS]: GENERATION_TABS.find(t => t.id === TabType.ASPECT_RATIOS)?.options[0] || null
  });

  // State for accordion sections
  const [expandedTabs, setExpandedTabs] = useState<Record<string, boolean>>({
    [TabType.VIEWS]: true,
    [TabType.ANGLES]: false,
    [TabType.EXPRESSIONS]: false,
    [TabType.POSES]: false,
    [TabType.ASPECT_RATIOS]: false,
  });

  useEffect(() => {
    // Load API Key from local storage
    const storedKey = localStorage.getItem('gemini_api_key');
    if (storedKey) {
      setCustomApiKey(storedKey);
      setTempApiKey(storedKey);
    }
  }, []);

  const handleImageSelect = (base64: string, mimeType: string) => {
    setSelectedImage(base64);
    setImageMimeType(mimeType);
  };

  const handleClearImage = () => {
    setSelectedImage(null);
  };

  const handleSelectionChange = (type: TabType, option: GenerationOption) => {
    setSelections(prev => ({
      ...prev,
      [type]: prev[type]?.id === option.id ? null : option // Toggle logic, or just set
    }));
    // For Aspect Ratio, enforce always having one selected
    if (type === TabType.ASPECT_RATIOS) {
       setSelections(prev => ({ ...prev, [type]: option }));
    }
  };

  const toggleTab = (tabId: string) => {
    setExpandedTabs(prev => ({
      ...prev,
      [tabId]: !prev[tabId]
    }));
  };

  const handleDeleteImages = (ids: string[]) => {
    setGeneratedImages(prev => prev.filter(img => !ids.includes(img.id)));
  };

  const handleSaveApiKey = () => {
    if (tempApiKey.trim()) {
      setCustomApiKey(tempApiKey.trim());
      localStorage.setItem('gemini_api_key', tempApiKey.trim());
    }
  };

  const handleRemoveApiKey = () => {
    setCustomApiKey('');
    setTempApiKey('');
    localStorage.removeItem('gemini_api_key');
  };

  const handleGenerate = async () => {
    if (!selectedImage) return;

    const view = selections[TabType.VIEWS];
    const angle = selections[TabType.ANGLES];
    const expression = selections[TabType.EXPRESSIONS];
    const pose = selections[TabType.POSES];
    const ratio = selections[TabType.ASPECT_RATIOS];

    if (!view && !angle && !expression && !pose) {
      alert("Please select at least one option (View, Angle, Expression, or Pose) to generate a variation.");
      return;
    }

    // Scroll to top to show loading state immediately
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const newId = crypto.randomUUID();
    
    // Construct a label describing the combo
    const labels = [view?.label, angle?.label, expression?.label, pose?.label].filter(Boolean).map(l => l?.split(' (')[0]); // clean up label
    const promptLabel = labels.join(' + ') + ` (${ratio?.id})`;

    // Add placeholder
    const newImage: GeneratedImage = {
      id: newId,
      originalImage: selectedImage,
      promptUsed: promptLabel,
      category: TabType.VIEWS, // Defaulting category for type safety, though mixed
      imageUrl: null,
      isLoading: true,
      timestamp: Date.now()
    };

    setGeneratedImages(prev => [newImage, ...prev]);

    try {
      const config = {
        view: view?.promptSuffix,
        angle: angle?.promptSuffix,
        expression: expression?.promptSuffix,
        pose: pose?.promptSuffix,
        useHighQuality: useHighQuality,
        apiKey: customApiKey // Pass manual key if it exists
      };

      const resultBase64 = await generateImageVariation(
        selectedImage, 
        imageMimeType, 
        config,
        ratio?.id
      );
      
      setGeneratedImages(prev => prev.map(img => 
        img.id === newId 
          ? { ...img, imageUrl: resultBase64, isLoading: false }
          : img
      ));
    } catch (error: any) {
      setGeneratedImages(prev => prev.map(img => 
        img.id === newId 
          ? { ...img, isLoading: false, error: error.message || 'Failed to generate image.' }
          : img
      ));
    }
  };

  const hasEnvKey = process.env.API_KEY && process.env.API_KEY.length > 0;
  const hasCustomKey = customApiKey && customApiKey.length > 0;
  const isConnected = hasEnvKey || hasCustomKey;

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 pb-20 font-sans">
      {/* Header */}
      <header className="border-b border-slate-800 bg-[#0f172a]/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-2.5 rounded-xl shadow-lg shadow-blue-500/20">
              <Sparkles className="text-white w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">ViewShift Studio</h1>
              <p className="text-xs text-slate-400 font-medium">Multi-Parameter Character Generator</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
             <div className="hidden md:flex items-center gap-2 text-xs font-medium text-slate-400 bg-slate-900/50 border border-slate-800 px-4 py-1.5 rounded-full">
                <Wand2 size={12} className="text-blue-400" />
                Powered by Gemini 2.5
             </div>
             <button 
               onClick={() => setIsSettingsOpen(true)}
               className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors relative"
               title="Settings"
             >
               <Settings2 size={20} />
               {!isConnected && <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>}
             </button>
          </div>
        </div>
      </header>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsSettingsOpen(false)}></div>
          <div className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
             <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-800/50">
                <h3 className="font-bold text-white flex items-center gap-2">
                  <Settings2 size={18} /> Settings
                </h3>
                <button onClick={() => setIsSettingsOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                  <X size={20} />
                </button>
             </div>
             <div className="p-6 space-y-6">
                
                {/* System Status Section */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">System Status</h4>
                  <div className={`p-4 rounded-xl border ${isConnected ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                     <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold flex items-center gap-2">
                           {isConnected ? <ShieldCheck size={16} className="text-green-500"/> : <AlertTriangle size={16} className="text-red-500"/>}
                           API Key Connection
                        </span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${isConnected ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
                           {isConnected ? 'CONNECTED' : 'MISSING'}
                        </span>
                     </div>
                     <p className="text-xs text-slate-400 leading-relaxed">
                       {isConnected
                         ? hasCustomKey ? "Using manually entered API Key." : "Using environment variable API Key." 
                         : "API Key not detected. Please enter your Gemini API Key below."}
                     </p>
                  </div>
                </div>

                {/* API Key Input Section */}
                <div className="space-y-3">
                   <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                      <Key size={14} /> Custom API Key
                   </h4>
                   <div className="space-y-2">
                      <div className="flex gap-2">
                        <input 
                          type="password" 
                          value={tempApiKey}
                          onChange={(e) => setTempApiKey(e.target.value)}
                          placeholder="Enter your Gemini API Key..."
                          className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        />
                        <button 
                          onClick={handleSaveApiKey}
                          disabled={!tempApiKey || tempApiKey === customApiKey}
                          className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-3 py-2 rounded-lg transition-colors"
                          title="Save Key"
                        >
                          <Save size={18} />
                        </button>
                      </div>
                      
                      {customApiKey && (
                        <div className="flex items-center justify-between bg-slate-800/50 p-2 rounded-lg border border-slate-800">
                          <span className="text-xs text-slate-400">Key saved locally</span>
                          <button 
                            onClick={handleRemoveApiKey}
                            className="text-red-400 hover:text-red-300 text-xs flex items-center gap-1 px-2 py-1 rounded hover:bg-red-500/10"
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        </div>
                      )}
                      
                      <p className="text-[10px] text-slate-500 leading-tight">
                        Your key is stored in your browser's Local Storage and never sent to our servers. It is only sent to Google's API.
                      </p>
                   </div>
                </div>

                {/* Quality Settings */}
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Generation Quality</h4>
                  <div className="flex gap-3">
                     <button
                       onClick={() => setUseHighQuality(false)}
                       className={`flex-1 p-3 rounded-xl border text-left transition-all ${!useHighQuality ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-900/50' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750'}`}
                     >
                        <div className="flex items-center gap-2 mb-1">
                          <Zap size={16} className={!useHighQuality ? "text-yellow-300" : ""} />
                          <span className="font-bold text-sm">Standard</span>
                        </div>
                        <p className="text-[10px] opacity-80">Fast generation (Gemini 2.5 Flash)</p>
                     </button>
                     <button
                       onClick={() => setUseHighQuality(true)}
                       className={`flex-1 p-3 rounded-xl border text-left transition-all ${useHighQuality ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-900/50' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750'}`}
                     >
                        <div className="flex items-center gap-2 mb-1">
                          <Sparkles size={16} className={useHighQuality ? "text-yellow-300" : ""} />
                          <span className="font-bold text-sm">High Quality</span>
                        </div>
                        <p className="text-[10px] opacity-80">Enhanced detail (Gemini 3 Pro)</p>
                     </button>
                  </div>
                </div>

             </div>
          </div>
        </div>
      )}

      <main className="max-w-[1600px] mx-auto px-6 py-8">
        
        {!selectedImage ? (
          <div className="max-w-2xl mx-auto pt-12 pb-24 animate-in fade-in slide-in-from-bottom-4 duration-700">
             <div className="text-center mb-12">
               <h2 className="text-5xl font-extrabold text-white tracking-tight mb-6">
                 Create Consistent<br />
                 <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400">
                   Character Variations
                 </span>
               </h2>
               <p className="text-slate-400 text-lg leading-relaxed max-w-lg mx-auto">
                 Upload a reference image and remix it with precise control over view, angle, and expression simultaneously.
               </p>
             </div>
             <ImageUploader 
                selectedImage={selectedImage} 
                onImageSelect={handleImageSelect} 
                onClear={handleClearImage}
              />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in duration-500">
            
            {/* LEFT COLUMN: Configuration Panel */}
            <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-6">
              
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
                 <div className="flex items-center justify-between mb-4 px-2">
                    <h3 className="font-semibold text-slate-200 flex items-center gap-2">
                      <Settings2 size={18} /> Configuration
                    </h3>
                    <button 
                      onClick={handleClearImage} 
                      className="text-xs text-red-400 hover:text-red-300 hover:underline"
                    >
                      Change Reference
                    </button>
                 </div>
                 <div className="relative rounded-xl overflow-hidden aspect-[4/3] border border-slate-700/50 group mb-2">
                    <img src={selectedImage} className="w-full h-full object-cover" alt="Ref" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-3">
                      <span className="text-xs font-medium text-white/90 bg-black/50 px-2 py-1 rounded backdrop-blur">Reference</span>
                    </div>
                 </div>
              </div>

              <div className="space-y-3">
                {GENERATION_TABS.map((tab) => {
                  const isExpanded = expandedTabs[tab.id];
                  const selectedOption = selections[tab.id];

                  return (
                    <div key={tab.id} className="bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden transition-all duration-300">
                      <button 
                        onClick={() => toggleTab(tab.id)}
                        className={`
                          w-full flex items-center justify-between px-4 py-3 hover:bg-slate-800/80 transition-colors
                          ${isExpanded ? 'bg-slate-800/50' : ''}
                        `}
                      >
                        <div className="flex items-center gap-3 overflow-hidden">
                          <h4 className="text-sm font-bold text-slate-300 uppercase tracking-wider whitespace-nowrap">
                             {tab.label.split('(')[0]}
                          </h4>
                          {selectedOption && !isExpanded && (
                            <div className="flex items-center gap-1 min-w-0">
                                <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full truncate max-w-[120px]">
                                  {selectedOption.label.split('(')[0]}
                                </span>
                            </div>
                          )}
                        </div>
                        {isExpanded ? 
                          <ChevronUp size={16} className="text-slate-500 shrink-0" /> : 
                          <ChevronDown size={16} className="text-slate-500 shrink-0" />
                        }
                      </button>
                      
                      {isExpanded && (
                        <div className="p-3 bg-slate-900/30 border-t border-slate-800/50 animate-in slide-in-from-top-2 duration-200">
                          <div className="grid grid-cols-2 gap-2">
                            {tab.options.map((option) => {
                              const isSelected = selections[tab.id]?.id === option.id;
                              return (
                                <button
                                  key={option.id}
                                  onClick={() => handleSelectionChange(tab.id, option)}
                                  className={`
                                    relative text-left px-3 py-3 rounded-xl border transition-all duration-200 flex items-start gap-2 group
                                    ${isSelected 
                                      ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-900/50' 
                                      : 'bg-slate-800/50 border-slate-800 text-slate-400 hover:bg-slate-800 hover:border-slate-700 hover:text-slate-200'}
                                  `}
                                >
                                  <div className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${isSelected ? 'border-white bg-white/20' : 'border-slate-600'}`}>
                                    {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                                  </div>
                                  <div className="flex flex-col min-w-0">
                                    <span className="text-xs font-semibold leading-tight mb-0.5 truncate">{option.label.split('(')[0]}</span>
                                    <span className={`text-[10px] leading-tight truncate ${isSelected ? 'text-blue-200' : 'text-slate-600 group-hover:text-slate-500'}`}>
                                      {option.label.match(/\((.*?)\)/)?.[1] || ''}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Sticky Generate Button on Mobile, regular on Desktop */}
              <div className="sticky bottom-4 lg:static z-20 pt-4 lg:pt-0">
                <button
                  onClick={handleGenerate}
                  className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl font-bold text-lg shadow-xl shadow-blue-900/20 border border-blue-400/20 flex items-center justify-center gap-3 transition-transform active:scale-95"
                >
                  <Sparkles className="w-5 h-5 animate-pulse" />
                  Generate Variation
                </button>
                <div className="text-center mt-3">
                   <p className="text-xs text-slate-500 flex items-center justify-center gap-1">
                     <Info size={12} />
                     Combines all selected parameters
                   </p>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: Results */}
            <div className="lg:col-span-8 xl:col-span-9">
              <div className="bg-slate-900/30 border border-slate-800/50 rounded-3xl p-6 min-h-[800px]">
                {generatedImages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-60 mt-32">
                    <div className="w-24 h-24 rounded-full bg-slate-800 flex items-center justify-center mb-6">
                      <Settings2 size={40} className="text-slate-600" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Ready to Generate</h3>
                    <p className="text-sm max-w-xs text-center">
                      Select options from the left panel and click Generate to create variations.
                    </p>
                  </div>
                ) : (
                  <ResultGallery 
                    images={generatedImages} 
                    onDelete={handleDeleteImages}
                  />
                )}
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
};

export default App;