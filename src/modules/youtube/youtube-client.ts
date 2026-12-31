import { readFile, stat } from 'node:fs/promises';
import type { PublishMetadata } from '../../mastra/schemas';

export const YOUTUBE_SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.readonly',
];

export interface UploadSettings {
  privacyStatus: 'private' | 'unlisted' | 'public';
  categoryId: string;
  madeForKids: boolean;
  language: string;
}

export interface VideoSignals {
  videoId: string;
  title: string;
  publishedAt: string;
  views: number;
  likes: number;
  commentCount: number;
  comments: { text: string; likes: number }[];
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Run "bun run youtube:auth" to create YouTube credentials.`);
  return value;
}

export class YouTubeClient {
  private token?: { value: string; expiresAt: number };

  static fromEnv(): YouTubeClient {
    return new YouTubeClient(
      requireEnv('YOUTUBE_CLIENT_ID'),
      requireEnv('YOUTUBE_CLIENT_SECRET'),
      requireEnv('YOUTUBE_REFRESH_TOKEN'),
    );
  }

  constructor(
    private readonly clientId: string,
    private readonly clientSecret: string,
    private readonly refreshToken: string,
  ) {}

  private async accessToken(): Promise<string> {
    if (this.token && this.token.expiresAt > Date.now() + 60_000) return this.token.value;
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: this.clientId,
        client_secret: this.clientSecret,
        refresh_token: this.refreshToken,
      }),
    });
    if (!response.ok) throw new Error(`Google token refresh failed: ${response.status} ${await response.text()}`);
    const body = (await response.json()) as { access_token: string; expires_in: number };
    this.token = { value: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
    return body.access_token;
  }

  private async api<T>(pathAndQuery: string): Promise<T> {
    const response = await fetch(`https://www.googleapis.com/youtube/v3/${pathAndQuery}`, {
      headers: { Authorization: `Bearer ${await this.accessToken()}` },
    });
    if (!response.ok) throw new Error(`YouTube API ${pathAndQuery} failed: ${response.status} ${await response.text()}`);
    return (await response.json()) as T;
  }

  /** Uploads with the resumable protocol in one request and returns the new video id. */
  async upload(filePath: string, metadata: PublishMetadata, settings: UploadSettings): Promise<string> {
    const { size } = await stat(filePath);
    const token = await this.accessToken();
    const init = await fetch(
      'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Type': 'video/mp4',
          'X-Upload-Content-Length': String(size),
        },
        body: JSON.stringify({
          snippet: {
            title: metadata.title.slice(0, 100),
            description: metadata.description.slice(0, 5000),
            tags: metadata.tags,
            categoryId: settings.categoryId,
            defaultLanguage: settings.language,
            defaultAudioLanguage: settings.language,
          },
          status: {
            privacyStatus: settings.privacyStatus,
            selfDeclaredMadeForKids: settings.madeForKids,
          },
        }),
      },
    );
    const uploadUrl = init.headers.get('location');
    if (!init.ok || !uploadUrl) throw new Error(`YouTube upload start failed: ${init.status} ${await init.text()}`);

    const put = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(size) },
      body: await readFile(filePath),
    });
    if (!put.ok) throw new Error(`YouTube upload failed: ${put.status} ${await put.text()}`);
    const video = (await put.json()) as { id: string };
    return video.id;
  }

  /** Statistics and top comments for the channel's most recent uploads. */
  async recentVideoSignals(maxVideos: number, maxComments: number): Promise<VideoSignals[]> {
    const channels = await this.api<{ items: { contentDetails: { relatedPlaylists: { uploads: string } } }[] }>(
      'channels?part=contentDetails&mine=true',
    );
    const uploads = channels.items[0]?.contentDetails.relatedPlaylists.uploads;
    if (!uploads) return [];

    const playlist = await this.api<{ items: { contentDetails: { videoId: string } }[] }>(
      `playlistItems?part=contentDetails&playlistId=${uploads}&maxResults=${maxVideos}`,
    );
    const ids = playlist.items.map((item) => item.contentDetails.videoId);
    if (ids.length === 0) return [];

    const videos = await this.api<{
      items: {
        id: string;
        snippet: { title: string; publishedAt: string };
        statistics: { viewCount?: string; likeCount?: string; commentCount?: string };
      }[];
    }>(`videos?part=snippet,statistics&id=${ids.join(',')}`);

    return Promise.all(
      videos.items.map(async (video) => ({
        videoId: video.id,
        title: video.snippet.title,
        publishedAt: video.snippet.publishedAt,
        views: Number(video.statistics.viewCount ?? 0),
        likes: Number(video.statistics.likeCount ?? 0),
        commentCount: Number(video.statistics.commentCount ?? 0),
        comments: await this.comments(video.id, maxComments),
      })),
    );
  }

  private async comments(videoId: string, max: number): Promise<VideoSignals['comments']> {
    try {
      const threads = await this.api<{
        items: { snippet: { topLevelComment: { snippet: { textDisplay: string; likeCount: number } } } }[];
      }>(`commentThreads?part=snippet&videoId=${videoId}&maxResults=${max}&order=relevance&textFormat=plainText`);
      return threads.items.map((t) => ({
        text: t.snippet.topLevelComment.snippet.textDisplay,
        likes: t.snippet.topLevelComment.snippet.likeCount,
      }));
    } catch (error) {
      // Videos with comments turned off return 403; they still count for statistics.
      console.warn(`Skipping comments for ${videoId}: ${(error as Error).message}`);
      return [];
    }
  }
}
