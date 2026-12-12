import { NextResponse } from "next/server";
import { z } from "zod";
import { readPrivateJson, writePrivateJson } from "@/lib/app-store";

interface DealAlertSubscriber {
  email: string;
  budget: string;
  categories: string[];
  createdAt: string;
}

interface DealAlertStore {
  subscribers: DealAlertSubscriber[];
}

const STORE_PATH = "market/deal-alerts.json";

const SubscribeSchema = z.object({
  email: z.string().email().max(160),
  budget: z.string().min(1).max(60),
  categories: z.array(z.string().max(40)).max(6).default(["SaaS"]),
});

export async function GET() {
  const store = await readPrivateJson<DealAlertStore>(STORE_PATH, {
    subscribers: [],
  });
  return NextResponse.json({
    subscriberCount: store.subscribers.length,
  });
}

export async function POST(request: Request) {
  try {
    const parsed = SubscribeSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and select a budget tier." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const store = await readPrivateJson<DealAlertStore>(STORE_PATH, {
      subscribers: [],
    });

    const existingIdx = store.subscribers.findIndex(
      (s) => s.email.toLowerCase() === email
    );
    const entry: DealAlertSubscriber = {
      email,
      budget: parsed.data.budget.trim(),
      categories: parsed.data.categories.length > 0 ? parsed.data.categories : ["SaaS"],
      createdAt: new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      store.subscribers[existingIdx] = entry;
    } else {
      store.subscribers.unshift(entry);
    }

    await writePrivateJson(STORE_PATH, {
      subscribers: store.subscribers.slice(0, 1000),
    });

    return NextResponse.json({
      ok: true,
      subscriberCount: store.subscribers.length,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to subscribe to deal alerts right now." },
      { status: 500 }
    );
  }
}
