import { BaseEntity } from '../types/common';

/**
 * Channel entity represents a user's content channel
 */
export interface Channel extends BaseEntity {
  userId: string;
  handle: string;
  name: string;
  description?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  subscriberCount: number;
  videoCount: number;
  totalViews: number;
  isVerified: boolean;
  isActive: boolean;
}

/**
 * Subscription entity represents a user's subscription to a channel
 */
export interface Subscription extends BaseEntity {
  subscriberId: string;
  channelId: string;
  isActive: boolean;
  notificationsEnabled: boolean;
}

/**
 * Channel creation data
 */
export interface ChannelCreationData {
  userId: string;
  handle: string;
  name: string;
  description?: string;
}

/**
 * Channel update data
 */
export interface ChannelUpdateData {
  name?: string;
  description?: string;
  avatarUrl?: string;
  bannerUrl?: string;
}

/**
 * Channel statistics
 */
export interface ChannelStats {
  subscriberCount: number;
  videoCount: number;
  totalViews: number;
  totalWatchTime: number;
  averageViewDuration: number;
}