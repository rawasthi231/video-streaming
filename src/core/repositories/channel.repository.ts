import { PaginatedResult, PaginationOptions } from '../types/common';
import { Channel, Subscription, ChannelCreationData, ChannelUpdateData, ChannelStats } from '../domain/channel.entity';

/**
 * Repository interface for Channel entity operations
 */
export interface ChannelRepository {
  /**
   * Create a new channel
   */
  createChannel(channelData: ChannelCreationData): Promise<Channel>;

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
   * Update channel
   */
  updateChannel(channelId: string, updateData: ChannelUpdateData): Promise<Channel | null>;

  /**
   * Get channel statistics
   */
  getChannelStats(channelId: string): Promise<ChannelStats>;

  /**
   * Create subscription
   */
  createSubscription(subscriberId: string, channelId: string, notificationsEnabled: boolean): Promise<Subscription>;

  /**
   * Get subscription
   */
  getSubscription(subscriberId: string, channelId: string): Promise<Subscription | null>;

  /**
   * Update subscription
   */
  updateSubscription(
    subscriberId: string, 
    channelId: string, 
    updates: Partial<Subscription>
  ): Promise<Subscription | null>;

  /**
   * Delete subscription
   */
  deleteSubscription(subscriberId: string, channelId: string): Promise<boolean>;

  /**
   * Get channel subscribers with pagination
   */
  getChannelSubscribers(
    channelId: string, 
    paginationOptions: PaginationOptions
  ): Promise<PaginatedResult<Subscription>>;

  /**
   * Get user subscriptions with pagination
   */
  getUserSubscriptions(
    userId: string, 
    paginationOptions: PaginationOptions
  ): Promise<PaginatedResult<Subscription>>;

  /**
   * Increment subscriber count
   */
  incrementSubscriberCount(channelId: string): Promise<number>;

  /**
   * Decrement subscriber count
   */
  decrementSubscriberCount(channelId: string): Promise<number>;

  /**
   * Increment video count
   */
  incrementVideoCount(channelId: string): Promise<number>;

  /**
   * Decrement video count
   */
  decrementVideoCount(channelId: string): Promise<number>;
}