import React, { useState } from 'react';
import { Bot, Globe, Download, HelpCircle, Key, Cpu, ShieldCheck, Copy, Check, Info } from 'lucide-react';
import TelegramSimulator from './components/TelegramSimulator';
import BrowserSimulator from './components/BrowserSimulator';
import { UserAccount, BotSession, STORAGE_TIERS, Story } from './types';

export default function App() {
  // Pre-seed some default accounts for demonstration
  const [users, setUsers] = useState<Record<string, UserAccount>>({
    'admin': {
      username: 'admin',
      password: 'password123',
      tier: 'SSD 128GB',
      unlockedAt: new Date().toLocaleDateString(),
      stories: [
        {
          id: 's1',
          caption: '🚀 Launching the new high-performance Stories Server with secure Telegram credentials!',
          bgColor: 'from-amber-500 to-rose-500',
          textColor: 'text-white',
          createdAt: new Date().toLocaleDateString(),
          sizeMB: 34,
        },
        {
          id: 's2',
          caption: '🔒 SSD 128GB storage upgraded successfully with secure unlock codes.',
          bgColor: 'from-cyan-500 to-blue-600',
          textColor: 'text-white',
          createdAt: new Date().toLocaleDateString(),
          sizeMB: 48,
        }
      ]
    },
    'demo_user': {
      username: 'demo_user',
      password: 'password123',
      tier: 'SSD 64GB',
      unlockedAt: new Date().toLocaleDateString(),
      stories: []
    }
  });

  // Browser login state
  const [activeUser, setActiveUser] = useState<string | null>('admin');

  // Telegram bot state
  const [botActiveUser, setBotActiveUser] = useState<string | null>(null);
  const [botSession, setBotSession] = useState<BotSession>({ step: 'WELCOME' });

  // UI state for showing unlock code tooltip/helper or python copy notification
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [showDoc, setShowDoc] = useState(false);

  // Sync handles
  const handleRegisterOrLogin = (username: string, password: string, tier: any = 'SSD 64GB') => {
    setUsers((prev) => {
      if (prev[username]) {
        return prev; // No overwrite
      }
      return {
        ...prev,
        [username]: {
          username,
          password,
          tier,
          unlockedAt: new Date().toLocaleDateString(),
          stories: [],
        },
      };
    });
  };

  const handleUpgradeUser = (username: string, tier: keyof typeof STORAGE_TIERS) => {
    setUsers((prev) => {
      if (!prev[username]) return prev;
      return {
        ...prev,
        [username]: {
          ...prev[username],
          tier,
        },
      };
    });
  };

  const handleAddStory = (username: string, story: Story) => {
    setUsers((prev) => {
      if (!prev[username]) return prev;
      return {
        ...prev,
        [username]: {
          ...prev[username],
          stories: [story, ...prev[username].stories],
        },
      };
    });
  };

  const handleAddFile = (username: string, file: any) => {
    setUsers((prev) => {
      if (!prev[username]) return prev;
      const currentFiles = prev[username].files || [];
      return {
        ...prev,
        [username]: {
          ...prev[username],
          files: [file, ...currentFiles],
        },
      };
    });
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 1500);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Top Header Panel */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="bg-blue-600 text-white p-1 rounded-lg">
                  <Bot size={20} />
                </span>
                <h1 className="text-xl font-black tracking-tight text-slate-900">
                  Stories Server Orchestrator
                </h1>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Unified dashboard coordinating user validation, secure storage tiers, and real-time bot upgrades.
              </p>
            </div>

            {/* Quick Actions / Download Python Script */}
            <div className="flex items-center space-x-2">
              <a
                href="/python.py"
                download="python.py"
                className="inline-flex items-center space-x-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-sm transition"
              >
                <Download size={14} />
                <span>Download python.py</span>
              </a>
              <button
                onClick={() => setShowDoc(!showDoc)}
                className="inline-flex items-center space-x-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition"
              >
                <HelpCircle size={14} />
                <span>{showDoc ? 'Hide Quick Start' : 'View Quick Start'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Quick Start Documentation Dropdown */}
        {showDoc && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-3 animate-fade-in">
            <h3 className="text-sm font-bold text-amber-900 flex items-center space-x-1.5">
              <Info size={16} />
              <span>How to run the production python.py Stories Server daemon</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-amber-800 leading-relaxed">
              <div className="space-y-2">
                <p>
                  1. <strong>Install dependencies:</strong> Run <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-amber-900">pip install Flask pyTelegramBotAPI</code> in your terminal.
                </p>
                <p>
                  2. <strong>Set your Telegram Token:</strong> Obtain a token from <code className="font-semibold">@BotFather</code> and configure your environment variable:
                </p>
                <pre className="bg-slate-900 text-slate-100 p-2.5 rounded font-mono text-[11px] overflow-x-auto">
                  export TELEGRAM_BOT_TOKEN="123456789:ABCdefGhI..."
                </pre>
              </div>
              <div className="space-y-2">
                <p>
                  3. <strong>Launch the script:</strong> Execute <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-amber-900">python python.py</code>.
                </p>
                <p>
                  4. <strong>Connect with clients:</strong> Both the Telegram Bot and Flask web endpoints (hosted on port 5000) sync with the same thread coordinates!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Unlock Codes reference Grid */}
        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
              <Key size={13} className="text-blue-500" />
              <span>Available Storage Tiers & Unlock Codes</span>
            </h2>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full flex items-center space-x-1">
              <ShieldCheck size={12} />
              <span>Simulator Synchronized</span>
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {Object.entries(STORAGE_TIERS).map(([tierName, tierData]) => {
              const hasCode = 'code' in tierData;
              return (
                <div
                  key={tierName}
                  className="bg-slate-50 rounded-xl p-3 border border-slate-200 flex flex-col justify-between space-y-2"
                >
                  <div>
                    <h4 className="text-xs font-black text-slate-800">{tierName}</h4>
                    <span className="text-[10px] text-slate-500 block">{tierData.desc}</span>
                  </div>
                  {hasCode ? (
                    <button
                      onClick={() => copyToClipboard(tierData.code, tierName)}
                      className="w-full flex items-center justify-between px-2 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-[11px] font-mono font-bold transition group"
                    >
                      <span className="text-slate-600 truncate">{tierData.code}</span>
                      {copiedCode === tierName ? (
                        <Check size={12} className="text-emerald-500" />
                      ) : (
                        <Copy size={12} className="text-slate-400 group-hover:text-slate-600" />
                      )}
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-400 px-2 py-1 text-center bg-slate-100 rounded">
                      Auto-Unlocked
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Dual Screen Simulator Sandbox Container */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Column 1: Telegram Interface (5 cols) */}
          <section className="lg:col-span-5 space-y-2">
            <h2 className="text-sm font-bold text-slate-700 flex items-center space-x-1.5 px-1">
              <span>Simulated Telegram Client</span>
            </h2>
            <TelegramSimulator
              users={users}
              onRegisterOrLogin={handleRegisterOrLogin}
              onUpgradeUser={handleUpgradeUser}
              botSession={botSession}
              setBotSession={setBotSession}
              botActiveUser={botActiveUser}
              setBotActiveUser={setBotActiveUser}
            />
          </section>

          {/* Column 2: Stories Web Browser (7 cols) */}
          <section className="lg:col-span-7 space-y-2">
            <h2 className="text-sm font-bold text-slate-700 flex items-center space-x-1.5 px-1">
              <span>Simulated Browser Access Node</span>
            </h2>
            <BrowserSimulator
              users={users}
              activeUser={activeUser}
              onLogin={setActiveUser}
              onLogout={() => setActiveUser(null)}
              onRegister={(u, p) => handleRegisterOrLogin(u, p, 'SSD 64GB')}
              onUpgradeUser={handleUpgradeUser}
              onAddStory={handleAddStory}
              onAddFile={handleAddFile}
            />
          </section>
        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center text-xs text-slate-400 border-t border-slate-200 mt-12">
        <p>Stories Server Dashboard Orchestrator. All data is synchronized locally inside your browser session.</p>
      </footer>
    </div>
  );
}
