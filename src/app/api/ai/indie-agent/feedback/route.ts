import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recordAgentFeedback } from "@/lib/agent-logs";

const feedbackSchema = z.object({
  interactionId: z.string().trim().min(4).max(40),
  rating: z.enum(["up", "down"]),
  reason: z.string().trim().max(160).optional(),
  question: z.string().trim().max(400).optional(),
  answer: z.string().trim().max(600).optional(),
});

export async function POST(req: NextRequest) {
  const parsed = feedbackSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid feedback payload." },
      { status: 400 }
    );
  }

  const res = await recordAgentFeedback({
    interactionId: parsed.data.interactionId,
    rating: parsed.data.rating,
    reason: parsed.data.reason,
    questionFallback: parsed.data.question,
    answerFallback: parsed.data.answer,
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: "Unable to persist feedback right now." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    matched: res.matched,
    interactionId: parsed.data.interactionId,
    rating: parsed.data.rating,
  });
}
