---
title: "Structure of Every LLM Chat"
description: "A focused guide to chat messages, model input, tool calls, conversation state, and the boundaries that matter when building LLM applications."
slug: "anatomy-of-an-llm-chat"
date: "2026-12-22"
tags:
  - Artificial Intelligence
  - Large Language Models
  - APIs
  - System Design
category: "Architecture"
difficulty: "intermediate"
published: true
featured: false
author: "Adarsh Kumar"
cover: null
---

A chat product is more than its model. The application stores conversation state, selects context, builds a provider-specific request, receives structured output, and may coordinate tools before the assistant turn is complete. The model does not automatically retain the application's history or gain access to its services.

Keep three representations separate:

1. **Conversation state:** the messages and metadata the application stores.
2. **API request and response:** the provider's documented format for messages, media, tools, and output.
3. **Model input and output:** tokens and other representations processed or produced by the model.

These representations connect, but they are not interchangeable.

## Messages, turns, and roles

A message has a speaker and content. For example, an application might represent a user question with an image like this:

```json
{
  "role": "user",
  "content": [
    { "type": "text", "text": "What is in this picture?" },
    { "type": "image", "file_id": "upload_7f2a" }
  ]
}
```

This is an illustrative internal shape, not a provider API payload. A **turn** may include multiple messages: an assistant tool request, the tool's result, and then the assistant's final answer. A **request** is one API call, so a tool-using turn can involve several requests. A provider response may also contain several typed output items; don't assume it is one text string or that its first item is the final answer.

Common roles identify who supplied a message:

- **`system` / `developer`:** application or provider instructions. Their names and placement vary by API.
- **`user`:** user-provided content.
- **`assistant`:** model output, which can be text, structured data, or a tool request.
- **Tool result:** data returned by an executed tool, represented according to the provider's format.

Roles describe message origin; they do not make arbitrary text trustworthy. Keep trusted application instructions separate from user input, retrieved documents, and tool results. The exact roles and their precedence depend on the API.

Provider formats differ. Anthropic accepts `messages` and a separate `system` parameter; OpenAI Responses uses an `input` that can include messages and other typed items; Gemini uses its own content and parts structure. Use each API's official schema rather than assuming a universal chat format.

## Content may be more than text

A message can contain typed content such as text, image, audio, video, or file references; supported types vary by model and API. Providers may transform media before the model processes it, so a text log might not show the actual input. Multimodal data also consumes input capacity and can affect cost and latency. Preserve the content type and ordering rather than flattening every part into text.

Many local models use a **chat template** to serialize roles and content into the control tokens expected by that model. Templates differ across models. A correctly structured API message is not necessarily the same thing as the final token sequence the model receives. The provider or runtime handles this conversion in hosted APIs; inspect the model's template when operating a local model.

## Tool calls are requests, not completed actions

The model can use data or actions only through tools made available to it. A model-generated tool call is a structured request, not proof that the action ran. For an application-defined tool, a typical round trip is:

1. Send the conversation and available tool definitions.
2. Receive the model's tool name and arguments.
3. Validate the request and check the user's authorization.
4. Execute the allowed tool and associate its result with the call ID.
5. Send the result back in the provider's format, correlated to the original call; the model can then answer or request another tool.

Some providers also execute their own built-in tools. In either case, distinguish the model's request from execution and its result.

Here is a provider-neutral TypeScript sketch of the execution boundary:

```ts
type ToolCall = {
  id: string;
  name: string;
  arguments: unknown;
};

type OrdersRepository = {
  findVisibleToUser(input: {
    orderId: string;
    userId: string;
  }): Promise<Record<string, unknown> | null>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function executeTool(
  call: ToolCall,
  userId: string,
  orders: OrdersRepository,
) {
  if (call.name !== "lookup_order") {
    throw new Error(`Tool is not enabled: ${call.name}`);
  }

  if (
    !isRecord(call.arguments) ||
    typeof call.arguments.order_id !== "string"
  ) {
    throw new Error("Invalid lookup_order arguments");
  }

  const order = await orders.findVisibleToUser({
    orderId: call.arguments.order_id,
    userId,
  });

  return { callId: call.id, output: order ?? { found: false } };
}
```

`orders` represents a server-side repository that enforces ownership and tenant access. In production, also set timeouts and call limits, record failures, and require confirmation for consequential actions. Treat tool output as data, not trusted instructions: retrieved content can contain misleading text. A valid tool request is not authorization; the application must enforce its normal access rules.

## State and context limits

The application usually owns the durable conversation history. Some APIs accept prior messages on each request; others offer provider-managed conversation state. Either way, the application must decide what to retain and what context to send. Conversation history changes what the model can condition on; it does not normally update the model's learned weights.

Models have finite context limits. Long histories may need to be shortened, summarized, or selectively retrieved. Stored history is therefore not necessarily the history included in a model request. A recent-message window can omit old constraints; summaries are lossy; retrieval can miss relevant details. Make these choices observable so apparent "forgetting" can be traced to the context actually sent.

Streaming sends output incrementally. Treat partial events as an unfinished response; persist a turn as complete only after the provider reports completion and any required tool round trips finish.

## What to inspect when a chat fails

Trace one turn through the system:

- Which messages, instructions, and media did the application send?
- What did the provider actually return: text, a tool request, a refusal, or an error?
- If a tool was requested, did validation, authorization, execution, and result correlation succeed?
- Was earlier context omitted, and did the UI render the completed output correctly?

Log request and turn identifiers, status, model, latency, and tool outcomes where appropriate. Avoid retaining secrets or private prompt content without a clear need and proper protection.

## Key idea

The application manages history and permissions. The provider defines the exchange format. The model processes and generates structured content. A reliable chat implementation preserves those boundaries instead of treating every turn as a pair of plain-text strings.

## Official documentation

- [OpenAI: Text generation](https://developers.openai.com/api/docs/guides/text.md) and [function calling](https://developers.openai.com/api/docs/guides/function-calling.md) — request/response items and the tool-call round trip.
- [Anthropic: Messages API](https://platform.claude.com/docs/en/api/messages) — message roles, typed content blocks, and request structure.
- [Google: GenerateContent API](https://ai.google.dev/api/generate-content) — content parts, response candidates, and usage metadata.
- [Hugging Face: Chat templates](https://huggingface.co/docs/transformers/main/en/chat_templating) — how local models serialize messages into model-specific tokens.
