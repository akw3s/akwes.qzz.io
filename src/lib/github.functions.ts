import { createServerFn } from "@tanstack/react-start";
import { SOCIAL } from "./config";

export type GHRepo = {
  name: string;
  description: string | null;
  url: string;
  stars: number;
  language: string | null;
  updatedAt: string;
  homepage: string | null;
};

export const getGitHubRepos = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ repos: GHRepo[]; error?: string }> => {
    try {
      const headers: Record<string, string> = {
        Accept: "application/vnd.github+json",
        "User-Agent": "akwes-portfolio",
      };
      if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
      const res = await fetch(
        `https://api.github.com/users/${SOCIAL.githubUser}/repos?sort=updated&per_page=30`,
        { headers },
      );
      if (!res.ok) throw new Error(`GitHub ${res.status}`);
      const all = (await res.json()) as any[];
      const repos = all
        .filter((r) => !r.fork && !r.archived)
        .sort((a, b) => b.stargazers_count - a.stargazers_count || +new Date(b.updated_at) - +new Date(a.updated_at))
        .slice(0, 9)
        .map((r) => ({
          name: r.name,
          description: r.description,
          url: r.html_url,
          stars: r.stargazers_count,
          language: r.language,
          updatedAt: r.updated_at,
          homepage: r.homepage,
        }));
      return { repos };
    } catch (e) {
      return { repos: [], error: (e as Error).message };
    }
  },
);
