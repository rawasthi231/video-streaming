import { PaginatedResult, PaginationOptions } from '../../types/common';
import { Channel, ChannelCreationData, ChannelStats, ChannelUpdateData, Subscription } from '../../domain/channel.entity';
import { SafeUser } from '../../domain/user.entity';

/**
 * Channel service interface defines the contract for channel management operations
 */
export interface IChannelService {
  /**
   * Create a new channel for a user
   */
  createChannel(userId: string, channelData: Omit<ChannelCreationData, 'userId'>): Promise<Channel>;

  /**
   * Find channel by ID
   */
  findById(channelId: string): Promise<Channel | null>;

  /**
   * Find channel by handle
   */
  findByHandle(handle: string): Promise<Channel | null>;

  /**
   * Find channels by user ID
   */
  findByUserId(userId: string): Promise<Channel[]>;

  /**
   * Check if handle exists
   */
  handleExists(handle: string): Promise<boolean>;

  /**
   * Update channel details
   */
  updateChannel(channelId: string, userId: string, updateData: ChannelUpdateData): Promise<Channel | null>;

  /**
   * Get channel statistics
   */
  getChannelStats(channelId: string): Promise<ChannelStats>;

  /**
   * Subscribe to a channel
   */
  subscribe(userId: string, channelId: string, notificationsEnabled: boolean): Promise<Subscription>;

  /**
   * Unsubscribe from a channel
   */
  unsubscribe(userId: string, channelId: string): Promise<boolean>;

  /**
   * Update subscription settings
   */
  updateSubscription(
    userId: string, 
    channelId: string, 
    notificationsEnabled: boolean
  ): Promise<Subscription | null>;

  /**
   * Check if user is subscribed to a channel
   */
  isSubscribed(userId: string, channelId: string): Promise<boolean>;

  /**
   * Get channel subscribers with pagination
   */
  getChannelSubscribers(
    channelId: string, 
    paginationOptions: PaginationOptions
  ): Promise<PaginatedResult<SafeUser>>;

  /**
   * Get user subscriptions with pagination
   */
  getUserSubscriptions(
    userId: string, 
    paginationOptions: PaginationOptions
  ): Promise<PaginatedResult<Channel>>;

  /**
   * Upload channel avatar
   */
  uploadAvatar(channelId: string, userId: string, file: Buffer, mimeType: string): Promise<string | null>;

  /**
   * Upload channel banner
   */
  uploadBanner(channelId: string, userId: string, file: Buffer, mimeType: string): Promise<string | null>;

  /**
   * Remove channel avatar
   */
  removeAvatar(channelId: string, userId: string): Promise<boolean>;

  /**
   * Remove channel banner
   */
  removeBanner(channelId: string, userId: string): Promise<boolean>;
}