import { BaseEntity } from '../types/common';

/**
 * Video entity represents a video in the system
 */
export interface Video extends BaseEntity {
  channelId: string;
  title: string;
  description?: string;
  filename: string;
  originalName: string;
  duration?: number;
  size?: number;
  hlsPath?: string;
  thumbnailPath?: string;
  processingStatus: VideoProcessingStatus;
  visibility: VideoVisibility;
  viewCount: number;
  likeCount: number;
  dislikeCount: number;
  publishedAt?: Date;
}

/**
 * Video processing status
 */
export enum VideoProcessingStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  PROCESSED = 'processed',
  FAILED = 'failed'
}

/**
 * Video visibility
 */
export enum VideoVisibility {
  PUBLIC = 'public',
  PRIVATE = 'private',
  UNLISTED = 'unlisted'
}

/**
 * Video metadata for external services
 */
export interface VideoMetadata {
  id: string;
  filename: string;
  originalName: string;
  title?: string;
  description?: string;
  duration?: number;
  size?: number;
  createdAt: string;
  updatedAt: string;
  hlsPath?: string;
  thumbnailPath?: string;
  processingStatus?: string;
}

/**
 * Video upload data
 */
export interface VideoUploadData {
  channelId: string;
  title: string;
  description?: string;
  filename: string;
  originalName: string;
  size?: number;
  visibility: VideoVisibility;
}

/**
 * Video update data
 */
export interface VideoUpdateData {
  title?: string;
  description?: string;
  visibility?: VideoVisibility;
  thumbnailPath?: string;
}