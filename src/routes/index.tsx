import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { Suspense, useEffect, useState } from "react";
import { ArrowUpRight, Github, Play, Radio, Star, Twitch, Youtube } from "lucide-react";
import { getTwitchStatus, type TwitchStatus } from "@/lib/twitch.functions";
import { getYouTubeStatus, type YTStatus } from "@/lib/youtube.functions";
import { getSpotifyNow, type SpotifyNow } from "@/lib/spotify.functions";
import { getGitHubRepos, type GHRepo } from "@/lib/github.functions";
import { SOCIAL } from "@/lib/config";
import { ThemeToggle } from "@/components/ThemeToggle";

const twitchQ = queryOptions({
  queryKey: ["twitch"],
  queryFn: () => getTwitchStatus(),
  refetchInterval: 60_000,
});
const ytQ = queryOptions({
  queryKey: ["youtube"],
  queryFn: () => getYouTubeStatus(),
  refetchInterval: 120_000,
});
const spotifyQ = queryOptions({
  queryKey: ["spotify"],
  queryFn: () => getSpotifyNow(),
  refetchInterval: 20_000,
});
const ghQ = queryOptions({
  queryKey: ["github"],
  queryFn: () => getGitHubRepos(),
  staleTime: 5 * 60_000,
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `${SOCIAL.name} — portfolio` },
      { name: "description", content: `${SOCIAL.name}'s portfolio. Live status on YouTube & Twitch, currently playing on Spotify, recent videos and projects.` },
      { property: "og:title", content: `${SOCIAL.name} — portfolio` },
      { property: "og:description", content: `Live on YouTube & Twitch, currently playing on Spotify, recent videos and projects.` },
    ],
  }),
  loader: ({ context }) => {
    context.queryClient.prefetchQuery(twitchQ);
    context.queryClient.prefetchQuery(ytQ);
    context.queryClient.prefetchQuery(spotifyQ);
    context.queryClient.prefetchQuery(ghQ);
  },
  component: Index,
});

function Index() {
  return (
    <main className="min-h-screen">
      <Nav />
      <Hero />
      <NowPlayingSection />
      <VideosSection />
      <ProjectsSection />
      <Footer />
    </main>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <a href="#" className="font-mono text-sm font-medium tracking-tight">
          {SOCIAL.name}<span className="text-muted-foreground">.dev</span>
        </a>
        <nav className="flex items-center gap-6 font-mono text-xs uppercase tracking-widest text-muted-foreground">
          <a href="#now" className="hover:text-foreground transition-colors">Now</a>
          <a href="#videos" className="hover:text-foreground transition-colors">Videos</a>
          <a href="#projects" className="hover:text-foreground transition-colors">Projects</a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="border-b border-border">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 md:grid-cols-[1.4fr_1fr] md:py-28">
        <div className="flex flex-col justify-between gap-10">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
            01 — Index
          </p>
          <h1 className="text-balance text-5xl font-bold leading-[0.95] tracking-tight md:text-7xl">
            {SOCIAL.name}.
            <br />
            <span className="text-muted-foreground">{SOCIAL.tagline}</span>
          </h1>
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <a href={`https://youtube.com/@${SOCIAL.youtubeHandle}`} target="_blank" rel="noreferrer"
              className="group inline-flex items-center gap-2 border border-border px-3 py-2 hover:bg-foreground hover:text-background transition-colors">
              <Youtube className="h-3.5 w-3.5" /> @{SOCIAL.youtubeHandle}
              <ArrowUpRight className="h-3 w-3 opacity-50 group-hover:opacity-100" />
            </a>
            <a href={`https://twitch.tv/${SOCIAL.twitchLogin}`} target="_blank" rel="noreferrer"
              className="group inline-flex items-center gap-2 border border-border px-3 py-2 hover:bg-foreground hover:text-background transition-colors">
              <Twitch className="h-3.5 w-3.5" /> {SOCIAL.twitchLogin}
              <ArrowUpRight className="h-3 w-3 opacity-50 group-hover:opacity-100" />
            </a>
            <a href={`https://github.com/${SOCIAL.githubUser}`} target="_blank" rel="noreferrer"
              className="group inline-flex items-center gap-2 border border-border px-3 py-2 hover:bg-foreground hover:text-background transition-colors">
              <Github className="h-3.5 w-3.5" /> {SOCIAL.githubUser}
              <ArrowUpRight className="h-3 w-3 opacity-50 group-hover:opacity-100" />
            </a>
          </div>
        </div>

        <Suspense fallback={<LiveSkeleton />}>
          <LivePanel />
        </Suspense>
      </div>
    </section>
  );
}

function LiveSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-32 animate-pulse border border-border bg-muted" />
      <div className="h-32 animate-pulse border border-border bg-muted" />
    </div>
  );
}

function LivePanel() {
  const { data: twitch } = useSuspenseQuery(twitchQ);
  const { data: yt } = useSuspenseQuery(ytQ);
  return (
    <div className="flex flex-col gap-3">
      <LiveCard
        platform="Twitch"
        icon={<Twitch className="h-4 w-4" />}
        status={twitch}
        live={twitch.live}
        title={twitch.title}
        meta={twitch.live ? `${twitch.game ?? ""} · ${twitch.viewers ?? 0} viewers` : "Offline"}
        url={twitch.url}
        thumb={twitch.thumbnail}
      />
      <LiveCard
        platform="YouTube"
        icon={<Youtube className="h-4 w-4" />}
        status={yt}
        live={yt.live}
        title={yt.title}
        meta={yt.live ? "Streaming now" : "Offline"}
        url={yt.url}
      />
    </div>
  );
}

function LiveCard({
  platform, icon, live, title, meta, url, thumb,
}: {
  platform: string; icon: React.ReactNode; live: boolean; status: any;
  title?: string; meta: string; url: string; thumb?: string;
}) {
  return (
    <a href={url} target="_blank" rel="noreferrer"
      className="group relative block border border-border bg-card p-5 transition-all hover:border-foreground">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            {icon}
            <span>{platform}</span>
            <span className="mx-1">·</span>
            {live ? (
              <span className="flex items-center gap-1.5 text-live">
                <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-live" />
                LIVE
              </span>
            ) : (
              <span>Offline</span>
            )}
          </div>
          <div className="font-medium tracking-tight text-foreground">
            {live && title ? title : `Not streaming right now`}
          </div>
          <div className="font-mono text-xs text-muted-foreground truncate">{meta}</div>
        </div>
        {thumb && live && (
          <img src={thumb} alt="" className="hidden h-16 w-28 border border-border object-cover sm:block" />
        )}
        <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
      </div>
    </a>
  );
}

function NowPlayingSection() {
  return (
    <section id="now" className="border-b border-border">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <SectionHeader number="02" label="Now playing" title="What's in my ears." />
        <Suspense fallback={<div className="h-40 animate-pulse border border-border bg-muted" />}>
          <NowPlayingCard />
        </Suspense>
      </div>
    </section>
  );
}

function NowPlayingCard() {
  const { data } = useSuspenseQuery(spotifyQ);
  const hasTrack = Boolean(data.track);
  const [progress, setProgress] = useState(data.progressMs ?? 0);

  useEffect(() => {
    setProgress(data.progressMs ?? 0);
    if (!data.playing || !data.durationMs) return;
    const id = setInterval(() => setProgress((p) => Math.min(p + 1000, data.durationMs!)), 1000);
    return () => clearInterval(id);
  }, [data]);

  if (!hasTrack) {
    return (
      <div className="border border-border bg-card p-8 font-mono text-sm text-muted-foreground">
        {data.error ? "Spotify not connected yet." : "Nothing playing right now."}
      </div>
    );
  }

  const pct = data.durationMs ? (progress / data.durationMs) * 100 : 0;

  return (
    <a href={data.url ?? data.profileUrl} target="_blank" rel="noreferrer"
      className="group block border border-border bg-card p-6 transition-colors hover:border-foreground">
      <div className="flex items-center gap-6">
        {data.albumArt && (
          <img src={data.albumArt} alt={data.album ?? ""}
            className="h-24 w-24 shrink-0 border border-border object-cover md:h-32 md:w-32" />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            {data.playing ? (
              <>
                <span className="flex items-end gap-0.5 h-3">
                  <span className="eq-bar w-0.5 h-full bg-spotify" />
                  <span className="eq-bar w-0.5 h-full bg-spotify" />
                  <span className="eq-bar w-0.5 h-full bg-spotify" />
                  <span className="eq-bar w-0.5 h-full bg-spotify" />
                </span>
                <span className="text-spotify">Now playing</span>
              </>
            ) : (
              <span>Last played</span>
            )}
          </div>
          <div className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">{data.track}</div>
          <div className="font-mono text-sm text-muted-foreground truncate">
            {data.artist} {data.album && <>· <span className="opacity-70">{data.album}</span></>}
          </div>
          {data.durationMs && (
            <div className="mt-2 h-0.5 w-full bg-border">
              <div className="h-full bg-foreground transition-all duration-1000 ease-linear" style={{ width: `${pct}%` }} />
            </div>
          )}
        </div>
        <ArrowUpRight className="hidden h-5 w-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground md:block" />
      </div>
    </a>
  );
}

function VideosSection() {
  return (
    <section id="videos" className="border-b border-border">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <SectionHeader number="03" label="Recent videos" title="From the channel." />
        <Suspense fallback={<VideosSkeleton />}>
          <VideosGrid />
        </Suspense>
      </div>
    </section>
  );
}
function VideosSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="aspect-video animate-pulse border border-border bg-muted" />
      ))}
    </div>
  );
}
function VideosGrid() {
  const { data } = useSuspenseQuery(ytQ);
  if (!data.videos.length) {
    return <div className="border border-border p-8 font-mono text-sm text-muted-foreground">
      {data.error ? "YouTube API not configured." : "No videos yet."}
    </div>;
  }
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {data.videos.map((v) => (
        <a key={v.id} href={v.url} target="_blank" rel="noreferrer" className="group flex flex-col gap-3">
          <div className="relative aspect-video overflow-hidden border border-border bg-muted">
            <img src={v.thumbnail} alt={v.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 flex items-center justify-center bg-foreground/0 transition-colors group-hover:bg-foreground/30">
              <Play className="h-10 w-10 text-background opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          </div>
          <div className="space-y-1">
            <h3 className="line-clamp-2 text-sm font-medium leading-snug tracking-tight">{v.title}</h3>
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              {new Date(v.publishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </p>
          </div>
        </a>
      ))}
    </div>
  );
}

function ProjectsSection() {
  return (
    <section id="projects" className="border-b border-border">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <SectionHeader number="04" label="Projects" title="Things I'm building." />
        <Suspense fallback={<VideosSkeleton />}>
          <ProjectsGrid />
        </Suspense>
      </div>
    </section>
  );
}
function ProjectsGrid() {
  const { data } = useSuspenseQuery(ghQ);
  if (!data.repos.length) {
    return <div className="border border-border p-8 font-mono text-sm text-muted-foreground">
      {data.error ?? "No public repos."}
    </div>;
  }
  return (
    <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-3 border border-border">
      {data.repos.map((r: GHRepo) => (
        <a key={r.name} href={r.url} target="_blank" rel="noreferrer"
          className="group flex flex-col justify-between gap-6 bg-card p-6 transition-colors hover:bg-foreground hover:text-background min-h-44">
          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground group-hover:text-background/60">
              <span>{r.language ?? "—"}</span>
              <span className="flex items-center gap-1"><Star className="h-3 w-3" />{r.stars}</span>
            </div>
            <h3 className="text-lg font-semibold tracking-tight">{r.name}</h3>
            {r.description && (
              <p className="text-sm text-muted-foreground group-hover:text-background/70 line-clamp-3">{r.description}</p>
            )}
          </div>
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground group-hover:text-background/60">
            <span>updated {new Date(r.updatedAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </div>
        </a>
      ))}
    </div>
  );
}

function SectionHeader({ number, label, title }: { number: string; label: string; title: string }) {
  return (
    <div className="mb-10 flex flex-col gap-2">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
        {number} — {label}
      </p>
      <h2 className="text-balance text-3xl font-bold tracking-tight md:text-4xl">{title}</h2>
    </div>
  );
}

function Footer() {
  return (
    <footer className="mx-auto max-w-6xl px-6 py-10 font-mono text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-4">
      <p>© {new Date().getFullYear()} {SOCIAL.name}.</p>
      <p className="flex items-center gap-2">
        <Radio className="h-3 w-3" /> live data · refreshes automatically
      </p>
    </footer>
  );
}
