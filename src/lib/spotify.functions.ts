import { createServerFn } from "@tanstack/react-start";
import { SOCIAL } from "./config";

export type SpotifyNow = {
  playing: boolean;
  track?: string;
  artist?: string;
  album?: string;
  albumArt?: string;
  url?: string;
  progressMs?: number;
  durationMs?: number;
  profileUrl: string;
  error?: string;
};

async function getAccessToken(): Promise<string> {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  const refresh = process.env.SPOTIFY_REFRESH_TOKEN;
  if (!id || !secret || !refresh) throw new Error("Spotify env vars missing");
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh }),
  });
  if (!res.ok) throw new Error(`Spotify token ${res.status}: ${await res.text()}`);
  const json = await res.json();
  return json.access_token;
}

export const getSpotifyNow = createServerFn({ method: "GET" }).handler(
  async (): Promise<SpotifyNow> => {
    const profileUrl = `https://open.spotify.com/user/${SOCIAL.spotifyUserId}`;
    try {
      const token = await getAccessToken();
      const res = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 204) {
        // Fall back to most recently played
        const recent = await fetch(
          "https://api.spotify.com/v1/me/player/recently-played?limit=1",
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (!recent.ok) return { playing: false, profileUrl };
        const rj = await recent.json();
        const t = rj?.items?.[0]?.track;
        if (!t) return { playing: false, profileUrl };
        return {
          playing: false,
          track: t.name,
          artist: t.artists?.map((a: any) => a.name).join(", "),
          album: t.album?.name,
          albumArt: t.album?.images?.[0]?.url,
          url: t.external_urls?.spotify,
          durationMs: t.duration_ms,
          profileUrl,
        };
      }
      if (!res.ok) throw new Error(`Spotify ${res.status}`);
      const data = await res.json();
      const t = data?.item;
      if (!t) return { playing: false, profileUrl };
      return {
        playing: Boolean(data.is_playing),
        track: t.name,
        artist: t.artists?.map((a: any) => a.name).join(", "),
        album: t.album?.name,
        albumArt: t.album?.images?.[0]?.url,
        url: t.external_urls?.spotify,
        progressMs: data.progress_ms,
        durationMs: t.duration_ms,
        profileUrl,
      };
    } catch (e) {
      return { playing: false, profileUrl, error: (e as Error).message };
    }
  },
);
