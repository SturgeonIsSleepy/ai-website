import { executeAgentTool, TOOL_DEFINITIONS } from './agent-tools';
import type {
  AspectRatio,
  GeneratedArtwork,
  ImageStyle,
  ToolCallRecord,
  ToolId,
} from './agent-types';

export interface PreviewPlanResult {
  toolCalls: ToolCallRecord[];
  images: GeneratedArtwork[];
  content: string;
}

const KNOWN_CITIES = ['北京', '上海', '东京', '深圳', '杭州', '成都', '伦敦', '旧金山', '纽约', '巴黎', '新加坡', '悉尼'];

function extractCities(text: string): string[] {
  const found: string[] = [];
  for (const city of KNOWN_CITIES) {
    if (text.includes(city)) found.push(city);
  }
  return found;
}

function detectAspectRatio(text: string): AspectRatio {
  if (text.includes('3:4') || text.includes('竖屏') || text.includes('海报')) return '3:4';
  if (text.includes('1:1') || text.includes('方图') || text.includes('正方形')) return '1:1';
  if (text.includes('4:3')) return '4:3';
  return '16:9';
}

function detectStyle(text: string): ImageStyle | undefined {
  if (text.includes('水墨') || text.includes('国画') || text.includes('宣纸') || text.includes('喜鹊')) return '水墨概念';
  if (text.includes('音箱') || text.includes('产品') || text.includes('静物') || text.includes('工业')) return '产品静物';
  if (text.includes('棱镜') || text.includes('雕塑') || text.includes('几何')) return '几何雕塑';
  if (text.includes('建筑') || text.includes('水乡') || text.includes('天文') || text.includes('雪山')) return '建筑空间';
  return undefined;
}

function extractMathExpression(text: string): string | null {
  // Check for compound interest phrasing: 本金 X，年化 Y%，Z 年
  const compoundMatch = text.match(/本金\s*([0-9,]+(?:\.[0-9]+)?).*?([0-9]+(?:\.[0-9]+)?)\s*%.*?([0-9]+)\s*年/);
  if (compoundMatch) {
    const principal = compoundMatch[1].replaceAll(',', '');
    const rate = (Number(compoundMatch[2]) / 100).toFixed(4);
    const years = compoundMatch[3];
    return `${principal} * (1 + ${rate})^${years}`;
  }

  // Direct mathematical formula inside text
  const formulaMatch = text.match(/([0-9]+(?:\.[0-9]+)?(?:\s*[\+\-\*\/\^×÷]\s*\(?[0-9]+(?:\.[0-9]+)?%?\)?)+)/);
  if (formulaMatch) {
    return formulaMatch[1].trim();
  }

  const funcMatch = text.match(/((?:sqrt|pow|sin|cos|log|round|abs)\s*\([^)]+\))/i);
  if (funcMatch) {
    return funcMatch[1].trim();
  }

  return null;
}

function getToolTitle(id: ToolId): string {
  return TOOL_DEFINITIONS.find((t) => t.id === id)?.title ?? id;
}

/**
 * Pure deterministic preview planner: decides which enabled tools to call for a prompt,
 * runs the real deterministic tool executors, and formats a rich Markdown reply.
 */
export function runPreviewAgentTurn(
  prompt: string,
  enabledTools: ToolId[]
): PreviewPlanResult {
  const trimmed = prompt.trim();
  const enabledSet = new Set<ToolId>(enabledTools);
  const toolCalls: ToolCallRecord[] = [];
  const images: GeneratedArtwork[] = [];

  const isImageIntent =
    /(画一张|画一幅|生成一张|生成图片|生成图像|文生图|绘制|出图|渲染一张|帮我画|generate.*image|draw)/i.test(
      trimmed
    );
  const isWeatherIntent = /(天气|气温|温差|下雨|湿度|空气质量|weather)/i.test(trimmed);
  const isTimeIntent = /(几点|时间|时区|当地时间|time)/i.test(trimmed);
  const isSearchIntent = /(检索|搜索|接入|协议|原理|架构|magpie|文档|方案)/i.test(trimmed);
  const mathExpr = extractMathExpression(trimmed);
  const isMathIntent = Boolean(mathExpr) || /(计算|复利|等于多少|算出|算一下)/i.test(trimmed);

  const cities = extractCities(trimmed);
  const weatherResults: Array<{ city: string; temperatureC: number; condition: string; humidity: number; aqiLabel: string; aqi: number; highC: number; lowC: number }> = [];
  const timeResults: Array<{ location: string; localTime: string; weekday: string; timeZone: string }> = [];

  let callIndex = 0;

  // 1. Image Generation Tool
  if (isImageIntent && enabledSet.has('generate_image')) {
    const aspectRatio = detectAspectRatio(trimmed);
    const style = detectStyle(trimmed);
    const args: Record<string, unknown> = {
      prompt: trimmed,
      aspectRatio,
      ...(style ? { style } : {}),
    };
    const out = executeAgentTool('generate_image', args);
    if (out.generatedImage) {
      images.push(out.generatedImage);
    }
    toolCalls.push({
      id: `tc-${++callIndex}`,
      toolId: 'generate_image',
      toolTitle: getToolTitle('generate_image'),
      status: 'completed',
      args,
      result: out.result,
      durationMs: 420,
    });
  }

  // 2. Weather Tool(s)
  if (isWeatherIntent && enabledSet.has('get_weather')) {
    const targetCities = cities.length > 0 ? cities.slice(0, 3) : ['北京'];
    for (const city of targetCities) {
      const args = { city };
      const out = executeAgentTool('get_weather', args);
      const r = out.result as (typeof weatherResults)[number];
      weatherResults.push(r);
      toolCalls.push({
        id: `tc-${++callIndex}`,
        toolId: 'get_weather',
        toolTitle: getToolTitle('get_weather'),
        status: 'completed',
        args,
        result: out.result,
        durationMs: 115 + callIndex * 24,
      });
    }

    // If two cities and mentions temperature difference, chain calculator!
    if (weatherResults.length >= 2 && /(温差|差多少|对比|差距)/.test(trimmed) && enabledSet.has('calculate_expression')) {
      const expr = `abs(${weatherResults[0].temperatureC} - ${weatherResults[1].temperatureC})`;
      const out = executeAgentTool('calculate_expression', { expression: expr });
      toolCalls.push({
        id: `tc-${++callIndex}`,
        toolId: 'calculate_expression',
        toolTitle: getToolTitle('calculate_expression'),
        status: 'completed',
        args: { expression: expr },
        result: out.result,
        durationMs: 32,
      });
    }
  }

  // 3. World Time Tool(s)
  if (isTimeIntent && enabledSet.has('get_world_time')) {
    const targetCities = cities.length > 0 ? cities.slice(0, 3) : ['北京', '东京'];
    for (const city of targetCities) {
      const args = { location: city };
      const out = executeAgentTool('get_world_time', args);
      timeResults.push(out.result as (typeof timeResults)[number]);
      toolCalls.push({
        id: `tc-${++callIndex}`,
        toolId: 'get_world_time',
        toolTitle: getToolTitle('get_world_time'),
        status: 'completed',
        args,
        result: out.result,
        durationMs: 48 + callIndex * 12,
      });
    }
  }

  // 4. Math Calculation Tool
  if (isMathIntent && mathExpr && enabledSet.has('calculate_expression')) {
    try {
      const out = executeAgentTool('calculate_expression', { expression: mathExpr });
      toolCalls.push({
        id: `tc-${++callIndex}`,
        toolId: 'calculate_expression',
        toolTitle: getToolTitle('calculate_expression'),
        status: 'completed',
        args: { expression: mathExpr },
        result: out.result,
        durationMs: 28,
      });
    } catch (err) {
      toolCalls.push({
        id: `tc-${++callIndex}`,
        toolId: 'calculate_expression',
        toolTitle: getToolTitle('calculate_expression'),
        status: 'error',
        args: { expression: mathExpr },
        durationMs: 18,
        errorMessage: err instanceof Error ? err.message : '计算失败',
      });
    }
  }

  // 5. Knowledge Search Tool
  if (isSearchIntent && !isImageIntent && !isWeatherIntent && enabledSet.has('search_knowledge')) {
    const args = { query: trimmed.slice(0, 48) };
    const out = executeAgentTool('search_knowledge', args);
    toolCalls.push({
      id: `tc-${++callIndex}`,
      toolId: 'search_knowledge',
      toolTitle: getToolTitle('search_knowledge'),
      status: 'completed',
      args,
      result: out.result,
      durationMs: 164,
    });
  }

  // Synthesize natural, structured Chinese Markdown response from actual tool results
  const sections: string[] = [];

  if (images.length > 0) {
    const img = images[0];
    sections.push(
      `已通过 **Magpie 视觉生成管线** 完成图像创作，作品同步归档至右侧「图像工坊」：\n\n` +
        `- **画面主题**：${img.title}\n` +
        `- **风格与画幅**：${img.style} · ${img.aspectRatio} · Seed \`${img.seed}\`\n\n` +
        `你可以点击下方预览图全屏查看细节、直接下载原图，或告诉我需要微调的光影与构图方向。`
    );
  }

  if (weatherResults.length > 0) {
    const rows = weatherResults
      .map(
        (w) =>
          `| ${w.city} | ${w.condition} | **${w.temperatureC}°C** (${w.lowC}° / ${w.highC}°) | ${w.humidity}% | ${w.aqi} (${w.aqiLabel}) |`
      )
      .join('\n');
    let weatherBlock = `已为你实时查询目标城市的最新气象数据：\n\n| 城市 | 天气状况 | 当前气温 | 湿度 | 空气质量 |\n| --- | --- | --- | --- | --- |\n${rows}`;

    if (weatherResults.length >= 2) {
      const diff = Math.abs(weatherResults[0].temperatureC - weatherResults[1].temperatureC);
      const warmer =
        weatherResults[0].temperatureC >= weatherResults[1].temperatureC
          ? weatherResults[0].city
          : weatherResults[1].city;
      weatherBlock += `\n\n> **温差结论**：${weatherResults[0].city}与${weatherResults[1].city}当前温差为 **${diff}°C**，${warmer}相对更温暖。`;
    }
    sections.push(weatherBlock);
  }

  if (timeResults.length > 0) {
    const lines = timeResults
      .map((t) => `- **${t.location}**（\`${t.timeZone}\`）：${t.localTime} · ${t.weekday}`)
      .join('\n');
    sections.push(`### 当地实时时间\n${lines}`);
  }

  const calcCall = toolCalls.find(
    (c) => c.toolId === 'calculate_expression' && c.status === 'completed' && !isWeatherIntent
  );
  if (calcCall && calcCall.result) {
    const expr = String(calcCall.result.expression);
    const formatted = String(calcCall.result.formatted);
    const numericVal = Number(calcCall.result.value);

    const compoundMatch = trimmed.match(/本金\s*([0-9,]+(?:\.[0-9]+)?).*?([0-9]+(?:\.[0-9]+)?)\s*%.*?([0-9]+)\s*年/);
    if (compoundMatch) {
      const principal = Number(compoundMatch[1].replaceAll(',', ''));
      const profit = Math.round((numericVal - principal) * 100) / 100;
      const multiple = (numericVal / principal).toFixed(2);
      sections.push(
        `已完成精密复利计算：\n\n` +
          `\`\`\`text\n公式：${expr}\n最终本息合计：¥${formatted}\n\`\`\`\n\n` +
          `| 指标 | 数值 |\n| --- | --- |\n` +
          `| 初始本金 | ¥${principal.toLocaleString('zh-CN')} |\n` +
          `| 最终本息 | **¥${formatted}** |\n` +
          `| 累计纯收益 | +¥${profit.toLocaleString('zh-CN')} |\n` +
          `| 资产增长倍数 | ${multiple}x |\n\n` +
          `复利效应在持有超过 10 年后开始明显加速，约一半以上的收益来自最后 4 年的滚雪球增长。`
      );
    } else {
      sections.push(
        `计算已完成：\n\n\`\`\`text\n${expr} = ${formatted}\n\`\`\`\n\n你可以点击上方「精密数学计算器」卡片展开原始 JSON 参数与返回结果。`
      );
    }
  }

  if (sections.length === 0) {
    if (/(队列|高并发|架构|异步|后端|系统设计)/i.test(trimmed)) {
      sections.push(
        `针对你的请求，这是一个生产级 **高并发异步任务队列** 的分层架构建议：\n\n` +
          `### 1. 接入与幂等去重层\n` +
          `- 为每个任务生成唯一 \`idempotency_key\`，利用 Redis \`SET NX EX\` 在入口处拦截重复投递。\n` +
          `- 返回 \`202 Accepted\` 与 \`task_id\`，前端通过 SSE 或轮询获取实时进度。\n\n` +
          `### 2. 分级缓冲与背压调度\n` +
          `- 使用 **Redis Streams** 或 **Kafka** 按优先级拆分队列（高优实时推理 / 普通批处理）。\n` +
          `- Worker 节点采用信号量限流，当下游 Magpie 推理显存水位高于 85% 时自动降速拉取。\n\n` +
          `### 3. 容错与可观测闭环\n` +
          `\`\`\`ts\ninterface QueueTask {\n  id: string;\n  model: 'magpie-chat' | 'magpie-vision-gen';\n  retries: number;\n  maxRetries: number;\n  payload: Record<string, unknown>;\n}\n\`\`\`\n\n` +
          `- 失败任务采用指数退避（\`2s -> 8s -> 32s\`）重试，超限后进入死信队列（DLQ）供人工审计与重放。`
      );
    } else if (isImageIntent && !enabledSet.has('generate_image')) {
      sections.push(
        `你请求生成图片，但当前 **「视觉图像生成」工具已关闭**。\n\n请在右侧「工具与模型」面板或「工具目录」中重新启用 \`generate_image\`，或者直接切换到顶部的 **图像工坊** 进行创作。`
      );
    } else if (toolCalls.some((t) => t.toolId === 'search_knowledge')) {
      sections.push(
        `已检索 **Magpie 服务端架构知识库**，核心要点如下：\n\n` +
          `1. **无缝接入自有服务器**：在部署环境的 \`.env\` 中填入 \`MAGPIE_API_URL\`（兼容 OpenAI \`/v1\` 协议）与 \`MAGPIE_MODEL\`，本应用的 \`/api/agent/chat\` 与 \`/api/agent/image\` 服务端路由会自动切换到你的真实 Magpie 推理集群。\n` +
          `2. **标准工具调用闭环**：Agent 会将当前启用的工具 Schema 随请求发送给 Magpie 模型，解析模型返回的 \`tool_calls\`，在服务端安全执行并将结果回传给模型完成总结。\n` +
          `3. **零密钥前端暴露**：所有模型地址与鉴权凭据全部保留在 Next.js 服务端环境变量中，浏览器端仅与受控 API 通信。`
      );
    } else {
      sections.push(
        `收到你的消息：「${trimmed}」。\n\n` +
          `当前运行在 **Magpie 预览演示模式**，你可以直接测试以下三大核心能力：\n\n` +
          `- **工具调用**：试着问 *“查询北京和上海今天的天气，并计算温差”* 或 *“计算 18500 * 1.08^5”*\n` +
          `- **图像生成**：试着输入 *“帮我画一张雨夜江南水乡建筑摄影图”*，或切换到顶部 **图像工坊**\n` +
          `- **实时云端推理**：在右上角控制抽屉中切换至 **实时云端推理**，即可直接体验真实 LLM 对话与函数调用（配置 \`MAGPIE_API_URL\` 后将直连你的 Magpie 服务器）。`
      );
    }
  }

  return {
    toolCalls,
    images,
    content: sections.join('\n\n'),
  };
}
