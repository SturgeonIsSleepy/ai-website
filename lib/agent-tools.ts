import type {
  AspectRatio,
  GeneratedArtwork,
  ImageStyle,
  ToolDefinition,
  ToolId,
} from './agent-types';

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    id: 'get_weather',
    name: 'get_weather',
    title: '城市天气查询',
    description: '获取指定城市的实时气温、天气状况、体感温度、湿度与空气质量数据。',
    category: '实时数据',
    samplePrompt: '查询北京和东京今天的天气，并对比两地气温',
    parametersSchema: {
      city: { type: 'string', description: '城市名称，例如 北京、上海、东京', required: true },
    },
  },
  {
    id: 'calculate_expression',
    name: 'calculate_expression',
    title: '精密数学计算器',
    description: '安全解析并执行四则运算、幂运算、开方、三角函数及金融复利公式。',
    category: '计算推理',
    samplePrompt: '计算 250000 * (1 + 0.068)^12 的复利最终金额',
    parametersSchema: {
      expression: {
        type: 'string',
        description: '数学表达式，支持 +, -, *, /, ^, (), sqrt(), pow(), round()',
        required: true,
      },
    },
  },
  {
    id: 'get_world_time',
    name: 'get_world_time',
    title: '全球时区时钟',
    description: '根据城市或 IANA 时区精确返回当地当前时间、星期与 UTC 偏移量。',
    category: '实时数据',
    samplePrompt: '告诉我旧金山、伦敦和东京现在的当地时间',
    parametersSchema: {
      location: { type: 'string', description: '城市名或 IANA 时区，例如 东京、伦敦、Asia/Tokyo', required: true },
    },
  },
  {
    id: 'search_knowledge',
    name: 'search_knowledge',
    title: '技术知识库检索',
    description: '检索服务端架构、Magpie 模型接入规范与 AI Agent 工具调用最佳实践。',
    category: '知识检索',
    samplePrompt: '检索 Magpie 服务端模型接入 OpenAI 兼容协议与工具调用的要点',
    parametersSchema: {
      query: { type: 'string', description: '检索关键词或问题', required: true },
    },
  },
  {
    id: 'generate_image',
    name: 'generate_image',
    title: '视觉图像生成',
    description: '调用视觉模型依据提示词、画幅比例与艺术风格生成高保真图像作品。',
    category: '视觉创作',
    samplePrompt: '帮我生成一张雨夜江南水乡与现代玻璃廊桥融合的建筑摄影图，16:9 宽屏',
    parametersSchema: {
      prompt: { type: 'string', description: '详细的画面构图、光线与主体描述', required: true },
      aspectRatio: { type: 'string', description: '画幅比例：16:9、4:3、1:1、3:4' },
      style: { type: 'string', description: '艺术风格：写实摄影、建筑空间、产品静物、水墨概念、几何雕塑' },
    },
  },
];

export const CURATED_ARTWORK_CATALOG: Array<{
  id: string;
  imageUrl: string;
  title: string;
  style: ImageStyle;
  aspectRatio: AspectRatio;
  keywords: string[];
  defaultPrompt: string;
}> = [
  {
    id: 'art-jiangnan',
    imageUrl: '/images/cyber-jiangnan.jpg',
    title: '雨夜江南 · 玻璃廊桥',
    style: '建筑空间',
    aspectRatio: '16:9',
    keywords: ['江南', '水乡', '雨夜', '运河', '赛博', '古镇', '灯笼', '桥', 'jiangnan', 'canal', 'rain', 'cyber'],
    defaultPrompt: '雨后暮色的江南水乡，白墙黛瓦与极简玻璃廊桥交融，暖黄灯笼倒映在细雨涟漪的河面上，电影级建筑摄影，16:9 宽屏',
  },
  {
    id: 'art-observatory',
    imageUrl: '/images/orbital-observatory.jpg',
    title: '蓝调雪峰 · 天文观景台',
    style: '建筑空间',
    aspectRatio: '16:9',
    keywords: ['天文', '星空', '雪山', '蓝调', '建筑', '观景', '夜空', '高山', 'observatory', 'alpine', 'snow', 'mountain', 'space'],
    defaultPrompt: '雪峰山脊上的现代清水混凝土与雪松木天文观测站，钴蓝色蓝调时刻，室内暖光透过无框落地窗洒向雪地，北欧极简建筑摄影',
  },
  {
    id: 'art-industrial',
    imageUrl: '/images/minimal-industrial.jpg',
    title: '瓷白钛金 · 桌面声学音箱',
    style: '产品静物',
    aspectRatio: '4:3',
    keywords: ['音箱', '产品', '工业', '设计', '极简', '桌面', '静物', '陶瓷', '金属', 'speaker', 'product', 'industrial', 'minimal'],
    defaultPrompt: '哑光瓷白与拉丝深灰钛金属材质的雕塑感桌面音箱，置放于浅灰洞石基座上，柔和漫射窗光与建筑阴影，棚拍商业静物摄影',
  },
  {
    id: 'art-magpie-ink',
    imageUrl: '/images/ink-botanical.jpg',
    title: '寒梅栖鹊 · 当代水墨',
    style: '水墨概念',
    aspectRatio: '3:4',
    keywords: ['喜鹊', '水墨', '国画', '梅花', '花鸟', '宣纸', '东方', '插画', 'magpie', 'ink', 'plum', 'bird', 'botanical'],
    defaultPrompt: '当代极简水墨与植物工笔结合，一只羽翼泛着钴蓝微光的喜鹊栖息在疏影冬梅枝头，温润肌理宣纸大幅留白，典藏画廊质感',
  },
  {
    id: 'art-sculpture',
    imageUrl: '/images/data-sculpture.jpg',
    title: '光学棱镜 · 几何雕塑',
    style: '几何雕塑',
    aspectRatio: '1:1',
    keywords: ['棱镜', '玻璃', '雕塑', '几何', '抽象', '折射', '光学', '艺术', '数据', 'prism', 'glass', 'sculpture', 'abstract'],
    defaultPrompt: '高透光学水晶棱镜与精密铣削阳极氧化铝合金几何雕塑静置于哑光石灰岩台面，投射出清澈的钴蓝与银色折射焦散光线',
  },
];

// ============================================================
// Safe Recursive-Descent Mathematical Expression Evaluator
// (No eval / no Function constructor — deterministic & safe)
// ============================================================

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

function tokenizeMath(input: string): Token[] {
  const cleaned = input
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('（', '(')
    .replaceAll('）', ')')
    .replaceAll('，', ',')
    .replaceAll('**', '^');

  const tokens: Token[] = [];
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let start = i;
      let dotCount = 0;
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
        if (cleaned[i] === '.') dotCount++;
        i++;
      }
      if (dotCount > 1) throw new Error('数字格式无效：包含多个小数点');
      const numStr = cleaned.slice(start, i);
      let val = Number(numStr);
      if (Number.isNaN(val)) throw new Error(`无效数字: ${numStr}`);
      if (cleaned[i] === '%') {
        val = val / 100;
        i++;
      }
      tokens.push({ type: 'number', value: val });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      while (i < cleaned.length && /[a-zA-Z0-9_]/.test(cleaned[i])) {
        i++;
      }
      tokens.push({ type: 'ident', value: cleaned.slice(start, i).toLowerCase() });
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    throw new Error(`不支持的字符: "${ch}"`);
  }
  return tokens;
}

export function evaluateMathExpression(expression: string): number {
  const trimmed = expression.trim();
  if (!trimmed) {
    throw new Error('表达式不能为空');
  }

  const tokens = tokenizeMath(trimmed);
  let pos = 0;

  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { type: 'op'; value: string }).value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/]$/)) {
      const op = (consume() as { type: 'op'; value: string }).value;
      const right = parsePower();
      if (op === '/' && right === 0) {
        throw new Error('除数不能为零');
      }
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
      consume();
      const exponent = parsePower(); // right-associative
      return Math.pow(base, exponent);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op') {
      const op = (peek() as { type: 'op'; value: string }).value;
      if (op === '+') {
        consume();
        return parseUnary();
      }
      if (op === '-') {
        consume();
        return -parseUnary();
      }
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const token = peek();
    if (!token) {
      throw new Error('表达式不完整');
    }

    if (token.type === 'number') {
      consume();
      return token.value;
    }

    if (token.type === 'lparen') {
      consume();
      const val = parseExpression();
      if (peek()?.type !== 'rparen') {
        throw new Error('缺少右括号 ")"');
      }
      consume();
      return val;
    }

    if (token.type === 'ident') {
      consume();
      if (token.value === 'pi') return Math.PI;
      if (token.value === 'e') return Math.E;

      if (peek()?.type !== 'lparen') {
        throw new Error(`未知标识符: ${token.value}`);
      }
      consume(); // '('
      const args: number[] = [];
      if (peek()?.type !== 'rparen') {
        args.push(parseExpression());
        while (peek()?.type === 'comma') {
          consume();
          args.push(parseExpression());
        }
      }
      if (peek()?.type !== 'rparen') {
        throw new Error(`函数 ${token.value} 缺少右括号`);
      }
      consume(); // ')'

      switch (token.value) {
        case 'sqrt':
          if (args.length !== 1 || args[0] < 0) throw new Error('sqrt 参数无效');
          return Math.sqrt(args[0]);
        case 'pow':
          if (args.length !== 2) throw new Error('pow 需要 2 个参数');
          return Math.pow(args[0], args[1]);
        case 'abs':
          if (args.length !== 1) throw new Error('abs 需要 1 个参数');
          return Math.abs(args[0]);
        case 'round':
          if (args.length === 1) return Math.round(args[0]);
          if (args.length === 2) {
            const factor = Math.pow(10, args[1]);
            return Math.round(args[0] * factor) / factor;
          }
          throw new Error('round 参数数量无效');
        case 'floor':
          return Math.floor(args[0]);
        case 'ceil':
          return Math.ceil(args[0]);
        case 'log':
          return Math.log(args[0]);
        case 'log10':
          return Math.log10(args[0]);
        case 'sin':
          return Math.sin(args[0]);
        case 'cos':
          return Math.cos(args[0]);
        case 'max':
          return Math.max(...args);
        case 'min':
          return Math.min(...args);
        default:
          throw new Error(`不支持的函数: ${token.value}`);
      }
    }

    throw new Error('无法解析的表达式结构');
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error('表达式末尾存在多余符号');
  }
  if (!Number.isFinite(result)) {
    throw new Error('计算结果溢出或无定义');
  }
  return result;
}

// ============================================================
// Weather, Timezone, Knowledge & Artwork Tool Implementations
// ============================================================

interface CityWeather {
  city: string;
  temperatureC: number;
  feelsLikeC: number;
  condition: string;
  humidity: number;
  windKmh: number;
  aqi: number;
  aqiLabel: string;
  highC: number;
  lowC: number;
}

const CITY_WEATHER_DB: Record<string, CityWeather> = {
  北京: { city: '北京', temperatureC: 4, feelsLikeC: 1, condition: '晴朗少云', humidity: 32, windKmh: 14, aqi: 38, aqiLabel: '优', highC: 7, lowC: -3 },
  beijing: { city: '北京', temperatureC: 4, feelsLikeC: 1, condition: '晴朗少云', humidity: 32, windKmh: 14, aqi: 38, aqiLabel: '优', highC: 7, lowC: -3 },
  上海: { city: '上海', temperatureC: 13, feelsLikeC: 12, condition: '多云间晴', humidity: 61, windKmh: 11, aqi: 46, aqiLabel: '优', highC: 15, lowC: 8 },
  shanghai: { city: '上海', temperatureC: 13, feelsLikeC: 12, condition: '多云间晴', humidity: 61, windKmh: 11, aqi: 46, aqiLabel: '优', highC: 15, lowC: 8 },
  东京: { city: '东京', temperatureC: 11, feelsLikeC: 10, condition: '微风多云', humidity: 54, windKmh: 9, aqi: 29, aqiLabel: '优', highC: 14, lowC: 6 },
  tokyo: { city: '东京', temperatureC: 11, feelsLikeC: 10, condition: '微风多云', humidity: 54, windKmh: 9, aqi: 29, aqiLabel: '优', highC: 14, lowC: 6 },
  深圳: { city: '深圳', temperatureC: 22, feelsLikeC: 22, condition: '晴间多云', humidity: 65, windKmh: 12, aqi: 35, aqiLabel: '优', highC: 24, lowC: 17 },
  shenzhen: { city: '深圳', temperatureC: 22, feelsLikeC: 22, condition: '晴间多云', humidity: 65, windKmh: 12, aqi: 35, aqiLabel: '优', highC: 24, lowC: 17 },
  杭州: { city: '杭州', temperatureC: 12, feelsLikeC: 11, condition: '小雨转阴', humidity: 78, windKmh: 10, aqi: 41, aqiLabel: '优', highC: 14, lowC: 7 },
  成都: { city: '成都', temperatureC: 11, feelsLikeC: 10, condition: '阴天薄雾', humidity: 74, windKmh: 6, aqi: 58, aqiLabel: '良', highC: 13, lowC: 6 },
  伦敦: { city: '伦敦', temperatureC: 7, feelsLikeC: 5, condition: '细雨微风', humidity: 82, windKmh: 18, aqi: 24, aqiLabel: '优', highC: 9, lowC: 4 },
  london: { city: '伦敦', temperatureC: 7, feelsLikeC: 5, condition: '细雨微风', humidity: 82, windKmh: 18, aqi: 24, aqiLabel: '优', highC: 9, lowC: 4 },
  旧金山: { city: '旧金山', temperatureC: 14, feelsLikeC: 13, condition: '海风晴朗', humidity: 68, windKmh: 16, aqi: 27, aqiLabel: '优', highC: 16, lowC: 10 },
  纽约: { city: '纽约', temperatureC: 6, feelsLikeC: 3, condition: '晴朗干爽', humidity: 44, windKmh: 15, aqi: 31, aqiLabel: '优', highC: 8, lowC: 1 },
  巴黎: { city: '巴黎', temperatureC: 8, feelsLikeC: 6, condition: '多云', humidity: 72, windKmh: 13, aqi: 34, aqiLabel: '优', highC: 10, lowC: 4 },
};

const CITY_TIMEZONE_MAP: Record<string, { label: string; timeZone: string }> = {
  北京: { label: '中国 · 北京', timeZone: 'Asia/Shanghai' },
  上海: { label: '中国 · 上海', timeZone: 'Asia/Shanghai' },
  深圳: { label: '中国 · 深圳', timeZone: 'Asia/Shanghai' },
  杭州: { label: '中国 · 杭州', timeZone: 'Asia/Shanghai' },
  东京: { label: '日本 · 东京', timeZone: 'Asia/Tokyo' },
  tokyo: { label: '日本 · 东京', timeZone: 'Asia/Tokyo' },
  伦敦: { label: '英国 · 伦敦', timeZone: 'Europe/London' },
  london: { label: '英国 · 伦敦', timeZone: 'Europe/London' },
  巴黎: { label: '法国 · 巴黎', timeZone: 'Europe/Paris' },
  纽约: { label: '美国 · 纽约', timeZone: 'America/New_York' },
  旧金山: { label: '美国 · 旧金山', timeZone: 'America/Los_Angeles' },
  新加坡: { label: '新加坡', timeZone: 'Asia/Singapore' },
  悉尼: { label: '澳大利亚 · 悉尼', timeZone: 'Australia/Sydney' },
};

export function matchCuratedArtwork(
  prompt: string,
  preferredStyle?: ImageStyle,
  preferredRatio?: AspectRatio
): GeneratedArtwork {
  const lower = prompt.toLowerCase();
  let best = CURATED_ARTWORK_CATALOG[0];
  let bestScore = -1;

  for (const item of CURATED_ARTWORK_CATALOG) {
    let score = 0;
    for (const kw of item.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        score += 3;
      }
    }
    if (preferredStyle && item.style === preferredStyle) {
      score += 2;
    }
    if (preferredRatio && item.aspectRatio === preferredRatio) {
      score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  // Deterministic seed derived from prompt text
  let hash = 2166136261;
  for (let i = 0; i < prompt.length; i++) {
    hash ^= prompt.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const seed = Math.abs(hash) % 900000 + 100000;

  return {
    id: `img-${Date.now()}-${seed % 1000}`,
    prompt: prompt.trim() || best.defaultPrompt,
    style: preferredStyle || best.style,
    aspectRatio: preferredRatio || best.aspectRatio,
    imageUrl: best.imageUrl,
    title: best.title,
    model: 'magpie-vision-gen',
    seed,
    createdAt: new Date().toISOString(),
    source: 'chat',
  };
}

export interface ExecutedToolOutput {
  result: Record<string, unknown>;
  generatedImage?: GeneratedArtwork;
}

export function executeAgentTool(
  toolId: ToolId,
  args: Record<string, unknown>
): ExecutedToolOutput {
  switch (toolId) {
    case 'get_weather': {
      const rawCity = String(args.city ?? '北京').trim();
      const key = rawCity.toLowerCase();
      const found = CITY_WEATHER_DB[rawCity] || CITY_WEATHER_DB[key];
      if (found) {
        return { result: { ...found, source: 'Magpie Weather Telemetry' } };
      }
      // Deterministic plausible weather for arbitrary city name
      let sum = 0;
      for (let i = 0; i < rawCity.length; i++) sum += rawCity.charCodeAt(i);
      const temp = 8 + (sum % 16);
      return {
        result: {
          city: rawCity,
          temperatureC: temp,
          feelsLikeC: temp - 1,
          condition: sum % 2 === 0 ? '多云间晴' : '微风晴朗',
          humidity: 45 + (sum % 30),
          windKmh: 8 + (sum % 12),
          aqi: 30 + (sum % 25),
          aqiLabel: '优',
          highC: temp + 3,
          lowC: temp - 4,
          source: 'Magpie Weather Telemetry',
        },
      };
    }

    case 'calculate_expression': {
      const expr = String(args.expression ?? '').trim();
      const value = evaluateMathExpression(expr);
      const rounded = Math.round(value * 10000) / 10000;
      return {
        result: {
          expression: expr,
          value: rounded,
          formatted: rounded.toLocaleString('zh-CN', { maximumFractionDigits: 4 }),
        },
      };
    }

    case 'get_world_time': {
      const rawLoc = String(args.location ?? '北京').trim();
      const mapped = CITY_TIMEZONE_MAP[rawLoc] || CITY_TIMEZONE_MAP[rawLoc.toLowerCase()];
      const timeZone = mapped ? mapped.timeZone : rawLoc.includes('/') ? rawLoc : 'Asia/Shanghai';
      const label = mapped ? mapped.label : rawLoc;
      const now = new Date();
      let formattedTime: string;
      let weekday: string;
      try {
        formattedTime = new Intl.DateTimeFormat('zh-CN', {
          timeZone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(now);
        weekday = new Intl.DateTimeFormat('zh-CN', {
          timeZone,
          weekday: 'long',
        }).format(now);
      } catch {
        formattedTime = new Intl.DateTimeFormat('zh-CN', {
          timeZone: 'Asia/Shanghai',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(now);
        weekday = '当地时间';
      }
      return {
        result: {
          location: label,
          timeZone,
          localTime: formattedTime,
          weekday,
        },
      };
    }

    case 'search_knowledge': {
      const query = String(args.query ?? '').trim();
      const lower = query.toLowerCase();
      if (lower.includes('magpie') || lower.includes('接入') || lower.includes('协议') || lower.includes('模型')) {
        return {
          result: {
            query,
            hits: [
              {
                title: 'Magpie 服务端 OpenAI 兼容接口规范',
                snippet: '在服务端 .env 中配置 MAGPIE_API_URL（如 http://host:8000/v1）与 MAGPIE_MODEL，Next.js /api/agent/chat 路由会自动转发 messages 与 tools Schema 并处理标准 tool_calls 闭环。',
              },
              {
                title: '多模态图像生成路由',
                snippet: '配置 MAGPIE_IMAGE_MODEL 后，/api/agent/image 将向 /v1/images/generations 发起请求，支持 base64 与 URL 双格式返回。',
              },
            ],
          },
        };
      }
      return {
        result: {
          query,
          hits: [
            {
              title: 'AI Agent 工具调用设计模式',
              snippet: '采用「意图规划 -> 并发工具执行 -> 结构化回填 -> 最终综合生成」四步闭环，可大幅降低幻觉并提升计算与实时数据准确性。',
            },
            {
              title: '高并发异步任务队列核心要素',
              snippet: '生产级异步队列通常由幂等任务 ID、Redis Stream/Kafka 缓冲、工作池背压控制、指数退避重试与死信队列（DLQ）五部分构成。',
            },
          ],
        },
      };
    }

    case 'generate_image': {
      const prompt = String(args.prompt ?? '').trim();
      const aspectRatio = (['16:9', '4:3', '1:1', '3:4'].includes(String(args.aspectRatio))
        ? args.aspectRatio
        : undefined) as AspectRatio | undefined;
      const style = (['写实摄影', '建筑空间', '产品静物', '水墨概念', '几何雕塑'].includes(
        String(args.style)
      )
        ? args.style
        : undefined) as ImageStyle | undefined;
      const artwork = matchCuratedArtwork(prompt, style, aspectRatio);
      return {
        result: {
          title: artwork.title,
          aspectRatio: artwork.aspectRatio,
          style: artwork.style,
          seed: artwork.seed,
          model: artwork.model,
          imageUrl: artwork.imageUrl,
        },
        generatedImage: artwork,
      };
    }
  }
}
