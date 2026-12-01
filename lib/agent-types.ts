export type WorkspaceView = 'chat' | 'studio' | 'tools';

export type RuntimeMode = 'preview' | 'live';

export type AspectRatio = '16:9' | '4:3' | '1:1' | '3:4';

export type ImageStyle =
  | '写实摄影'
  | '建筑空间'
  | '产品静物'
  | '水墨概念'
  | '几何雕塑';

export type ToolId =
  | 'get_weather'
  | 'calculate_expression'
  | 'get_world_time'
  | 'search_knowledge'
  | 'generate_image';

export interface ToolDefinition {
  id: ToolId;
  name: string;
  title: string;
  description: string;
  category: '实时数据' | '计算推理' | '知识检索' | '视觉创作';
  samplePrompt: string;
  parametersSchema: Record<string, { type: string; description: string; required?: boolean }>;
}

export interface ToolCallRecord {
  id: string;
  toolId: ToolId;
  toolTitle: string;
  status: 'running' | 'completed' | 'error';
  args: Record<string, unknown>;
  result?: Record<string, unknown>;
  durationMs: number;
  errorMessage?: string;
}

export interface GeneratedArtwork {
  id: string;
  prompt: string;
  style: ImageStyle;
  aspectRatio: AspectRatio;
  imageUrl: string;
  title: string;
  model: string;
  seed: number;
  createdAt: string;
  source: 'chat' | 'studio' | 'showcase';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  toolCalls?: ToolCallRecord[];
  images?: GeneratedArtwork[];
  modelLabel?: string;
  isStreaming?: boolean;
  error?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ServerStatus {
  magpieConfigured: boolean;
  magpieModel: string;
  magpieImageModel: string;
  liveBridgeAvailable: boolean;
}
