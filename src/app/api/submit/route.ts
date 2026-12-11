import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { getAdminEmails } from "@/lib/admin";
import {
  sendSubmissionAlertEmail,
  sendSubmissionReceiptEmail,
} from "@/lib/email";
import { slugifyUsername } from "@/lib/utils";

const SubmitSchema = z.object({
  makerName: z.string().min(2).max(80),
  username: z.string().min(2).max(40),
  website: z.string().max(240).optional(),
  xHandle: z.string().max(60).optional(),
  githubHandle: z.string().max(60).optional(),
  mrrEstimate: z.string().max(60).optional(),
  storyPitch: z.string().min(10).max(1500),
  submittedBy: z.string().max(80).optional(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = SubmitSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Please fill in the maker's name, handle, and a brief story pitch (at least 10 characters).",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const cleanUsername = slugifyUsername(d.username) || slugifyUsername(d.makerName);
    const record = {
      id: `sub-${Date.now()}`,
      maker_name: d.makerName.trim(),
      username: cleanUsername,
      website: d.website?.trim() || null,
      x_handle: d.xHandle?.trim().replace(/^@/, "") || null,
      github_handle: d.githubHandle?.trim().replace(/^@/, "") || null,
      mrr_estimate: d.mrrEstimate?.trim() || null,
      story_pitch: d.storyPitch.trim(),
      submitted_by: d.submittedBy?.trim() || null,
      status: "pending",
      created_at: new Date().toISOString(),
    };

    let storedIn: "supabase" | "local" = "local";

    const supabase = await createServerSupabase();
    if (supabase) {
      const { error } = await supabase.from("submissions").insert({
        maker_name: record.maker_name,
        username: record.username,
        website: record.website,
        x_handle: record.x_handle,
        github_handle: record.github_handle,
        mrr_estimate: record.mrr_estimate,
        story_pitch: record.story_pitch,
        submitted_by: record.submitted_by,
      });
      if (!error) {
        storedIn = "supabase";
      }
    }

    // Also persist locally when filesystem is writable (dev / self-hosted)
    try {
      const dataDir = path.join(process.cwd(), "data");
      const filePath = path.join(dataDir, "community-submissions.json");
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
      // Read-only filesystem in serverless environments; ignore if already saved to Supabase
    }

    // Send Resend alerts: instant admin notification + submitter confirmation (if email provided)
    const adminAlert = await sendSubmissionAlertEmail({
      adminEmails: getAdminEmails(),
      makerName: record.maker_name,
      username: record.username,
      website: record.website,
      mrrEstimate: record.mrr_estimate,
      storyPitch: record.story_pitch,
      submittedBy: record.submitted_by,
    }).catch(() => ({ sent: false }));

    if (record.submitted_by && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.submitted_by)) {
      await sendSubmissionReceiptEmail({
        email: record.submitted_by,
        makerName: record.maker_name,
        username: record.username,
      }).catch(() => {});
    }

    return NextResponse.json({
      ok: true,
      storedIn,
      adminNotified: adminAlert.sent,
      submission: record,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process submission right now." },
      { status: 500 }
    );
  }
}
