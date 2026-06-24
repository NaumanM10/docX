/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  email: string;
  password?: string;
  isAdmin: boolean;
  plan: 'free' | 'pro';
  dailyUsageLimit: number;
  usageToday: number;
  usageCount: number;
  stripeCustomerId?: string;
  createdAt: string;
}

export interface UsageLog {
  id: string;
  userId: string;
  userEmail: string;
  action: 'merge' | 'split' | 'compress' | 'pdf-to-image' | 'image-to-pdf';
  timestamp: string;
  fileName: string;
  fileSize: number;
}

export interface SystemSettings {
  freeTierLimit: number;
  proTierLimit: number;
  proPrice: number;
}

export interface DatabaseSchema {
  users: User[];
  usageLogs: UsageLog[];
  settings: SystemSettings;
}
