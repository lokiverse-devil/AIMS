/**
 * AIMS Chatbot — Node.js API Route
 * ─────────────────────────────────
 * Uses the shared fuzzy token-set matcher (Damerau-Levenshtein + branch
 * disambiguation) over chatbotData.json.
 *
 * POST /api/chat
 *
 * Request:  { "message": "string" }
 * Response: { "text": "string", "video_url": "string | null", ... }
 */

import { NextRequest, NextResponse } from "next/server";
import chatbotData from "@/lib/chatbotData.json";
import { matchChatbotFaq } from "@/lib/chatbotMatcher";

interface ChatRequest {
  message: string;
}

const SUPABASE_VIDEO_BASE =
  "https://rvamuonqnsbnqdgpskir.supabase.co/storage/v1/object/public/guide-videos";

const FALLBACK_RESPONSE = {
  text:
    chatbotData.defaultResponse ||
    "I'm sorry, I do not have that information in my available data.",
  video_url: null as string | null,
};

export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json();

    if (
      !body.message ||
      typeof body.message !== "string" ||
      !body.message.trim()
    ) {
      return NextResponse.json(FALLBACK_RESPONSE, { status: 400 });
    }

    const match = matchChatbotFaq(body.message);
    return NextResponse.json({
      text: match.text,
      video_url: match.video ? `${SUPABASE_VIDEO_BASE}/${match.video}` : null,
      videoLabel: match.videoLabel ?? null,
      link: match.link ?? null,
      linkLabel: match.linkLabel ?? null,
    });
  } catch {
    return NextResponse.json(FALLBACK_RESPONSE, { status: 500 });
  }
}
