import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { getServiceSupabase } from "@/lib/billing";
import { sendMakerInquiryAlertEmail } from "@/lib/email";

const InquirySchema = z.object({
  profileUsername: z.string().min(1).max(64),
  senderName: z.string().min(2).max(80),
  senderEmail: z.string().email().max(120),
  intent: z.enum(["hire", "acquire", "sponsor", "collab"]),
  budget: z.string().max(60).optional(),
  message: z.string().min(10).max(1500),
  productName: z.string().max(100).optional(),
  ndaAccepted: z.boolean().optional(),
  buyerSocial: z.string().max(200).optional(),
  fundingType: z.enum(["bootstrapped", "fund", "company"]).optional(),
});

const PatchInquirySchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "replied", "archived"]),
});

export async function GET() {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      return NextResponse.json({
        configured: false,
        inquiries: [],
      });
    }

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("username")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (!profile?.username) {
      return NextResponse.json({
        configured: true,
        username: null,
        inquiries: [],
      });
    }

    const { data, error } = await supabase
      .from("inquiries")
      .select(
        "id, profile_username, sender_name, sender_email, intent, budget, message, product_name, nda_accepted, buyer_social, funding_type, status, created_at"
      )
      .ilike("profile_username", profile.username)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      configured: true,
      username: profile.username,
      inquiries: data ?? [],
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load inquiries right now." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase not configured." },
        { status: 503 }
      );
    }

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = PatchInquirySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
    }

    const { error } = await supabase
      .from("inquiries")
      .update({ status: parsed.data.status })
      .eq("id", parsed.data.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to update inquiry status." },
      { status: 500 }
    );
  }
}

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
      product_name: d.productName?.trim() || null,
      nda_accepted: Boolean(d.ndaAccepted),
      buyer_social: d.buyerSocial?.trim() || null,
      funding_type: d.fundingType || null,
      status: "new",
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
        product_name: record.product_name,
        nda_accepted: record.nda_accepted,
        buyer_social: record.buyer_social,
        funding_type: record.funding_type,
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

    // Notify the maker immediately via Resend if they have a claimed profile email
    let makerNotified = false;
    let isClaimedProfile = false;
    try {
      const admin = getServiceSupabase();
      if (admin) {
        const { data: profileRow } = await admin
          .from("profiles")
          .select("user_id, username")
          .ilike("username", record.profile_username)
          .maybeSingle();

        if (profileRow?.user_id) {
          isClaimedProfile = true;
          const { data: authUser } = await admin.auth.admin.getUserById(
            profileRow.user_id
          );
          const makerEmail = authUser?.user?.email;
          if (makerEmail) {
            const res = await sendMakerInquiryAlertEmail({
              makerEmail,
              makerUsername: profileRow.username || record.profile_username,
              senderName: record.sender_name,
              senderEmail: record.sender_email,
              intent: record.intent,
              budget: record.budget,
              productName: record.product_name,
              ndaAccepted: record.nda_accepted,
              message: record.message,
            });
            makerNotified = res.sent;
          }
        }
      }
    } catch {
      // Non-blocking email alert
    }

    return NextResponse.json({
      ok: true,
      storedIn,
      isClaimedProfile,
      makerNotified,
      inquiryId: record.id,
      notice: isClaimedProfile
        ? undefined
        : "This curated founder hasn't claimed their page yet. We've queued your inquiry and will invite them to claim & reply.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to send inquiry right now." },
      { status: 500 }
    );
  }
}
