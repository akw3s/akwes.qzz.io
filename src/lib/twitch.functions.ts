import { createServerFn } from "@tanstack/react-start";
import { SOCIAL } from "./config";

export type TwitchStatus = {
  live: boolean;
  title?: string;
  game?: string;
  viewers?: number;
  thumbnail?: string;
  startedAt?: string;
  url: string;
  error?: string;
};

const GATEWAY = "https://connector-gateway.lovable.dev/twitch";

async function twitchFetch(path: string) {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const twitchKey = process.env.TWITCH_API_KEY;
  if (!lovableKey || !twitchKey) throw new Error("Twitch connector not configured");
  const res = await fetch(`${GATEWAY}${path}`, {
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": twitchKey,
    },
  });
  if (!res.ok) throw new Error(`Twitch ${res.status}: ${await res.text()}`);
  return res.json();
}

export const getTwitchStatus = createServerFn({ method: "GET" }).handler(
  async (): Promise<TwitchStatus> => {
    const login = SOCIAL.twitchLogin;
    const url = `https://twitch.tv/${login}`;
    try {
      const streams = await twitchFetch(`/streams?user_login=${encodeURIComponent(login)}`);
      const s = streams?.data?.[0];
      if (!s) return { live: false, url };
      return {
        live: true,
        title: s.title,
        game: s.game_name,
        viewers: s.viewer_count,
        thumbnail: s.thumbnail_url
          ?.replace("{width}", "640")
          .replace("{height}", "360"),
        startedAt: s.started_at,
        url,
      };
    } catch (e) {
      return { live: false, url, error: (e as Error).message };
    }
  },
);
