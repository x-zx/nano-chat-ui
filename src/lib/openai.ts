import { useSettingsStore } from "@/store/settings";
import type { Message } from "@/store/chat";
import { searchTavily } from "./tavily";

interface Tool {
  type: string;
  function: {
    name: string;
    description: string;
    parameters: {
      type: string;
      properties: Record<string, unknown>;
      required: string[];
    };
  };
}

/**
 * Helper to parse potentially malformed JSON from tool call arguments
 * Some providers might send multiple JSON objects concatenated during streaming
 */
function parseToolArguments(args: string): Record<string, unknown> {
  try {
    return JSON.parse(args);
  } catch (e) {
    // If multiple JSON objects are concatenated (e.g. {"a":1}{"a":1}), 
    // try to take the first complete one
    const match = args.match(/(\{.*?\})(?=\{|$)/);
    if (match) {
      try {
        return JSON.parse(match[1]);
      } catch {
        // Fallback to original error
      }
    }
    throw e;
  }
}

export async function fetchOpenAIChatStream(
  messages: Pick<Message, 'role' | 'message_content' | 'images' | 'attachments'>[],
  selectedTools: string[],
  onChunk: (text: string, metadata?: { usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number, cost?: number }, model?: string, reasoning_content?: string, images?: string[] }) => void,
  onDone: () => void,
  onError: (error: Error) => void,
  signal?: AbortSignal
) {
  const { 
    api_key, base_url, model, system_prompt, image_generation_model, model_params,
    search_service, tavily_api_key
  } = useSettingsStore.getState();

  let formattedSystemPrompt = system_prompt;
  if (formattedSystemPrompt) {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const timeStr = `${hours}:${minutes}:${seconds}`;
    
    const dateTimeStr = `${dateStr} ${timeStr}`;

    formattedSystemPrompt = formattedSystemPrompt
      .replace(/\{\{DATETIME\}\}/g, dateTimeStr)
      .replace(/\{\{DATE\}\}/g, dateStr)
      .replace(/\{\{TIME\}\}/g, timeStr)
      .replace(/\{\{MODEL\}\}/g, model);
  }

  const formattedMessages = [
    ...(formattedSystemPrompt ? [{ role: "system", content: formattedSystemPrompt }] : []),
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

  const requestBody: Record<string, unknown> = {
    model: model,
    messages: formattedMessages,
    stream: true,
    stream_options: { include_usage: true },
  };

  if (model_params) {
    try {
      const parsedParams = JSON.parse(model_params);
      if (typeof parsedParams === 'object' && parsedParams !== null) {
        Object.assign(requestBody, parsedParams);
      }
    } catch (e) {
      console.warn("Failed to parse model_params", e);
    }
  }

  const tools: Tool[] = [];

  if (selectedTools.includes('generate_image')) {
    tools.push({
      type: "function",
      function: {
        name: "generate_image",
        description: "Generate an image based on the user's prompt.",
        parameters: {
          type: "object",
          properties: {
            prompt: {
              type: "string",
              description: "The detailed prompt for image generation.",
            },
          },
          required: ["prompt"],
        },
      },
    });
  }

  if (selectedTools.includes('web_search') && search_service === 'tavily' && tavily_api_key) {
    tools.push({
      type: "function",
      function: {
        name: "web_search",
        description: "Search the web for real-time information using Tavily.",
        parameters: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "The search query.",
            },
          },
          required: ["query"],
        },
      },
    });
  }

  if (tools.length > 0) {
    requestBody.tools = tools;
  }

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (api_key) {
      headers["Authorization"] = `Bearer ${api_key}`;
    }

    const response = await fetch(`${base_url.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(requestBody),
      signal,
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
    let accumulatedReasoning = "";
    let accumulatedToolArguments = "";
    const accumulatedImages: string[] = [];
    let toolName = "";
    let buffer = "";

    while (!done) {
      const { value, done: readerDone } = await reader.read();
      done = readerDone;
      if (value) {
        buffer += decoder.decode(value, { stream: true });
        let newlineIndex;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, newlineIndex).trim();
          buffer = buffer.slice(newlineIndex + 1);

          if (line.startsWith("data: ") && line !== "data: [DONE]") {
            try {
              const data = JSON.parse(line.slice(6));
              
              const metadata: { usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number, cost?: number }, model?: string, reasoning_content?: string, images?: string[] } = {};
              if (data.usage) {
                metadata.usage = data.usage;
              }
              if (data.model) {
                metadata.model = data.model;
              }

              const delta = data.choices?.[0]?.delta;
              let hasNewContent = false;
              
              if (delta) {
                if (delta.tool_calls?.[0]?.function) {
                  const func = delta.tool_calls[0].function;
                  if (func.name) {
                    toolName = func.name;
                  }
                  if (func.arguments) {
                    accumulatedToolArguments += func.arguments;
                  }
                }
                if (delta.reasoning_content) {
                  accumulatedReasoning += delta.reasoning_content;
                  metadata.reasoning_content = accumulatedReasoning;
                  hasNewContent = true;
                }
                if (delta.content) {
                  accumulatedText += delta.content;
                  hasNewContent = true;
                }
                if (delta.images && Array.isArray(delta.images)) {
                  delta.images.forEach((img: { type?: string; image_url?: { url?: string } }) => {
                    if (img.type === 'image_url' && img.image_url?.url) {
                      accumulatedImages.push(img.image_url.url);
                      hasNewContent = true;
                    }
                  });
                }
              }
              
              if (hasNewContent || Object.keys(metadata).length > 0) {
                if (accumulatedReasoning && !metadata.reasoning_content) {
                  metadata.reasoning_content = accumulatedReasoning;
                }
                if (accumulatedImages.length > 0) {
                  metadata.images = accumulatedImages;
                }
                onChunk(accumulatedText, Object.keys(metadata).length > 0 ? metadata : undefined);
              }
            } catch {
              console.warn("Failed to parse chunk", line);
            }
          }
        }
      }
    }
    
    if (buffer.trim().startsWith("data: ") && buffer.trim() !== "data: [DONE]") {
      try {
        const data = JSON.parse(buffer.trim().slice(6));
        const delta = data.choices?.[0]?.delta;
        if (delta?.tool_calls?.[0]?.function) {
          const func = delta.tool_calls[0].function;
          if (func.name) toolName = func.name;
          if (func.arguments) accumulatedToolArguments += func.arguments;
        }
        if (delta?.reasoning_content) accumulatedReasoning += delta.reasoning_content;
        if (delta?.content) accumulatedText += delta.content;
        if (delta?.images && Array.isArray(delta?.images)) {
          delta.images.forEach((img: { type?: string; image_url?: { url?: string } }) => {
            if (img.type === 'image_url' && img.image_url?.url) {
              accumulatedImages.push(img.image_url.url);
            }
          });
        }
        
        const finalMetadata: { reasoning_content?: string; images?: string[] } = {};
        if (accumulatedReasoning) finalMetadata.reasoning_content = accumulatedReasoning;
        if (accumulatedImages.length > 0) finalMetadata.images = accumulatedImages;
        
        onChunk(accumulatedText, Object.keys(finalMetadata).length > 0 ? finalMetadata : undefined);
      } catch {
        console.warn("Failed to parse final chunk", buffer);
      }
    }
    
    if (toolName === "web_search" && accumulatedToolArguments) {
      try {
        const args = parseToolArguments(accumulatedToolArguments);
        const query = args.query as string | undefined;
        if (query && search_service === 'tavily' && tavily_api_key) {
          const loadingText = `\n\n_Searching the web for "${query}"..._\n`;
          onChunk(accumulatedText + loadingText);
          
          const searchResults = await searchTavily(query, tavily_api_key);
          
          const resultsMarkdown = searchResults.results.map((r, index) => 
            `**${index + 1}. [${r.title}](${r.url})**\n${r.content}`
          ).join('\n\n');
          
          const searchLoadingText = `\n\n<details>\n<summary>${searchResults.results.length} Web Search Results for "${query}"</summary>\n\n<div className="p-4 text-sm space-y-4">\n\n${resultsMarkdown}\n\n</div>\n</details>\n\n`;
          onChunk(accumulatedText + searchLoadingText);

          // Recursively call to get the final answer based on search results
          const newMessages: Pick<Message, 'role' | 'message_content' | 'images' | 'attachments'>[] = [
            ...messages,
            { role: "assistant" as const, message_content: accumulatedText },
            { role: "user" as const, message_content: `Web search results for "${query}":\n\n${resultsMarkdown}\n\nPlease provide a comprehensive answer based on these results.` }
          ];

          return fetchOpenAIChatStream(
            newMessages,
            selectedTools.filter(t => t !== 'web_search'), // Avoid infinite search loops
            (newText, newMetadata) => onChunk(accumulatedText + searchLoadingText + newText, newMetadata),
            onDone,
            onError,
            signal
          );
        }
      } catch (e) {
        console.error("Web search tool failed", e);
        accumulatedText += `\n\n*Web search failed: ${e instanceof Error ? e.message : String(e)}*\n`;
        onChunk(accumulatedText);
      }
    }

    if (toolName === "generate_image" && accumulatedToolArguments) {
      try {
        const args = parseToolArguments(accumulatedToolArguments);
        const prompt = args.prompt as string | undefined;
        if (prompt) {
          const loadingText = `\n\n_Generating image..._\n`;
          onChunk(accumulatedText + loadingText);
          
          const imgHeaders: Record<string, string> = {
            "Content-Type": "application/json",
          };
          if (api_key) {
            imgHeaders["Authorization"] = `Bearer ${api_key}`;
          }

          const imgResponse = await fetch(`${base_url.replace(/\/$/, "")}/images/generations`, {
            method: "POST",
            headers: imgHeaders,
            body: JSON.stringify({
              model: image_generation_model || "dall-e-3",
              prompt: prompt,
              n: 1,
              size: "1024x1024",
            }),
            signal,
          });
          
          if (!imgResponse.ok) {
            const errBody = await imgResponse.json().catch(() => ({}));
            throw new Error(errBody.error?.message || `Image API failed: ${imgResponse.status}`);
          }
          
          const imgData = await imgResponse.json();
          const imageObj = imgData.data?.[0];
          let imageUrl = imageObj?.url;
          
          if (!imageUrl && imageObj?.b64_json) {
            imageUrl = `data:image/png;base64,${imageObj.b64_json}`;
          }

          if (imageUrl) {
            onChunk(accumulatedText, { images: [imageUrl] });
          } else {
            accumulatedText += `\n\n*Image generation failed: Image URL not retrieved*\n`;
            onChunk(accumulatedText);
          }
        }
      } catch (e) {
        console.error("Image generation tool failed", e);
        accumulatedText += `\n\n*Image generation failed: ${e instanceof Error ? e.message : String(e)}*\n`;
        onChunk(accumulatedText);
      }
    }

    onDone();
  } catch (error: unknown) {
    onError(error instanceof Error ? error : new Error(String(error)));
  }
}

export async function fetchOpenAIModels(): Promise<{ id: string; name?: string }[]> {
  const { api_key, base_url } = useSettingsStore.getState();

  const headers: Record<string, string> = {};
  if (api_key) {
    headers["Authorization"] = `Bearer ${api_key}`;
  }

  const response = await fetch(`${base_url.replace(/\/$/, "")}/models`, {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error?.message || `HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data.data;
}

export async function generateChatTitle(firstMessage: string): Promise<string> {
  const { api_key, base_url, model, task_model } = useSettingsStore.getState();

  const requestBody: Record<string, unknown> = {
    model: task_model || model,
    messages: [
      {
        role: "system",
        content: "Generate a concise title (max 5 words) for the user's message. Reply with ONLY the title in the same language, no quotes, no prefixes."
      },
      {
        role: "user",
        content: firstMessage
      }
    ],
    stream: false,
  };

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (api_key) {
    headers["Authorization"] = `Bearer ${api_key}`;
  }

  const response = await fetch(`${base_url.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify(requestBody),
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

  const formData = new FormData();
  formData.append("file", audioBlob, "audio.webm");
  formData.append("model", stt_model_name || "whisper-1");

  const baseUrl = stt_base_url || "https://api.openai.com/v1";

  const headers: Record<string, string> = {};
  if (activeKey) {
    headers["Authorization"] = `Bearer ${activeKey}`;
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/audio/transcriptions`, {
    method: "POST",
    headers,
    body: formData,
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error?.message || `HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data.text;
}