import { PaginatedResult, PaginationOptions } from '../../types/common';
import { Video, VideoMetadata, VideoProcessingStatus, VideoUpdateData, VideoUploadData, VideoVisibility } from '../../domain/video.entity';

/**
 * Video service interface defines the contract for video management operations
 */
export interface IVideoService {
  /**
   * Create a new video
   */
  createVideo(userId: string, videoData: Omit<VideoUploadData, 'filename' | 'originalName' | 'size'>): Promise<Video>;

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
  updateVideo(videoId: string, userId: string, updateData: VideoUpdateData): Promise<Video | null>;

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
   * Delete video
   */
  deleteVideo(videoId: string, userId: string): Promise<boolean>;

  /**
   * Process video upload
   */
  processVideoUpload(
    videoId: string, 
    fileBuffer: Buffer, 
    originalName: string
  ): Promise<boolean>;

  /**
   * Record video view
   */
  recordView(videoId: string, userId?: string, sessionId?: string): Promise<number>;

  /**
   * Toggle video like
   */
  toggleLike(videoId: string, userId: string): Promise<{ liked: boolean; count: number }>;

  /**
   * Toggle video dislike
   */
  toggleDislike(videoId: string, userId: string): Promise<{ disliked: boolean; count: number }>;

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
   * Get recommended videos for a user
   */
  getRecommendedVideos(
    userId: string,
    paginationOptions: PaginationOptions
  ): Promise<PaginatedResult<Video>>;

  /**
   * Send video to external processing service
   */
  sendToProcessingService(videoMetadata: VideoMetadata): Promise<boolean>;

  /**
   * Upload video thumbnail
   */
  uploadThumbnail(videoId: string, userId: string, fileBuffer: Buffer, mimeType: string): Promise<string | null>;
}