export type AccessRole = 'guest' | 'user' | 'admin';

export type MagpieModelId =
  | 'magpie-4-omni'
  | 'magpie-4-flash'
  | 'magpie-code-r1'
  | 'magpie-vision-x';

export interface MagpieModelSpec {
  id: MagpieModelId;
  name: string;
  tagline: string;
  quotaCost: number;
  latencyLabel: string;
  accentFrom: string;
  accentTo: string;
  supportsImageFocus?: boolean;
}

export const MAGPIE_MODELS: MagpieModelSpec[] = [
  {
    id: 'magpie-4-omni',
    name: 'Magpie-4 Omni',
    tagline: '旗舰多模态 · 复杂工具编排与深度推理',
    quotaCost: 2,
    latencyLabel: '均衡',
    accentFrom: '#38BDF8',
    accentTo: '#3B82F6',
  },
  {
    id: 'magpie-4-flash',
    name: 'Magpie-4 Flash',
    tagline: '轻量极速 · 日常高频对话与轻量检索',
    quotaCost: 1,
    latencyLabel: '极速',
    accentFrom: '#2DD4BF',
    accentTo: '#0EA5E9',
  },
  {
    id: 'magpie-code-r1',
    name: 'Magpie-Code R1',
    tagline: '架构与代码专精 · 严密逻辑与精算',
    quotaCost: 3,
    latencyLabel: '深度',
    accentFrom: '#818CF8',
    accentTo: '#3B82F6',
  },
  {
    id: 'magpie-vision-x',
    name: 'Magpie-Vision X',
    tagline: '视觉艺术引擎 · 电影级构图与文生图',
    quotaCost: 4,
    latencyLabel: '视觉',
    accentFrom: '#60A5FA',
    accentTo: '#22D3EE',
    supportsImageFocus: true,
  },
];

export const ADMIN_PASSCODE = '000000';
export const SAMPLE_USER_PASSCODE = '882046';

export const ROLE_INITIAL_QUOTA: Record<AccessRole, number> = {
  guest: 30,
  user: 120,
  admin: 9999,
};

export interface AuthSessionState {
  role: AccessRole;
  label: string;
  passcodeMasked?: string;
  remainingQuota: number;
  maxQuota: number;
  verifiedAt: string;
}

export interface PasscodeValidationResult {
  valid: boolean;
  role?: 'user' | 'admin';
  error?: string;
}

export function validateSixDigitPasscode(input: string): PasscodeValidationResult {
  const cleaned = input.trim();
  if (!/^\d{6}$/.test(cleaned)) {
    return {
      valid: false,
      error: '请输入完整的 6 位数字通行码',
    };
  }
  if (cleaned === ADMIN_PASSCODE) {
    return { valid: true, role: 'admin' };
  }
  return { valid: true, role: 'user' };
}

export function createAuthSession(
  role: AccessRole,
  passcode?: string
): AuthSessionState {
  const maxQuota = ROLE_INITIAL_QUOTA[role];
  const label =
    role === 'admin'
      ? '管理员'
      : role === 'user'
        ? `用户 #${(passcode || SAMPLE_USER_PASSCODE).slice(-4)}`
        : '访客体验';
  return {
    role,
    label,
    passcodeMasked: passcode ? `••${passcode.slice(-4)}` : undefined,
    remainingQuota: maxQuota,
    maxQuota,
    verifiedAt: new Date().toISOString(),
  };
}

export function canEditSystemPrompt(role: AccessRole): boolean {
  return role === 'admin';
}

export function getModelById(id: string): MagpieModelSpec {
  return MAGPIE_MODELS.find((m) => m.id === id) ?? MAGPIE_MODELS[0];
}

export function consumeQuota(
  session: AuthSessionState,
  cost: number
): { allowed: boolean; nextSession: AuthSessionState; reason?: string } {
  if (session.role === 'admin') {
    return { allowed: true, nextSession: session };
  }
  if (session.remainingQuota < cost) {
    return {
      allowed: false,
      nextSession: session,
      reason: `剩余额度不足（当前 ${session.remainingQuota}，本次调用需 ${cost} 额度）。可切换至 6 位用户通行码获取更多额度。`,
    };
  }
  return {
    allowed: true,
    nextSession: {
      ...session,
      remainingQuota: Math.max(0, session.remainingQuota - cost),
    },
  };
}

export interface QuotaHaloState {
  ratio: number; // 0 to 1
  percent: number; // 0 to 100
  tier: 'admin' | 'high' | 'medium' | 'low' | 'empty';
  strokeStart: string;
  strokeMid: string;
  strokeEnd: string;
  glowColor: string;
}

export function getQuotaHaloState(session: AuthSessionState): QuotaHaloState {
  if (session.role === 'admin') {
    return {
      ratio: 1,
      percent: 100,
      tier: 'admin',
      strokeStart: '#E2E8F0',
      strokeMid: '#60A5FA',
      strokeEnd: '#38BDF8',
      glowColor: 'rgba(96, 165, 250, 0.45)',
    };
  }

  const ratio =
    session.maxQuota > 0
      ? Math.min(1, Math.max(0, session.remainingQuota / session.maxQuota))
      : 0;
  const percent = Math.round(ratio * 100);

  if (ratio <= 0) {
    return {
      ratio: 0,
      percent: 0,
      tier: 'empty',
      strokeStart: '#EF4444',
      strokeMid: '#DC2626',
      strokeEnd: '#991B1B',
      glowColor: 'rgba(239, 68, 68, 0.35)',
    };
  }
  if (ratio <= 0.22) {
    return {
      ratio,
      percent,
      tier: 'low',
      strokeStart: '#FB7185',
      strokeMid: '#EF4444',
      strokeEnd: '#F97316',
      glowColor: 'rgba(244, 63, 94, 0.45)',
    };
  }
  if (ratio <= 0.52) {
    return {
      ratio,
      percent,
      tier: 'medium',
      strokeStart: '#FCD34D',
      strokeMid: '#F59E0B',
      strokeEnd: '#FB923C',
      glowColor: 'rgba(245, 158, 11, 0.42)',
    };
  }
  return {
    ratio,
    percent,
    tier: 'high',
    strokeStart: '#38BDF8',
    strokeMid: '#3B82F6',
    strokeEnd: '#2DD4BF',
    glowColor: 'rgba(56, 189, 248, 0.46)',
  };
}
