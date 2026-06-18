import { createServerFn } from "@tanstack/react-start";
import { SOCIAL } from "./config";

export type YTVideo = {
  id: string;
  title: string;
  thumbnail: string;
  publishedAt: string;
  url: string;
};
export type YTStatus = {
  live: boolean;
  title?: string;
  videoId?: string;
  url: string;
  channelUrl: string;
  videos: YTVideo[];
  error?: string;
};

async function yt(path: string) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YOUTUBE_API_KEY missing");
  const sep = path.includes("?") ? "&" : "?";
  const res = await fetch(`https://www.googleapis.com/youtube/v3${path}${sep}key=${key}`);
  if (!res.ok) throw new Error(`YouTube ${res.status}: ${await res.text()}`);
  return res.json();
}

let cachedChannelId: string | null = null;
async function getChannelId(): Promise<string> {
  if (cachedChannelId) return cachedChannelId;
  const data = await yt(`/channels?part=id&forHandle=@${SOCIAL.youtubeHandle}`);
  const id = data?.items?.[0]?.id;
  if (!id) throw new Error("YouTube channel not found");
  cachedChannelId = id;
  return id;
}

export const getYouTubeStatus = createServerFn({ method: "GET" }).handler(
  async (): Promise<YTStatus> => {
    const channelUrl = `https://youtube.com/@${SOCIAL.youtubeHandle}`;
    try {
      const channelId = await getChannelId();
      const [liveData, recentData] = await Promise.all([
        yt(
          `/search?part=snippet&channelId=${channelId}&eventType=live&type=video&maxResults=1`,
        ).catch(() => ({ items: [] })),
        yt(
          `/search?part=snippet&channelId=${channelId}&order=date&type=video&maxResults=8`,
        ),
      ]);
      const liveItem = liveData?.items?.[0];
      const videos: YTVideo[] = (recentData?.items ?? []).map((it: any) => ({
        id: it.id.videoId,
        title: it.snippet.title,
        thumbnail:
          it.snippet.thumbnails?.high?.url ??
          it.snippet.thumbnails?.medium?.url ??
          it.snippet.thumbnails?.default?.url,
        publishedAt: it.snippet.publishedAt,
        url: `https://youtu.be/${it.id.videoId}`,
      }));
      return {
        live: Boolean(liveItem),
        title: liveItem?.snippet?.title,
        videoId: liveItem?.id?.videoId,
        url: liveItem ? `https://youtu.be/${liveItem.id.videoId}` : channelUrl,
        channelUrl,
        videos,
      };
    } catch (e) {
      return { live: false, url: channelUrl, channelUrl, videos: [], error: (e as Error).message };
    }
  },
);
