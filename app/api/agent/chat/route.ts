import { NextRequest, NextResponse } from 'next/server';
import { getModelById } from '@/lib/access-control';
import { executeAgentTool, TOOL_DEFINITIONS } from '@/lib/agent-tools';
import {
  buildOpenAiToolsSchema,
  createGeminiClient,
  GEMINI_FUNCTION_DECLARATIONS,
} from '@/lib/gemini';
import { runPreviewAgentTurn } from '@/lib/preview-engine';
import type {
  GeneratedArtwork,
  RuntimeMode,
  ToolCallRecord,
  ToolId,
} from '@/lib/agent-types';

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequestBody {
  messages: IncomingMessage[];
  enabledTools?: ToolId[];
  mode?: RuntimeMode;
  systemPrompt?: string;
  modelId?: string;
}

const VALID_TOOL_IDS = new Set<ToolId>(TOOL_DEFINITIONS.map((t) => t.id));

function getToolTitle(id: ToolId): string {
  return TOOL_DEFINITIONS.find((t) => t.id === id)?.title ?? id;
}

const DEFAULT_SYSTEM_INSTRUCTION =
  '你是 Magpie AI Agent，一位专业、清晰、克制的中文智能助手。' +
  '在回答天气、数学计算、全球时间、知识检索或需要生成图片时，请优先调用对应工具，并基于真实工具返回的数据给出结构清晰的 Markdown 回复。' +
  '不要编造未执行的工具数据；如果工具返回了图像，请简明说明画幅与风格特点。';

async function callMagpieServer(
  messages: IncomingMessage[],
  enabledTools: ToolId[],
  systemPrompt: string
) {
  const baseUrl = process.env.MAGPIE_API_URL!.replace(/\/+$/, '');
  const apiKey = process.env.MAGPIE_API_KEY?.trim();
  const model = process.env.MAGPIE_MODEL?.trim() || 'magpie-chat';

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const openAiMessages: Array<Record<string, unknown>> = [
    { role: 'system', content: systemPrompt },
    ...messages.map((m) => ({ role: m.role, content: m.content })),
  ];

  const tools = buildOpenAiToolsSchema(enabledTools);

  const firstRes = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: openAiMessages,
      ...(tools.length > 0 ? { tools, tool_choice: 'auto' } : {}),
    }),
  });

  if (!firstRes.ok) {
    const errText = await firstRes.text();
    throw new Error(`Magpie 服务端返回 ${firstRes.status}: ${errText.slice(0, 240)}`);
  }

  const firstData = await firstRes.json();
  const assistantMsg = firstData?.choices?.[0]?.message;
  const rawToolCalls = assistantMsg?.tool_calls;

  const toolCalls: ToolCallRecord[] = [];
  const images: GeneratedArtwork[] = [];

  if (Array.isArray(rawToolCalls) && rawToolCalls.length > 0) {
    openAiMessages.push(assistantMsg);

    for (const call of rawToolCalls) {
      const fnName = call?.function?.name as ToolId;
      if (!VALID_TOOL_IDS.has(fnName)) continue;

      let parsedArgs: Record<string, unknown> = {};
      try {
        parsedArgs = JSON.parse(call.function.arguments || '{}');
      } catch {
        parsedArgs = {};
      }

      const start = Date.now();
      try {
        const execOut = executeAgentTool(fnName, parsedArgs);
        if (execOut.generatedImage) {
          images.push(execOut.generatedImage);
        }
        toolCalls.push({
          id: call.id || `magpie-tc-${toolCalls.length + 1}`,
          toolId: fnName,
          toolTitle: getToolTitle(fnName),
          status: 'completed',
          args: parsedArgs,
          result: execOut.result,
          durationMs: Math.max(12, Date.now() - start),
        });
        openAiMessages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify(execOut.result),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : '工具执行异常';
        toolCalls.push({
          id: call.id || `magpie-tc-${toolCalls.length + 1}`,
          toolId: fnName,
          toolTitle: getToolTitle(fnName),
          status: 'error',
          args: parsedArgs,
          durationMs: Math.max(10, Date.now() - start),
          errorMessage: msg,
        });
        openAiMessages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify({ error: msg }),
        });
      }
    }

    const secondRes = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: openAiMessages,
      }),
    });

    if (!secondRes.ok) {
      const errText = await secondRes.text();
      throw new Error(`Magpie 二次综合响应失败 (${secondRes.status}): ${errText.slice(0, 200)}`);
    }

    const secondData = await secondRes.json();
    return {
      content: secondData?.choices?.[0]?.message?.content || '已完成工具调用。',
      toolCalls,
      images,
      modelLabel: `${model} · 服务端直连`,
    };
  }

  return {
    content: assistantMsg?.content || '',
    toolCalls,
    images,
    modelLabel: `${model} · 服务端直连`,
  };
}

async function callGeminiLiveBridge(
  messages: IncomingMessage[],
  enabledTools: ToolId[],
  systemPrompt: string
) {
  const ai = createGeminiClient();
  const declarations = enabledTools
    .filter((id) => VALID_TOOL_IDS.has(id))
    .map((id) => GEMINI_FUNCTION_DECLARATIONS[id]);

  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const config: Record<string, unknown> = {
    systemInstruction: systemPrompt,
  };
  if (declarations.length > 0) {
    config.tools = [{ functionDeclarations: declarations }];
  }

  const firstResp = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents,
    config,
  });

  const functionCalls = firstResp.functionCalls;
  const toolCalls: ToolCallRecord[] = [];
  const images: GeneratedArtwork[] = [];

  if (functionCalls && functionCalls.length > 0) {
    const previousContent = firstResp.candidates?.[0]?.content;
    const responseParts: Array<Record<string, unknown>> = [];

    for (const fc of functionCalls) {
      const fnName = fc.name as ToolId;
      if (!VALID_TOOL_IDS.has(fnName)) continue;
      const args = (fc.args as Record<string, unknown>) || {};
      const start = Date.now();
      try {
        const execOut = executeAgentTool(fnName, args);
        if (execOut.generatedImage) {
          images.push(execOut.generatedImage);
        }
        toolCalls.push({
          id: fc.id || `live-tc-${toolCalls.length + 1}`,
          toolId: fnName,
          toolTitle: getToolTitle(fnName),
          status: 'completed',
          args,
          result: execOut.result,
          durationMs: Math.max(18, Date.now() - start),
        });
        responseParts.push({
          functionResponse: {
            id: fc.id,
            name: fnName,
            response: execOut.result,
          },
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : '工具执行错误';
        toolCalls.push({
          id: fc.id || `live-tc-${toolCalls.length + 1}`,
          toolId: fnName,
          toolTitle: getToolTitle(fnName),
          status: 'error',
          args,
          durationMs: Math.max(12, Date.now() - start),
          errorMessage: msg,
        });
        responseParts.push({
          functionResponse: {
            id: fc.id,
            name: fnName,
            response: { error: msg },
          },
        });
      }
    }

    if (previousContent && responseParts.length > 0) {
      const secondResp = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          ...contents,
          previousContent,
          { role: 'user', parts: responseParts },
        ],
        config,
      });

      return {
        content: secondResp.text || '工具执行已完成。',
        toolCalls,
        images,
        modelLabel: 'Magpie 云端实时桥接',
      };
    }
  }

  return {
    content: firstResp.text || '',
    toolCalls,
    images,
    modelLabel: 'Magpie 云端实时桥接',
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequestBody;
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json({ error: '消息列表不能为空' }, { status: 400 });
    }

    const enabledTools = Array.isArray(body.enabledTools)
      ? body.enabledTools.filter((id) => VALID_TOOL_IDS.has(id))
      : Array.from(VALID_TOOL_IDS);

    const mode: RuntimeMode = body.mode === 'live' ? 'live' : 'preview';
    const systemPrompt = body.systemPrompt?.trim() || DEFAULT_SYSTEM_INSTRUCTION;

    if (mode === 'preview') {
      const latestUserMessage = [...body.messages].reverse().find((m) => m.role === 'user');
      if (!latestUserMessage?.content?.trim()) {
        return NextResponse.json({ error: '用户输入不能为空' }, { status: 400 });
      }
      const selectedModel = getModelById(body.modelId || 'magpie-4-omni');
      const effectivePrompt =
        selectedModel.supportsImageFocus &&
        !/(画|生成|绘制|出图|image|draw)/i.test(latestUserMessage.content)
          ? `帮我生成一张 ${latestUserMessage.content}`
          : latestUserMessage.content;
      const plan = runPreviewAgentTurn(effectivePrompt, enabledTools);
      return NextResponse.json({
        content: plan.content,
        toolCalls: plan.toolCalls,
        images: plan.images,
        modelLabel: selectedModel.name,
      });
    }

    // Live mode: prefer user's self-hosted Magpie server when MAGPIE_API_URL is set
    if (process.env.MAGPIE_API_URL?.trim()) {
      const result = await callMagpieServer(body.messages, enabledTools, systemPrompt);
      return NextResponse.json(result);
    }

    // Otherwise use server-side Gemini Live Bridge (gemini-4-hydrogen)
    if (process.env.GEMINI_API_KEY?.trim()) {
      const result = await callGeminiLiveBridge(body.messages, enabledTools, systemPrompt);
      return NextResponse.json(result);
    }

    return NextResponse.json(
      {
        error:
          '实时模式尚未配置 MAGPIE_API_URL 或 GEMINI_API_KEY 服务端环境变量，请先使用「预览演示」模式体验全部功能。',
      },
      { status: 503 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : '服务端处理请求时发生未知错误';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
