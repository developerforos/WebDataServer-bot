import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, CheckCircle, Shield, AlertTriangle, Cpu } from 'lucide-react';
import { BotChatMessage, BotSession, UserAccount, STORAGE_TIERS } from '../types';

interface TelegramSimulatorProps {
  users: Record<string, UserAccount>;
  onRegisterOrLogin: (username: string, password: string, tier?: any) => void;
  onUpgradeUser: (username: string, tier: keyof typeof STORAGE_TIERS) => void;
  botSession: BotSession;
  setBotSession: React.Dispatch<React.SetStateAction<BotSession>>;
  botActiveUser: string | null;
  setBotActiveUser: (username: string | null) => void;
}

export default function TelegramSimulator({
  users,
  onRegisterOrLogin,
  onUpgradeUser,
  botSession,
  setBotSession,
  botActiveUser,
  setBotActiveUser,
}: TelegramSimulatorProps) {
  const [messages, setMessages] = useState<BotChatMessage[]>([
    {
      id: 'welcome-init',
      sender: 'bot',
      text: '👋 Welcome to the Stories Server Bot!\n\nTo get started, please type or click /start to connect to your storage server.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const addMessage = (sender: 'bot' | 'user', text: string) => {
    const newMessage: BotChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      sender,
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, newMessage]);
  };

  const handleSend = (textToSend?: string) => {
    const messageText = (textToSend || input).trim();
    if (!messageText) return;

    if (!textToSend) setInput('');
    addMessage('user', messageText);

    // Process Bot response after a short simulated typing delay
    setTimeout(() => {
      processBotLogic(messageText);
    }, 450);
  };

  const processBotLogic = (text: string) => {
    const cleanText = text.trim();

    // 1. Check for global /start command
    if (cleanText === '/start') {
      setBotSession({ step: 'USERNAME' });
      setBotActiveUser(null);
      addMessage('bot', '👋 Welcome to the Stories Server Bot!\n\nTo register a new account or sign in, please enter your desired **username**:');
      return;
    }

    // 2. Check for global /status command
    if (cleanText === '/status') {
      if (!botActiveUser || !users[botActiveUser]) {
        addMessage('bot', '❌ You are not logged in. Please type /start to register or authenticate.');
      } else {
        const u = users[botActiveUser];
        addMessage(
          'bot',
          `📊 *Stories Server Status*\n━━━━━━━━━━━━━━━━━━\n👤 *Account:* ${u.username}\n💾 *Current Tier:* ${u.tier} (${STORAGE_TIERS[u.tier].size})\n📈 *Active Link:* http://192.168.1.124:5000/status\n📂 *Stories Saved:* ${u.stories.length} uploads\n━━━━━━━━━━━━━━━━━━\n💡 Enter any unlock code to upgrade your storage instantly!`
        );
      }
      return;
    }

    // 3. Wizard steps
    switch (botSession.step) {
      case 'USERNAME': {
        setBotSession({ step: 'PASSWORD', username: cleanText });
        addMessage('bot', `🔑 Username set to \`${cleanText}\`.\nNow, please enter your password to secure this account:`);
        break;
      }
      case 'PASSWORD': {
        const username = botSession.username || 'user';
        const password = cleanText;
        const exists = !!users[username];

        if (exists) {
          if (users[username].password === password) {
            setBotActiveUser(username);
            setBotSession({ step: 'AUTHENTICATED', username, password });
            addMessage(
              'bot',
              `✅ *Welcome Back!*\nSuccessfully logged in as \`${username}\`.\n\n💾 *Storage Tier:* ${users[username].tier}\n🌐 *Browser Access URL:* http://192.168.1.124:5000/status`
            );
          } else {
            addMessage('bot', `❌ Incorrect password for \`${username}\`. Let's restart registration/login. Enter your username:`);
            setBotSession({ step: 'USERNAME' });
          }
        } else {
          // New User Registration
          onRegisterOrLogin(username, password, 'SSD 64GB');
          setBotActiveUser(username);
          setBotSession({ step: 'AUTHENTICATED', username, password });
          addMessage(
            'bot',
            `🎉 *Registration Complete!*\nYour account \`${username}\` has been successfully created.\n\n🎁 *Storage Tier:* SSD 64GB (Lifetime Free) activated.\n🌐 *Browser Access URL:* http://192.168.1.124:5000/status\n\nUse /status to review your metrics at any time.\nSend an unlock code now to instantly upgrade your SSD storage size!`
          );
        }
        break;
      }
      case 'AUTHENTICATED': {
        // Check if input is a valid unlock code
        let matchedTier: keyof typeof STORAGE_TIERS | null = null;
        for (const [tierName, tierData] of Object.entries(STORAGE_TIERS)) {
          if ('code' in tierData && tierData.code === cleanText) {
            matchedTier = tierName as keyof typeof STORAGE_TIERS;
            break;
          }
        }

        if (matchedTier && botActiveUser) {
          onUpgradeUser(botActiveUser, matchedTier);
          addMessage(
            'bot',
            `⚡ *STORAGE UPGRADE SUCCESSFUL!* ⚡\n━━━━━━━━━━━━━━━━━━━━━━━━━━\n🔓 Code matched: \`${cleanText}\`\n📊 New Tier: *${matchedTier}*\n📈 Active Storage Size: *${STORAGE_TIERS[matchedTier].size}*\n🌐 Access URL: http://192.168.1.124:5000/status\n━━━━━━━━━━━━━━━━━━━━━━━━━━`
          );
        } else {
          addMessage(
            'bot',
            `💡 Input not recognized.\n• Send /status to query server status\n• Send /start to sign in as a different user\n• Or send a valid unlock code to upgrade (e.g. \`?Aa12345\` for SSD 1TB)`
          );
        }
        break;
      }
      default: {
        addMessage('bot', 'Type /start to begin account registration or sign in.');
      }
    }
  };

  return (
    <div className="flex flex-col h-[560px] bg-slate-900 rounded-xl overflow-hidden border border-slate-800 shadow-2xl">
      {/* Bot Chat Header */}
      <div className="bg-slate-800 px-4 py-3 flex items-center justify-between border-b border-slate-700">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white">
            <Bot size={22} className="animate-pulse" />
          </div>
          <div>
            <h3 className="font-semibold text-white text-sm">Stories Server Bot</h3>
            <span className="text-xs text-blue-400 font-medium">bot • online</span>
          </div>
        </div>
        <div className="flex items-center space-x-2 bg-slate-950 px-2 py-1 rounded text-xs text-slate-400 font-mono">
          <Cpu size={14} className="text-emerald-500" />
          <span>PORT: 5000</span>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-950">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-blue-600 text-white rounded-tr-none'
                  : 'bg-slate-800 text-slate-100 rounded-tl-none border border-slate-700'
              }`}
            >
              <div className="whitespace-pre-wrap font-sans">
                {msg.text}
              </div>
              <div
                className={`text-[10px] mt-1 text-right ${
                  msg.sender === 'user' ? 'text-blue-200' : 'text-slate-400'
                }`}
              >
                {msg.timestamp}
              </div>
            </div>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      {/* Quick Access Keyboard Actions */}
      <div className="bg-slate-900 p-2.5 border-t border-slate-800 flex flex-wrap gap-1.5 justify-center">
        <button
          onClick={() => handleSend('/start')}
          className="px-2.5 py-1 text-xs font-semibold rounded bg-slate-800 text-slate-200 hover:bg-slate-700 transition"
        >
          🚀 /start
        </button>
        <button
          onClick={() => handleSend('/status')}
          className="px-2.5 py-1 text-xs font-semibold rounded bg-slate-800 text-slate-200 hover:bg-slate-700 transition"
        >
          📊 /status
        </button>
        <button
          onClick={() => handleSend('?Aa12345')}
          className="px-2.5 py-1 text-xs font-mono font-bold rounded bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 hover:bg-yellow-500/20 transition"
        >
          🔑 1TB Unlock
        </button>
        <button
          onClick={() => handleSend('?Aa12345.@')}
          className="px-2.5 py-1 text-xs font-mono font-bold rounded bg-teal-500/10 text-teal-400 border border-teal-500/20 hover:bg-teal-500/20 transition"
        >
          🔑 512GB Unlock
        </button>
      </div>

      {/* Input Form */}
      <div className="p-3 bg-slate-800 border-t border-slate-700 flex items-center space-x-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={
            botSession.step === 'USERNAME'
              ? 'Type a username...'
              : botSession.step === 'PASSWORD'
              ? 'Type a secure password...'
              : 'Type a message or code...'
          }
          className="flex-1 bg-slate-950 text-white rounded-lg px-3 py-2 text-sm border border-slate-700 focus:outline-none focus:border-blue-500 placeholder-slate-500"
        />
        <button
          onClick={() => handleSend()}
          className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
