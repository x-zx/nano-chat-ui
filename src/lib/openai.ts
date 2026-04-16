import { useSettingsStore } from "@/store/settings";
import type { Message } from "@/store/chat";
import i18n from "@/i18n";

export async function fetchOpenAIChatStream(
  messages: Pick<Message, 'role' | 'message_content' | 'images' | 'attachments'>[],
  onChunk: (text: string, metadata?: { usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number }, model?: string }) => void,
  onDone: () => void,
  onError: (error: Error) => void
) {
  const { api_key, base_url, model_name, system_prompt } = useSettingsStore.getState();

  if (!api_key) {
    onError(new Error(i18n.t("chat.api_key_not_configured")));
    return;
  }

  const formattedMessages = [
    ...(system_prompt ? [{ role: "system", content: system_prompt }] : []),
    ...messages.map((m) => {
      const contentParts: { type: string; text?: string; image_url?: { url: string } }[] = [{ type: "text", text: m.message_content }];
      let hasComplexContent = false;

      // Add content of successfully parsed text attachments to the main text
      if (m.attachments && m.attachments.length > 0) {
        const textAttachments = m.attachments.filter(a => a.is_text);
        if (textAttachments.length > 0) {
          let attachedText = "\n\n--- Attachment Content ---\n";
          textAttachments.forEach(a => {
            attachedText += `\n[File: ${a.name}]\n${a.content}\n`;
          });
          attachedText += "\n--- End of Attachment ---\n";
          contentParts[0].text += attachedText;
        }

        // Fallback: For attachments not successfully parsed as text, send as image or other format to AI
        const fallbackAttachments = m.attachments.filter(a => !a.is_text);
        if (fallbackAttachments.length > 0) {
          hasComplexContent = true;
          fallbackAttachments.forEach(a => {
            contentParts.push({
              type: "image_url", // Use image_url as fallback to send base64
              image_url: { url: a.content },
            });
          });
        }
      }

      if (m.images && m.images.length > 0) {
        hasComplexContent = true;
        m.images.forEach((imgBase64) => {
          contentParts.push({
            type: "image_url",
            image_url: { url: imgBase64 },
          });
        });
      }

      if (hasComplexContent) {
        return {
          role: m.role,
          content: contentParts,
        };
      }

      return {
        role: m.role,
        content: contentParts[0].text,
      };
    }),
  ];

  try {
    const response = await fetch(`${base_url.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${api_key}`,
      },
      body: JSON.stringify({
        model: model_name,
        messages: formattedMessages,
        stream: true,
        stream_options: { include_usage: true },
      }),
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw new Error(errBody.error?.message || `HTTP error! status: ${response.status}`);
    }

    if (!response.body) throw new Error("No response body");

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let done = false;
    let accumulatedText = "";

    while (!done) {
      const { value, done: readerDone } = await reader.read();
      done = readerDone;
      if (value) {
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ") && line !== "data: [DONE]") {
            try {
              const data = JSON.parse(line.slice(6));
              
              const metadata: { usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number }, model?: string } = {};
              if (data.usage) {
                metadata.usage = data.usage;
              }
              if (data.model) {
                metadata.model = data.model;
              }

              const content = data.choices?.[0]?.delta?.content;
              if (content) {
                accumulatedText += content;
              }
              
              if (content !== undefined || Object.keys(metadata).length > 0) {
                onChunk(accumulatedText, Object.keys(metadata).length > 0 ? metadata : undefined);
              }
            } catch {
              // Ignore parsing errors for incomplete chunks
              console.warn("Failed to parse chunk", line);
            }
          }
        }
      }
    }
    onDone();
  } catch (error: unknown) {
    onError(error instanceof Error ? error : new Error(String(error)));
  }
}

export async function fetchOpenAIModels(): Promise<{ id: string; name?: string }[]> {
  const { api_key, base_url } = useSettingsStore.getState();

  if (!api_key) {
    throw new Error(i18n.t("chat.api_key_not_configured"));
  }

  const response = await fetch(`${base_url.replace(/\/$/, "")}/models`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${api_key}`,
    },
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error?.message || `HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data.data;
}

export async function generateChatTitle(firstMessage: string): Promise<string> {
  const { api_key, base_url, model_name, task_model } = useSettingsStore.getState();

  if (!api_key) {
    throw new Error(i18n.t("chat.api_key_not_configured"));
  }

  const response = await fetch(`${base_url.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${api_key}`,
    },
    body: JSON.stringify({
      model: task_model || model_name,
      messages: [
        {
          role: "system",
          content: "You are a title generator. Generate a concise and relevant title for the following message. Respond with the title only, no quotes, no prefixes, no more than 10 words. IMPORTANT: You must use the same language as the user's message to generate the title."
        },
        {
          role: "user",
          content: firstMessage
        }
      ],
      stream: false,
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error?.message || `HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() || "";
}

export async function fetchOpenAITranscription(
  audioBlob: Blob,
): Promise<string> {
  const { api_key, stt_api_key, stt_base_url, stt_model_name } = useSettingsStore.getState();

  const activeKey = stt_api_key || api_key;
  if (!activeKey) {
    throw new Error(i18n.t("chat.api_key_not_configured"));
  }

  const formData = new FormData();
  formData.append("file", audioBlob, "audio.webm");
  formData.append("model", stt_model_name || "whisper-1");

  const baseUrl = stt_base_url || "https://api.openai.com/v1";

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/audio/transcriptions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${activeKey}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error?.message || `HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data.text;
}