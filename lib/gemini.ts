import { FunctionDeclaration, GoogleGenAI, Type } from '@google/genai';
import type { ToolId } from './agent-types';

export function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export const GEMINI_FUNCTION_DECLARATIONS: Record<ToolId, FunctionDeclaration> = {
  get_weather: {
    name: 'get_weather',
    description: '获取指定城市的实时天气、温度、湿度与空气质量。',
    parameters: {
      type: Type.OBJECT,
      properties: {
        city: {
          type: Type.STRING,
          description: '城市名称，例如 北京、上海、东京、伦敦',
        },
      },
      required: ['city'],
    },
  },
  calculate_expression: {
    name: 'calculate_expression',
    description: '安全计算数学表达式、百分比与复利公式。',
    parameters: {
      type: Type.OBJECT,
      properties: {
        expression: {
          type: Type.STRING,
          description: '数学表达式，例如 250000 * (1 + 0.068)^12 或 sqrt(144) + 8',
        },
      },
      required: ['expression'],
    },
  },
  get_world_time: {
    name: 'get_world_time',
    description: '查询全球指定城市或时区的当前日期与当地时间。',
    parameters: {
      type: Type.OBJECT,
      properties: {
        location: {
          type: Type.STRING,
          description: '城市名或 IANA 时区，例如 东京、旧金山、伦敦',
        },
      },
      required: ['location'],
    },
  },
  search_knowledge: {
    name: 'search_knowledge',
    description: '检索 Magpie 模型接入、服务端架构与 AI Agent 设计知识库。',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: '检索关键词',
        },
      },
      required: ['query'],
    },
  },
  generate_image: {
    name: 'generate_image',
    description: '根据提示词、画幅比例与艺术风格生成视觉图像。',
    parameters: {
      type: Type.OBJECT,
      properties: {
        prompt: {
          type: Type.STRING,
          description: '详细的画面描述',
        },
        aspectRatio: {
          type: Type.STRING,
          description: '画幅比例：16:9、4:3、1:1、3:4',
        },
        style: {
          type: Type.STRING,
          description: '艺术风格：写实摄影、建筑空间、产品静物、水墨概念、几何雕塑',
        },
      },
      required: ['prompt'],
    },
  },
};

export function buildOpenAiToolsSchema(enabledTools: ToolId[]) {
  const schemaMap: Record<ToolId, unknown> = {
    get_weather: {
      type: 'function',
      function: {
        name: 'get_weather',
        description: '获取指定城市的实时天气、温度、湿度与空气质量。',
        parameters: {
          type: 'object',
          properties: {
            city: { type: 'string', description: '城市名称，例如 北京、东京' },
          },
          required: ['city'],
        },
      },
    },
    calculate_expression: {
      type: 'function',
      function: {
        name: 'calculate_expression',
        description: '安全计算数学表达式与金融复利公式。',
        parameters: {
          type: 'object',
          properties: {
            expression: { type: 'string', description: '数学表达式' },
          },
          required: ['expression'],
        },
      },
    },
    get_world_time: {
      type: 'function',
      function: {
        name: 'get_world_time',
        description: '查询全球城市的当前当地时间。',
        parameters: {
          type: 'object',
          properties: {
            location: { type: 'string', description: '城市或时区名称' },
          },
          required: ['location'],
        },
      },
    },
    search_knowledge: {
      type: 'function',
      function: {
        name: 'search_knowledge',
        description: '检索 Magpie 模型与系统架构知识库。',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string', description: '检索关键词' },
          },
          required: ['query'],
        },
      },
    },
    generate_image: {
      type: 'function',
      function: {
        name: 'generate_image',
        description: '根据提示词生成视觉图像。',
        parameters: {
          type: 'object',
          properties: {
            prompt: { type: 'string', description: '画面提示词' },
            aspectRatio: { type: 'string', enum: ['16:9', '4:3', '1:1', '3:4'] },
            style: { type: 'string' },
          },
          required: ['prompt'],
        },
      },
    },
  };

  return enabledTools.map((id) => schemaMap[id]).filter(Boolean);
}
