import { readPrivateJson, writePrivateJson } from "@/lib/app-store";

export interface ShipFeedPost {
  id: string;
  username: string;
  name: string;
  weekLabel: string;
  mrrCurrent: number;
  mrrDelta: number;
  commitsCount: number;
  activeRepos: string[];
  verified: boolean;
  highlight: string;
  postX?: string;
  streakWeeks: number;
  kudosCount: number;
  createdAt: string;
}

interface ShipFeedStore {
  posts: ShipFeedPost[];
  kudosByPost: Record<string, string[]>;
}

const FEED_PATH = "community/ship-feed.json";

function parseWeekNumber(weekLabel: string): number | null {
  const m = /^(\d{4})-W(\d{2})$/.exec(weekLabel.trim());
  if (!m) return null;
  return Number(m[1]) * 53 + Number(m[2]);
}

export function computeStreakForUser(
  posts: ShipFeedPost[],
  username: string
): number {
  const target = username.trim().toLowerCase();
  const weekNums = Array.from(
    new Set(
      posts
        .filter((p) => p.username.toLowerCase() === target)
        .map((p) => parseWeekNumber(p.weekLabel))
        .filter((n): n is number => n !== null)
    )
  ).sort((a, b) => b - a);

  if (weekNums.length === 0) return 0;
  let streak = 1;
  for (let i = 1; i < weekNums.length; i++) {
    if (weekNums[i - 1] - weekNums[i] <= 1) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export async function getShipFeed(username?: string) {
  const store = await readPrivateJson<ShipFeedStore>(FEED_PATH, {
    posts: [],
    kudosByPost: {},
  });

  const sorted = [...store.posts].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  if (username) {
    const clean = username.trim().toLowerCase();
    const userPosts = sorted.filter((p) => p.username.toLowerCase() === clean);
    return {
      posts: userPosts,
      streakWeeks: computeStreakForUser(sorted, clean),
      totalCount: userPosts.length,
    };
  }

  return {
    posts: sorted.slice(0, 40),
    streakWeeks: 0,
    totalCount: sorted.length,
  };
}

export async function publishShipFeedPost(input: {
  username: string;
  name: string;
  weekLabel: string;
  mrrCurrent: number;
  mrrDelta: number;
  commitsCount: number;
  activeRepos: string[];
  verified: boolean;
  highlight: string;
  postX?: string;
}): Promise<{ post: ShipFeedPost; streakWeeks: number }> {
  const store = await readPrivateJson<ShipFeedStore>(FEED_PATH, {
    posts: [],
    kudosByPost: {},
  });

  const cleanUser = input.username.trim().toLowerCase();
  const existingIdx = store.posts.findIndex(
    (p) =>
      p.username.toLowerCase() === cleanUser && p.weekLabel === input.weekLabel
  );

  const existingId =
    existingIdx >= 0 ? store.posts[existingIdx].id : `ship-${Date.now()}`;
  const existingKudos =
    existingIdx >= 0 ? store.posts[existingIdx].kudosCount : 0;

  const tempPost: ShipFeedPost = {
    id: existingId,
    username: cleanUser,
    name: input.name,
    weekLabel: input.weekLabel,
    mrrCurrent: input.mrrCurrent,
    mrrDelta: input.mrrDelta,
    commitsCount: input.commitsCount,
    activeRepos: input.activeRepos.slice(0, 4),
    verified: input.verified,
    highlight: input.highlight.slice(0, 220),
    postX: input.postX,
    streakWeeks: 1,
    kudosCount: existingKudos,
    createdAt: new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    store.posts[existingIdx] = tempPost;
  } else {
    store.posts.unshift(tempPost);
  }

  const streakWeeks = computeStreakForUser(store.posts, cleanUser);
  tempPost.streakWeeks = streakWeeks;
  if (existingIdx >= 0) {
    store.posts[existingIdx] = tempPost;
  } else {
    store.posts[0] = tempPost;
  }

  await writePrivateJson(FEED_PATH, {
    posts: store.posts.slice(0, 200),
    kudosByPost: store.kudosByPost,
  });

  return { post: tempPost, streakWeeks };
}

export async function giveShipPostKudos(
  postId: string,
  voterKey: string
): Promise<{ kudosCount: number; alreadyVoted: boolean } | null> {
  const store = await readPrivateJson<ShipFeedStore>(FEED_PATH, {
    posts: [],
    kudosByPost: {},
  });

  const idx = store.posts.findIndex((p) => p.id === postId);
  if (idx < 0) return null;

  const voters = store.kudosByPost[postId] ?? [];
  if (voters.includes(voterKey)) {
    return { kudosCount: store.posts[idx].kudosCount, alreadyVoted: true };
  }

  voters.push(voterKey);
  store.kudosByPost[postId] = voters.slice(-500);
  store.posts[idx].kudosCount = (store.posts[idx].kudosCount || 0) + 1;

  await writePrivateJson(FEED_PATH, store);
  return { kudosCount: store.posts[idx].kudosCount, alreadyVoted: false };
}
