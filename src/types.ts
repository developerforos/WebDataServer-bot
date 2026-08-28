export interface Story {
  id: string;
  caption: string;
  bgColor: string;
  textColor: string;
  createdAt: string;
  sizeMB: number; // Simulated size
}

export interface AppFile {
  id: string;
  filename: string;
  original_name: string;
  size_kb: number;
  uploaded_at: string;
}

export interface UserAccount {
  username: string;
  password?: string;
  tier: 'SSD 64GB' | 'SSD 128GB' | 'SSD 256GB' | 'SSD 512GB' | 'SSD 1TB';
  stories: Story[];
  files?: AppFile[];
  unlockedAt: string;
}

export interface BotChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  timestamp: string;
  isSystem?: boolean;
}

export interface BotSession {
  step: 'WELCOME' | 'USERNAME' | 'PASSWORD' | 'AUTHENTICATED';
  username?: string;
  password?: string;
}

export const STORAGE_TIERS = {
  'SSD 64GB': { size: '64GB', limitGB: 64, desc: 'Lifetime Free' },
  'SSD 128GB': { size: '128GB', limitGB: 128, desc: 'Premium Starter', code: '?Aa12345.$' },
  'SSD 256GB': { size: '256GB', limitGB: 256, desc: 'Pro Storage', code: '?Aa12345.#' },
  'SSD 512GB': { size: '512GB', limitGB: 512, desc: 'Enterprise Tier', code: '?Aa12345.@' },
  'SSD 1TB': { size: '1024GB', limitGB: 1024, desc: 'Ultimate Storage', code: '?Aa12345' },
};
