import { PaginatedResult, PaginationOptions } from '../types/common';
import { Video, VideoUploadData, VideoUpdateData, VideoProcessingStatus, VideoVisibility } from '../domain/video.entity';

/**
 * Repository interface for Video entity operations
 */
export interface VideoRepository {
  /**
   * Create a new video
   */
  createVideo(videoData: VideoUploadData): Promise<Video>;

  /**
   * Find video by ID
   */
  findById(videoId: string): Promise<Video | null>;

  /**
   * Find videos by channel ID with pagination
   */
  findByChannelId(channelId: string, paginationOptions: PaginationOptions): Promise<PaginatedResult<Video>>;

  /**
   * Update video details
   */
  updateVideo(videoId: string, updateData: VideoUpdateData): Promise<Video | null>;

  /**
   * Update video processing status
   */
  updateProcessingStatus(videoId: string, status: VideoProcessingStatus): Promise<Video | null>;

  /**
   * Update video playback info (duration, HLS path, thumbnail)
   */
  updatePlaybackInfo(
    videoId: string, 
    info: {
      duration?: number;
      hlsPath?: string;
      thumbnailPath?: string;
    }
  ): Promise<Video | null>;

  /**
   * Delete video (logical delete)
   */
  deleteVideo(videoId: string): Promise<boolean>;

  /**
   * Increment view count
   */
  incrementViewCount(videoId: string): Promise<number>;

  /**
   * Increment like count
   */
  incrementLikeCount(videoId: string): Promise<number>;

  /**
   * Decrement like count
   */
  decrementLikeCount(videoId: string): Promise<number>;

  /**
   * Increment dislike count
   */
  incrementDislikeCount(videoId: string): Promise<number>;

  /**
   * Decrement dislike count
   */
  decrementDislikeCount(videoId: string): Promise<number>;

  /**
   * Search videos by title and description with pagination
   */
  searchVideos(
    query: string, 
    paginationOptions: PaginationOptions,
    filters?: {
      visibility?: VideoVisibility;
      channelId?: string;
      minDuration?: number;
      maxDuration?: number;
    }
  ): Promise<PaginatedResult<Video>>;

  /**
   * Get latest videos with pagination
   */
  getLatestVideos(
    paginationOptions: PaginationOptions,
    filters?: {
      visibility?: VideoVisibility;
      channelId?: string;
    }
  ): Promise<PaginatedResult<Video>>;

  /**
   * Get most viewed videos with pagination
   */
  getMostViewedVideos(
    paginationOptions: PaginationOptions,
    timeRange?: {
      startDate: Date;
      endDate: Date;
    },
    filters?: {
      visibility?: VideoVisibility;
      channelId?: string;
    }
  ): Promise<PaginatedResult<Video>>;

  /**
   * Get videos by IDs
   */
  getVideosByIds(videoIds: string[]): Promise<Video[]>;
}