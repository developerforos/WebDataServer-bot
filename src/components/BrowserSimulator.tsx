import React, { useState } from 'react';
import { Globe, ArrowLeft, ArrowRight, RotateCw, ShieldAlert, LogOut, HardDrive, Upload, Sparkles, Image, Check, FileDown, Folder, File } from 'lucide-react';
import { UserAccount, STORAGE_TIERS, Story, AppFile } from '../types';

interface BrowserSimulatorProps {
  users: Record<string, UserAccount>;
  activeUser: string | null;
  onLogin: (username: string) => void;
  onLogout: () => void;
  onRegister: (username: string, password: string) => void;
  onUpgradeUser: (username: string, tier: keyof typeof STORAGE_TIERS) => void;
  onAddStory: (username: string, story: Story) => void;
  onAddFile?: (username: string, file: AppFile) => void;
}

export default function BrowserSimulator({
  users,
  activeUser,
  onLogin,
  onLogout,
  onRegister,
  onUpgradeUser,
  onAddStory,
  onAddFile,
}: BrowserSimulatorProps) {
  // Navigation Routing States
  const [currentPath, setCurrentPath] = useState<'/signin' | '/signup' | '/status' | '/files' | '/fileslist'>(
    activeUser ? '/status' : '/signin'
  );
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Story creation helper state
  const [storyText, setStoryText] = useState('');
  const [storyGradient, setStoryGradient] = useState('from-amber-500 to-rose-500');
  const [storyTextCol, setStoryTextCol] = useState('text-white');
  const [unlockInput, setUnlockInput] = useState('');

  // Auto-redirect if status requested but logged out
  React.useEffect(() => {
    if (activeUser) {
      if (currentPath === '/signin' || currentPath === '/signup') {
        setCurrentPath('/status');
      }
    } else {
      if (currentPath !== '/signin' && currentPath !== '/signup') {
        setCurrentPath('/signin');
      }
    }
  }, [activeUser]);

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const user = users[usernameInput];
    if (user && user.password === passwordInput) {
      onLogin(usernameInput);
      setSuccessMsg(`Welcome back, ${usernameInput}!`);
      setCurrentPath('/status');
      // Clear inputs
      setUsernameInput('');
      setPasswordInput('');
    } else {
      setErrorMsg('Invalid username or password.');
    }
  };

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!usernameInput || !passwordInput) {
      setErrorMsg('Please fill in all fields.');
      return;
    }
    if (users[usernameInput]) {
      setErrorMsg('Username is already taken.');
      return;
    }
    onRegister(usernameInput, passwordInput);
    onLogin(usernameInput);
    setCurrentPath('/status');
    setUsernameInput('');
    setPasswordInput('');
  };

  const handleApplyUnlockCode = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!activeUser) return;

    let matchedTier: keyof typeof STORAGE_TIERS | null = null;
    for (const [tierName, tierData] of Object.entries(STORAGE_TIERS)) {
      if ('code' in tierData && tierData.code === unlockInput.trim()) {
        matchedTier = tierName as keyof typeof STORAGE_TIERS;
        break;
      }
    }

    if (matchedTier) {
      onUpgradeUser(activeUser, matchedTier);
      setSuccessMsg(`SSD upgraded to ${matchedTier} successfully!`);
      setUnlockInput('');
    } else {
      setErrorMsg('Invalid unlock code. Upgrade rejected.');
    }
  };

  const handlePostStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyText.trim() || !activeUser) return;

    const size = Math.floor(Math.random() * 5) + 2; // Simulated size 2-6 MB per story

    const newStory: Story = {
      id: Math.random().toString(36).substr(2, 9),
      caption: storyText,
      bgColor: storyGradient,
      textColor: storyTextCol,
      createdAt: new Date().toLocaleDateString(),
      sizeMB: size,
    };

    onAddStory(activeUser, newStory);
    setStoryText('');
  };

  const [fileInputName, setFileInputName] = useState('');
  const [fileInputSize, setFileInputSize] = useState('145 KB');

  const handleFileUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileInputName.trim() || !activeUser || !onAddFile) return;

    const parsedSize = parseFloat(fileInputSize.replace(/[^0-9.]/g, '')) || 120;

    const newFile: AppFile = {
      id: Math.random().toString(36).substr(2, 5),
      filename: `${Date.now()}_${fileInputName}`,
      original_name: fileInputName,
      size_kb: parsedSize,
      uploaded_at: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    onAddFile(activeUser, newFile);
    setSuccessMsg(`File '${fileInputName}' securely uploaded to your SSD Node!`);
    setFileInputName('');
    setCurrentPath('/fileslist');
  };

  const currentUser = activeUser ? users[activeUser] : null;
  const currentTierInfo = currentUser ? STORAGE_TIERS[currentUser.tier] : STORAGE_TIERS['SSD 64GB'];

  // Calculate size
  const totalUsedMB = currentUser ? currentUser.stories.reduce((acc, s) => acc + s.sizeMB, 0) : 0;
  const totalUsedGB = parseFloat((totalUsedMB / 1024).toFixed(3));
  const capacityGB = currentTierInfo.limitGB;
  const usagePercentage = Math.min(100, parseFloat(((totalUsedGB / capacityGB) * 100).toFixed(2)));

  const GRADIENTS = [
    { name: 'Warm Sunset', class: 'from-amber-500 to-rose-500' },
    { name: 'Oceanic Deep', class: 'from-cyan-500 to-blue-600' },
    { name: 'Neon Jungle', class: 'from-emerald-400 to-teal-700' },
    { name: 'Electric Rose', class: 'from-fuchsia-500 to-pink-600' },
    { name: 'Midnight Spark', class: 'from-purple-900 to-slate-900' },
  ];

  return (
    <div className="flex flex-col h-[560px] bg-white rounded-xl overflow-hidden border border-slate-200 shadow-2xl">
      {/* Browser Top Window Chrome */}
      <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 flex items-center space-x-3 select-none">
        {/* Red, Yellow, Green Window Dots */}
        <div className="flex space-x-1.5">
          <div className="w-3 h-3 bg-rose-400 rounded-full"></div>
          <div className="w-3 h-3 bg-amber-400 rounded-full"></div>
          <div className="w-3 h-3 bg-emerald-400 rounded-full"></div>
        </div>

        {/* Back/Forward buttons */}
        <div className="flex space-x-1 text-slate-400">
          <button
            disabled={currentPath === '/signin'}
            onClick={() => setCurrentPath('/signin')}
            className="p-0.5 hover:bg-slate-200 rounded disabled:opacity-30"
          >
            <ArrowLeft size={16} />
          </button>
          <button
            disabled={currentPath === '/status'}
            onClick={() => setCurrentPath('/status')}
            className="p-0.5 hover:bg-slate-200 rounded disabled:opacity-30"
          >
            <ArrowRight size={16} />
          </button>
          <button className="p-0.5 hover:bg-slate-200 rounded">
            <RotateCw size={14} />
          </button>
        </div>

        {/* Address Bar */}
        <div className="flex-1 bg-white border border-slate-300 rounded-md px-3 py-1 flex items-center space-x-2 text-xs font-mono text-slate-600">
          <Globe size={13} className="text-slate-400" />
          <span className="text-slate-400">http://</span>
          <span className="text-emerald-600 font-semibold">192.168.1.124</span>
          <span>:5000{currentPath}</span>
        </div>
      </div>

      {/* Render Main Content area */}
      <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
        {activeUser && (
          <div className="flex border-b border-slate-200 mb-6 bg-white p-1 rounded-lg border shadow-xs">
            <button
              onClick={() => {
                setErrorMsg('');
                setSuccessMsg('');
                setCurrentPath('/status');
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
                currentPath === '/status' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              📊 Status
            </button>
            <button
              onClick={() => {
                setErrorMsg('');
                setSuccessMsg('');
                setCurrentPath('/files');
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
                currentPath === '/files' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              📁 Upload
            </button>
            <button
              onClick={() => {
                setErrorMsg('');
                setSuccessMsg('');
                setCurrentPath('/fileslist');
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
                currentPath === '/fileslist' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              📋 My Files
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 text-red-800 text-xs rounded-lg border border-red-200 flex items-center space-x-2">
            <ShieldAlert size={14} className="flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-3 bg-emerald-50 text-emerald-800 text-xs rounded-lg border border-emerald-200 flex items-center space-x-2">
            <Check size={14} className="flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {currentPath === '/signin' && (
          <div className="max-w-md mx-auto bg-white p-6 rounded-xl border border-slate-200 shadow-sm mt-8">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold text-slate-800">Stories Server Login</h2>
              <p className="text-xs text-slate-500 mt-1">Access secure SSD cloud nodes</p>
            </div>
            <form onSubmit={handleSignInSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Username</label>
                <input
                  type="text"
                  required
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Enter your username"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm transition"
              >
                Sign In
              </button>
            </form>
            <div className="mt-4 text-center">
              <button
                onClick={() => setCurrentPath('/signup')}
                className="text-xs text-blue-600 hover:underline"
              >
                Create a new account instead
              </button>
            </div>
          </div>
        )}

        {currentPath === '/signup' && (
          <div className="max-w-md mx-auto bg-white p-6 rounded-xl border border-slate-200 shadow-sm mt-8">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold text-slate-800">Register Account</h2>
              <p className="text-xs text-slate-500 mt-1">Get instant access to SSD 64GB Lifetime Free</p>
            </div>
            <form onSubmit={handleSignUpSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Choose Username</label>
                <input
                  type="text"
                  required
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="e.g. stories_king"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Choose Password</label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Secure account password"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-sm transition"
              >
                Sign Up & Register
              </button>
            </form>
            <div className="mt-4 text-center">
              <button
                onClick={() => setCurrentPath('/signin')}
                className="text-xs text-blue-600 hover:underline"
              >
                Have an account? Log in
              </button>
            </div>
          </div>
        )}

        {currentPath === '/status' && currentUser && (
          <div className="space-y-6">
            {/* Status Top Overview Banner */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] uppercase tracking-wider font-bold text-blue-600">Active Node Status</span>
                <h2 className="text-lg font-bold text-slate-800 flex items-center space-x-1">
                  <span>Welcome, {currentUser.username}</span>
                </h2>
                <p className="text-xs text-slate-500">Connected via simulated Local IP node</p>
              </div>
              <button
                onClick={() => {
                  onLogout();
                  setCurrentPath('/signin');
                }}
                className="flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-lg transition"
              >
                <LogOut size={13} />
                <span>Logout</span>
              </button>
            </div>

            {/* Storage Drive Metrics Card */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <div className="md:col-span-7 bg-white p-5 rounded-xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-slate-800 font-bold">
                    <HardDrive className="text-blue-600" size={18} />
                    <span>Secure Story Storage</span>
                  </div>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">
                    {currentUser.tier}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Used Space: <strong className="text-slate-800 font-mono">{totalUsedGB} GB</strong></span>
                    <span>Capacity: <strong className="text-slate-800 font-mono">{capacityGB} GB</strong></span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
                    <div
                      className="bg-blue-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${usagePercentage}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>{usagePercentage}% occupied</span>
                    <span>{STORAGE_TIERS[currentUser.tier].desc}</span>
                  </div>
                </div>

                {/* Local Upgrade Form */}
                <form onSubmit={handleApplyUnlockCode} className="pt-2 border-t border-slate-100 flex items-center space-x-2">
                  <input
                    type="text"
                    required
                    value={unlockInput}
                    onChange={(e) => setUnlockInput(e.target.value)}
                    placeholder="Apply tier unlock code..."
                    className="flex-1 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition"
                  >
                    Upgrade
                  </button>
                </form>
              </div>

              {/* Quick Story Poster Form */}
              <div className="md:col-span-5 bg-white p-5 rounded-xl border border-slate-200 space-y-3">
                <h3 className="text-sm font-bold text-slate-800 flex items-center space-x-1">
                  <Upload size={16} className="text-emerald-500" />
                  <span>Upload Simulated Story</span>
                </h3>

                <form onSubmit={handlePostStory} className="space-y-3">
                  <textarea
                    required
                    rows={2}
                    value={storyText}
                    onChange={(e) => setStoryText(e.target.value)}
                    placeholder="Enter story text caption..."
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />

                  {/* Gradient picker */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Background Gradient</span>
                    <div className="flex space-x-1.5">
                      {GRADIENTS.map((g) => (
                        <button
                          key={g.name}
                          type="button"
                          onClick={() => setStoryGradient(g.class)}
                          className={`w-6 h-6 rounded-full bg-gradient-to-tr ${g.class} border-2 transition ${
                            storyGradient === g.class ? 'border-slate-800 scale-110 shadow-sm' : 'border-transparent'
                          }`}
                          title={g.name}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition flex items-center justify-center space-x-1"
                  >
                    <Sparkles size={13} />
                    <span>Post Visual Story (+5GB)</span>
                  </button>
                </form>
              </div>
            </div>

            {/* Stories Grid Display */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-700 flex items-center space-x-1">
                <Image size={15} />
                <span>Uploaded Stories ({currentUser.stories.length})</span>
              </h3>

              {currentUser.stories.length === 0 ? (
                <div className="bg-white border border-slate-200 border-dashed rounded-xl p-8 text-center text-slate-400 text-xs">
                  No stories uploaded yet. Use the simulator panel on the right or bot on the left to add items!
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {currentUser.stories.map((story) => (
                    <div
                      key={story.id}
                      className={`h-40 rounded-xl p-3 bg-gradient-to-tr ${story.bgColor} ${story.textColor} flex flex-col justify-between shadow-sm relative overflow-hidden group`}
                    >
                      <span className="text-[10px] opacity-75">{story.createdAt}</span>
                      <p className="text-xs font-semibold line-clamp-3 leading-snug">{story.caption}</p>
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-[9px] bg-black/20 px-1.5 py-0.5 rounded backdrop-blur-xs font-mono">
                          {story.sizeMB} MB
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {currentPath === '/files' && currentUser && (
          <div className="max-w-md mx-auto bg-white p-6 rounded-xl border border-slate-200 shadow-sm mt-4 space-y-4">
            <div className="text-center mb-4">
              <h2 className="text-lg font-bold text-slate-800 flex items-center justify-center space-x-1.5">
                <Upload size={18} className="text-blue-600" />
                <span>Upload Document / Note</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">Securely transfer documents to your SSD Node</p>
            </div>
            
            <form onSubmit={handleFileUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">File Name</label>
                <input
                  type="text"
                  required
                  value={fileInputName}
                  onChange={(e) => setFileInputName(e.target.value)}
                  placeholder="e.g. recruitments.txt"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Simulated File Size</label>
                <select
                  value={fileInputSize}
                  onChange={(e) => setFileInputSize(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="45 KB">45 KB (Text Document)</option>
                  <option value="1.2 MB">1.2 MB (PDF Document)</option>
                  <option value="15.8 MB">15.8 MB (Media File)</option>
                  <option value="128 KB">128 KB (Spreadsheet)</option>
                </select>
              </div>

              <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center bg-slate-50 hover:bg-slate-100 transition cursor-pointer">
                <div className="flex flex-col items-center justify-center space-y-1 text-slate-400">
                  <File size={28} className="text-blue-500" />
                  <span className="text-xs font-semibold text-slate-600">Drag & drop files or click to choose</span>
                  <span className="text-[10px] text-slate-400">Supports text, pdf, docx, zip, jpg</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm transition flex items-center justify-center space-x-1"
              >
                <Upload size={14} />
                <span>Upload Securely</span>
              </button>
            </form>
          </div>
        )}

        {currentPath === '/fileslist' && currentUser && (
          <div className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-700 flex items-center space-x-1.5">
                <Folder size={16} className="text-blue-600" />
                <span>Stored Documents & Files ({(currentUser.files || []).length})</span>
              </h2>
              <button
                onClick={() => {
                  setErrorMsg('');
                  setSuccessMsg('');
                  setCurrentPath('/files');
                }}
                className="px-2.5 py-1 text-xs font-bold text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-md transition"
              >
                + Upload New
              </button>
            </div>

            {(!currentUser.files || currentUser.files.length === 0) ? (
              <div className="bg-white border border-slate-200 border-dashed rounded-xl p-8 text-center text-slate-400 text-xs">
                No documents or files saved yet. Send documents to the Telegram Bot or upload in the "Upload" tab above!
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {currentUser.files.map((file) => (
                  <div key={file.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
                        <File size={20} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 break-all">{file.original_name}</h4>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Uploaded: {file.uploaded_at} | Size: {file.size_kb} KB
                        </span>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => {
                        setSuccessMsg(`Successfully initiated simulated download of '${file.original_name}'!`);
                        setTimeout(() => setSuccessMsg(''), 3000);
                      }}
                      className="flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition"
                    >
                      <FileDown size={13} />
                      <span>Download</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
