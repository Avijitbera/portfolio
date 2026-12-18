import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  generateId,
  isTextUIPart,
  stepCountIs,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { NextResponse } from "next/server";
import {
  getCloudflareChatModel,
  isCloudflareAiConfigured,
} from "@/lib/ai/cloudflare";
import { buildPortfolioSystemPrompt } from "@/lib/ai/system-prompt";
import { createPortfolioTools } from "@/lib/ai/tools";
import { verifyOwnerFromRequest } from "@/lib/auth";
import { getPortfolioData } from "@/lib/portfolio-queries";
import {
  checkRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";

export const maxDuration = 60;

function extractLastUserText(messages: UIMessage[]): string {
  const last = messages.at(-1);
  if (!last || last.role !== "user") return "";
  return last.parts
    .filter(isTextUIPart)
    .map((p) => p.text)
    .join(" ")
    .trim();
}

function isLoginIntent(text: string): boolean {
  return /^(?:(?:enable|activate|enter|open|start|turn on|switch to)\s+)?(?:super\s*user(?:\s+mode)?|admin(?:\s+mode)?|owner(?:\s+mode)?|\/?login|log\s*in|sign\s*in)(?:\s+(?:please|now|for me))?[.!?]*$/i.test(
    text,
  );
}

function isLogoutIntent(text: string): boolean {
  return /^(?:\/?(?:logout|log\s*out|sign\s*out)|(?:exit|leave|disable|lock)\s+(?:super\s*user(?:\s+mode)?|admin(?:\s+mode)?|owner(?:\s+mode)?))[.!?]*$/i.test(
    text,
  );
}

function streamDirectToolResponse({
  toolName,
  output,
  text,
}: {
  toolName: "requestOwnerLogin" | "logoutOwner";
  output: unknown;
  text: string;
}) {
  const toolCallId = `call_${generateId()}`;
  const textId = `txt_${generateId()}`;

  const stream = createUIMessageStream({
    execute: ({ writer }) => {
      writer.write({
        type: "tool-input-available",
        toolCallId,
        toolName,
        input: {},
      });
      writer.write({
        type: "tool-output-available",
        toolCallId,
        output,
      });
      writer.write({ type: "text-start", id: textId });
      writer.write({ type: "text-delta", id: textId, delta: text });
      writer.write({ type: "text-end", id: textId });
    },
  });

  return createUIMessageStreamResponse({ stream });
}

function formatCloudflareError(err: unknown): string {
  const message =
    err instanceof Error
      ? err.message
      : "Assistant failed while generating a response.";

  if (/unauthoriz|authentication error|401/i.test(message)) {
    return "Cloudflare Workers AI returned 401 Unauthorized. Ensure CLOUDFLARE_API_TOKEN has both Account → Workers AI (Read) and Workers AI (Edit) permissions for your CLOUDFLARE_ACCOUNT_ID.";
  }

  if (/type validation|invalid_type|expected string.*received number/i.test(message)) {
    return "Cloudflare AI streaming error (content type validation). This is a known transient issue with the model. Please try your request again.";
  }

  return message;
}

export async function POST(request: Request) {
  let body: { messages?: unknown };
  try {
    body = (await request.json()) as { messages?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json(
      { error: "Messages array is required." },
      { status: 400 },
    );
  }

  const messages = body.messages.slice(-24) as UIMessage[];
  const session = verifyOwnerFromRequest(request);
  const rateLimit = checkRateLimit(request, {
    namespace: session.authenticated ? "chat-owner" : "chat-visitor",
    limit: session.authenticated ? 40 : 15,
    windowMs: 60_000,
  });
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(
      rateLimit,
      "Rate limit exceeded. Please wait a moment before sending another message.",
    );
  }

  const lastUserText = extractLastUserText(messages);

  // Handle explicit Super User login/logout commands directly without an LLM round-trip.
  if (isLoginIntent(lastUserText)) {
    return streamDirectToolResponse({
      toolName: "requestOwnerLogin",
      output: {
        type: "owner_login_required",
        authenticated: session.authenticated,
        reason:
          "Sign in with your owner email and password to unlock Super User Mode for this tab.",
      },
      text: session.authenticated
        ? `Super User Mode is already active for ${session.email}.`
        : "Use the form above to sign in with your owner credentials.",
    });
  }

  if (session.authenticated && isLogoutIntent(lastUserText)) {
    return streamDirectToolResponse({
      toolName: "logoutOwner",
      output: {
        type: "owner_logout_requested",
        ownerEmail: session.email,
        message:
          "Super User Mode has been locked for this tab. Log in again anytime to make edits.",
      },
      text: "Super User Mode is now locked for this browser tab.",
    });
  }

  if (!isCloudflareAiConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloudflare Workers AI is not configured. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in .env.",
      },
      { status: 503 },
    );
  }

  const portfolio = await getPortfolioData();
  const tools = createPortfolioTools({
    authenticated: session.authenticated,
    ownerEmail: session.authenticated ? session.email : undefined,
  });

  const result = streamText({
    model: getCloudflareChatModel(),
    system: buildPortfolioSystemPrompt({
      portfolioName: portfolio.profile.name,
      portfolioTitle: portfolio.profile.title,
      authenticated: session.authenticated,
      ownerEmail: session.authenticated ? session.email : undefined,
    }),
    messages: await convertToModelMessages(messages, { tools }),
    tools,
    stopWhen: stepCountIs(5),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      tools,
      onError: formatCloudflareError,
    }),
  });
}
