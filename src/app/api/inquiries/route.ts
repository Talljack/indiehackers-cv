import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const InquirySchema = z.object({
  profileUsername: z.string().min(1).max(64),
  senderName: z.string().min(2).max(80),
  senderEmail: z.string().email().max(120),
  intent: z.enum(["hire", "acquire", "sponsor", "collab"]),
  budget: z.string().max(60).optional(),
  message: z.string().min(10).max(1500),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = InquirySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Please provide your name, a valid email, and a short message (at least 10 characters).",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const record = {
      id: `inq-${Date.now()}`,
      profile_username: d.profileUsername.toLowerCase(),
      sender_name: d.senderName.trim(),
      sender_email: d.senderEmail.trim(),
      intent: d.intent,
      budget: d.budget?.trim() || null,
      message: d.message.trim(),
      created_at: new Date().toISOString(),
    };

    let storedIn: "supabase" | "local" = "local";
    const supabase = await createServerSupabase();
    if (supabase) {
      const { error } = await supabase.from("inquiries").insert({
        profile_username: record.profile_username,
        sender_name: record.sender_name,
        sender_email: record.sender_email,
        intent: record.intent,
        budget: record.budget,
        message: record.message,
      });
      if (!error) storedIn = "supabase";
    }

    try {
      const dataDir = path.join(process.cwd(), "data");
      const filePath = path.join(dataDir, "inquiries.json");
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const existing = fs.existsSync(filePath)
        ? JSON.parse(fs.readFileSync(filePath, "utf8"))
        : [];
      const list = Array.isArray(existing) ? existing : [];
      list.unshift(record);
      fs.writeFileSync(filePath, JSON.stringify(list.slice(0, 200), null, 2));
    } catch {
      // Read-only FS on serverless; ignore
    }

    return NextResponse.json({
      ok: true,
      storedIn,
      inquiryId: record.id,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to send inquiry right now." },
      { status: 500 }
    );
  }
}
