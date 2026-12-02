'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  LazyMotion,
  domAnimation,
  m,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useMotionTemplate,
} from 'motion/react';
import {
  Feather,
  Plus,
  PanelLeft,
  Trash2,
  X,
  Image as ImageIcon,
  ShieldCheck,
  Lock,
  CloudSun,
  Wand2,
  Calculator,
  LogOut,
} from 'lucide-react';
import {
  consumeQuota,
  createAuthSession,
  getModelById,
  type AuthSessionState,
  type MagpieModelId,
} from '@/lib/access-control';
import { CURATED_ARTWORK_CATALOG, TOOL_DEFINITIONS } from '@/lib/agent-tools';
import { runPreviewAgentTurn } from '@/lib/preview-engine';
import type {
  ChatMessage,
  ChatSession,
  GeneratedArtwork,
  RuntimeMode,
  ServerStatus,
  ToolCallRecord,
  ToolId,
} from '@/lib/agent-types';
import { AccessGate } from './AccessGate';
import { QuotaHaloComposer } from './QuotaHaloComposer';
import { MessageBubble } from './MessageBubble';
import { ResilientImage } from './ResilientImage';
import { cn } from '@/lib/utils';

const AdminSystemPromptModal = dynamic(
  () =>
    import('./AdminSystemPromptModal').then((mod) => mod.AdminSystemPromptModal),
  { ssr: false }
);

const ImageLightbox = dynamic(
  () => import('./ImageLightbox').then((mod) => mod.ImageLightbox),
  { ssr: false }
);

const STORAGE_SESSIONS_KEY = 'magpie_minimal_sessions_v2';
const STORAGE_AUTH_KEY = 'magpie_auth_session_v2';
const STORAGE_SYSPROMPT_KEY = 'magpie_admin_sysprompt_v2';

const INITIAL_GALLERY: GeneratedArtwork[] = CURATED_ARTWORK_CATALOG.map(
  (item, idx) => ({
    id: item.id,
    prompt: item.defaultPrompt,
    style: item.style,
    aspectRatio: item.aspectRatio,
    imageUrl: item.imageUrl,
    title: item.title,
    model: 'Magpie-Vision X',
    seed: 482910 + idx * 1731,
    createdAt: '2026-12-01T08:00:00.000Z',
    source: 'showcase',
  })
);

const QUICK_STARTERS: Array<{
  label: string;
  prompt: string;
  modelId: MagpieModelId;
  icon: typeof CloudSun;
}> = [
  {
    label: '双城天气与温差',
    prompt: '查询北京和东京今天的天气，并计算两地温差以及当前两地时间',
    modelId: 'magpie-4-omni',
    icon: CloudSun,
  },
  {
    label: '雨夜江南 16:9 生图',
    prompt: '帮我生成一张雨夜江南水乡与现代玻璃廊桥融合的建筑摄影图，16:9 宽屏',
    modelId: 'magpie-vision-x',
    icon: Wand2,
  },
  {
    label: '12 年复利精算',
    prompt: '计算复利：本金 250,000 元，年化 6.8%，连续投资 12 年后的最终收益，并给出分析',
    modelId: 'magpie-code-r1',
    icon: Calculator,
  },
];

function createEmptySession(): ChatSession {
  return {
    id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: '新对话',
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

function formatSessionTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

interface AgentWorkspaceProps {
  initialStatus: ServerStatus;
}

export function AgentWorkspace({ initialStatus }: AgentWorkspaceProps) {
  const [authSession, setAuthSession] = useState<AuthSessionState | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [selectedModelId, setSelectedModelId] = useState<MagpieModelId>('magpie-4-omni');
  const [runtimeMode, setRuntimeMode] = useState<RuntimeMode>('preview');
  const serverStatus = initialStatus;

  // On-demand minimal drawers & modals
  const [historyOpen, setHistoryOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  // Sessions & messages
  const [sessions, setSessions] = useState<ChatSession[]>(() => [createEmptySession()]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [quotaError, setQuotaError] = useState<string | null>(null);

  // Admin-gated system prompt & tools
  const [enabledTools, setEnabledTools] = useState<ToolId[]>(
    TOOL_DEFINITIONS.map((t) => t.id)
  );
  const [systemPrompt, setSystemPrompt] = useState(
    '你是 Magpie AI Agent，一位极简、精准、克制的中文智能助手。在天气、数学精算、时区查询或视觉生成场景中优先调用工具，并以结构清晰的 Markdown 输出结果。'
  );

  // Gallery & Lightbox
  const [gallery, setGallery] = useState<GeneratedArtwork[]>(INITIAL_GALLERY);
  const [lightboxArtwork, setLightboxArtwork] = useState<GeneratedArtwork | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const streamTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Subtle ambient cursor aura (100% GPU compositor)
  const mouseX = useMotionValue(720);
  const mouseY = useMotionValue(300);
  const smoothX = useSpring(mouseX, { stiffness: 100, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 100, damping: 24 });
  const ambientBg = useMotionTemplate`radial-gradient(620px circle at ${smoothX}px ${smoothY}px, rgba(56, 189, 248, 0.065), transparent 70%)`;

  const selectedModel = getModelById(selectedModelId);

  // Hydrate client state cleanly via microtask (zero server calls)
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('autostart') === '1') {
          setAuthSession(createAuthSession('guest'));
        } else {
          const savedAuth = sessionStorage.getItem(STORAGE_AUTH_KEY);
          if (savedAuth) {
            setAuthSession(JSON.parse(savedAuth) as AuthSessionState);
          }
        }

        const savedPrompt = localStorage.getItem(STORAGE_SYSPROMPT_KEY);
        if (savedPrompt) setSystemPrompt(savedPrompt);

        const rawSessions = localStorage.getItem(STORAGE_SESSIONS_KEY);
        if (rawSessions) {
          const parsed = JSON.parse(rawSessions) as ChatSession[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSessions(parsed);
            setActiveSessionId(parsed[0].id);
          }
        }
      } catch {
        // Ignore storage restrictions
      }
      setActiveSessionId((prev) => prev || sessions[0]?.id || '');
      setHydrated(true);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (authSession) {
        sessionStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(authSession));
      } else {
        sessionStorage.removeItem(STORAGE_AUTH_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [authSession, hydrated]);

  useEffect(() => {
    if (!hydrated || isSending) return;
    try {
      localStorage.setItem(STORAGE_SESSIONS_KEY, JSON.stringify(sessions.slice(0, 20)));
    } catch {
      // Ignore storage errors
    }
  }, [sessions, isSending, hydrated]);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    };
  }, []);

  const messageCount = activeSession?.messages.length ?? 0;
  useEffect(() => {
    if (messageCount > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messageCount]);

  const handleSaveSystemPrompt = (nextPrompt: string) => {
    setSystemPrompt(nextPrompt);
    try {
      localStorage.setItem(STORAGE_SYSPROMPT_KEY, nextPrompt);
    } catch {
      // Ignore storage errors
    }
  };

  const handleToggleTool = (toolId: ToolId) => {
    setEnabledTools((prev) =>
      prev.includes(toolId)
        ? prev.filter((id) => id !== toolId)
        : [...prev, toolId]
    );
  };

  const handleCreateSession = () => {
    if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    setIsSending(false);
    const fresh = createEmptySession();
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setHistoryOpen(false);
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptySession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (id === activeSession?.id) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  };

  const updateSessionMessages = useCallback(
    (
      sessionId: string,
      updater: (messages: ChatMessage[]) => ChatMessage[],
      newTitle?: string
    ) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                title: newTitle ?? s.title,
                updatedAt: new Date().toISOString(),
                messages: updater(s.messages),
              }
            : s
        )
      );
    },
    []
  );

  const sendMessage = useCallback(
    async (
      overridePrompt?: string,
      baseHistory?: ChatMessage[],
      overrideModelId?: MagpieModelId
    ) => {
      const text = (overridePrompt ?? inputValue).trim();
      if (!text || isSending || !activeSession || !authSession) return;

      const modelSpec = getModelById(overrideModelId ?? selectedModelId);

      // Deduct quota before dispatch (animates the perimeter halo!)
      const quotaCheck = consumeQuota(authSession, modelSpec.quotaCost);
      if (!quotaCheck.allowed) {
        setQuotaError(quotaCheck.reason || '剩余额度不足');
        return;
      }
      setQuotaError(null);
      setAuthSession(quotaCheck.nextSession);

      const targetSessionId = activeSession.id;
      const priorMessages = baseHistory ?? activeSession.messages;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
        createdAt: new Date().toISOString(),
      };

      const assistantMsgId = `a-${Date.now() + 1}`;
      const pendingAssistant: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: new Date().toISOString(),
        isStreaming: true,
        modelLabel: modelSpec.name,
      };

      const sessionTitle =
        priorMessages.length === 0
          ? text.length > 18
            ? `${text.slice(0, 18)}…`
            : text
          : undefined;

      setInputValue('');
      setIsSending(true);

      updateSessionMessages(
        targetSessionId,
        () => [...priorMessages, userMsg, pendingAssistant],
        sessionTitle
      );

      try {
        let returnedTools: ToolCallRecord[] = [];
        let returnedImages: GeneratedArtwork[] = [];
        let fullText = '';
        let modelLabel = modelSpec.name;

        if (runtimeMode === 'preview') {
          // 100% Client-Side Execution — ZERO server traffic, ZERO server CPU!
          const effectivePrompt =
            modelSpec.supportsImageFocus &&
            !/(画|生成|绘制|出图|image|draw)/i.test(text)
              ? `帮我生成一张 ${text}`
              : text;
          const plan = runPreviewAgentTurn(effectivePrompt, enabledTools);
          returnedTools = plan.toolCalls;
          returnedImages = plan.images;
          fullText = plan.content;
        } else {
          // Live Server Mode (only hits network when explicitly switched by Admin)
          const res = await fetch('/api/agent/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messages: [...priorMessages, userMsg].map((m) => ({
                role: m.role,
                content: m.content,
              })),
              enabledTools,
              mode: runtimeMode,
              systemPrompt,
              modelId: modelSpec.id,
            }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || `请求失败 (${res.status})`);
          }
          returnedTools = Array.isArray(data.toolCalls) ? data.toolCalls : [];
          returnedImages = Array.isArray(data.images) ? data.images : [];
          fullText = data.content || '';
          modelLabel = data.modelLabel || modelSpec.name;
        }

        if (returnedTools.length > 0) {
          const runningTools: ToolCallRecord[] = returnedTools.map((t) => ({
            ...t,
            status: 'running',
          }));
          updateSessionMessages(targetSessionId, (msgs) =>
            msgs.map((m) =>
              m.id === assistantMsgId
                ? { ...m, toolCalls: runningTools, modelLabel }
                : m
            )
          );

          await new Promise((r) => setTimeout(r, 320));

          updateSessionMessages(targetSessionId, (msgs) =>
            msgs.map((m) =>
              m.id === assistantMsgId
                ? { ...m, toolCalls: returnedTools, modelLabel }
                : m
            )
          );
        }

        if (returnedImages.length > 0) {
          setGallery((prev) => [...returnedImages, ...prev]);
        }

        if (!fullText) {
          updateSessionMessages(targetSessionId, (msgs) =>
            msgs.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    content: '',
                    images: returnedImages,
                    isStreaming: false,
                    modelLabel,
                  }
                : m
            )
          );
          setIsSending(false);
          return;
        }

        let cursor = 0;
        const stepSize = Math.max(4, Math.ceil(fullText.length / 32));

        await new Promise<void>((resolve) => {
          if (streamTimerRef.current) clearInterval(streamTimerRef.current);
          streamTimerRef.current = setInterval(() => {
            cursor = Math.min(fullText.length, cursor + stepSize);
            const slice = fullText.slice(0, cursor);
            const done = cursor >= fullText.length;

            updateSessionMessages(targetSessionId, (msgs) =>
              msgs.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: slice,
                      images: done ? returnedImages : undefined,
                      isStreaming: !done,
                      modelLabel,
                    }
                  : m
              )
            );

            if (done) {
              if (streamTimerRef.current) {
                clearInterval(streamTimerRef.current);
                streamTimerRef.current = null;
              }
              resolve();
            }
          }, 20);
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : '发送消息时出现错误';
        updateSessionMessages(targetSessionId, (msgs) =>
          msgs.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: '',
                  error: message,
                  isStreaming: false,
                }
              : m
          )
        );
      } finally {
        setIsSending(false);
      }
    },
    [
      activeSession,
      authSession,
      enabledTools,
      inputValue,
      isSending,
      runtimeMode,
      selectedModelId,
      systemPrompt,
      updateSessionMessages,
    ]
  );

  const handleRegenerateMessage = (assistantIndex: number) => {
    if (!activeSession || isSending) return;
    const precedingUser = activeSession.messages[assistantIndex - 1];
    if (!precedingUser || precedingUser.role !== 'user') return;
    const trimmedHistory = activeSession.messages.slice(0, assistantIndex - 1);
    sendMessage(precedingUser.content, trimmedHistory);
  };

  const handleRefineImageInChat = (artwork: GeneratedArtwork) => {
    setGalleryOpen(false);
    setSelectedModelId('magpie-vision-x');
    setInputValue(`参考「${artwork.title}」，重新生成一版更具深邃电影光影的画面：`);
    setTimeout(() => textareaRef.current?.focus(), 140);
  };

  const isEmptyChat = !activeSession || activeSession.messages.length === 0;

  if (!hydrated) {
    return <div className="min-h-dvh w-full bg-[#06070A]" />;
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <AnimatePresence mode="wait">
        {!authSession ? (
          <AccessGate
            key="access-gate"
            onAuthenticated={(session) => {
              setAuthSession(session);
              setQuotaError(null);
            }}
          />
        ) : (
          <m.div
            key="obsidian-workspace"
            initial={{ opacity: 0, scale: 0.985, filter: 'blur(8px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            onPointerMove={(e) => {
              mouseX.set(e.clientX);
              mouseY.set(e.clientY);
            }}
            className="relative h-dvh w-full flex flex-col overflow-hidden bg-[#06070A] text-slate-100"
          >
            {/* Interactive Ambient Cursor Glow */}
            <m.div
              aria-hidden="true"
              style={{ background: ambientBg }}
              className="pointer-events-none fixed inset-0 z-0"
            />

            {/* Ultra-Minimal Top Navigation Bar */}
            <header className="relative z-20 h-14 shrink-0 px-3.5 sm:px-6 flex items-center justify-between gap-4 border-b border-white/[0.06] bg-[#06070A]/75 backdrop-blur-xl">
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  aria-label="打开历史会话抽屉"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                >
                  <PanelLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleCreateSession}
                  className="flex items-center gap-2 group whitespace-nowrap shrink-0"
                >
                  <span className="w-6 h-6 rounded-lg bg-white/[0.08] border border-white/[0.1] flex items-center justify-center text-sky-300 group-hover:border-sky-400/40 transition-colors">
                    <Feather className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span className="font-display font-semibold text-sm tracking-tight text-white">
                    Magpie
                  </span>
                </button>
              </div>

              <div className="hidden md:block text-xs text-slate-500 truncate max-w-xs">
                {!isEmptyChat ? activeSession.title : ''}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setGalleryOpen(true)}
                  aria-label="打开视觉作品画廊"
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>画廊</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAdminModalOpen(true)}
                  aria-label={`当前身份：${authSession.label}，点击管理权限与系统提示词`}
                  className={cn(
                    'inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0',
                    authSession.role === 'admin'
                      ? 'bg-sky-400/12 border-sky-400/35 text-sky-200 hover:bg-sky-400/18'
                      : 'bg-white/[0.03] border-white/[0.1] text-slate-200 hover:bg-white/[0.07]'
                  )}
                >
                  {authSession.role === 'admin' ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3 h-3 text-slate-400" aria-hidden="true" />
                  )}
                  <span>{authSession.label}</span>
                </button>
              </div>
            </header>

            {/* Main Single-Canvas Focus Area */}
            <main className="relative z-10 flex-1 min-h-0 flex flex-col">
              {isEmptyChat ? (
                <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pb-8">
                  <div className="w-full max-w-3xl space-y-8">
                    <m.div
                      initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      className="text-center space-y-3"
                    >
                      <h1 className="font-display text-3xl sm:text-[42px] font-semibold tracking-tight text-white leading-[1.16] [text-wrap:balance]">
                        你好，此刻想探索什么？
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-400">
                        {selectedModel.name} · {selectedModel.tagline}
                      </p>
                    </m.div>

                    <m.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <QuotaHaloComposer
                        value={inputValue}
                        onChange={(v) => {
                          setInputValue(v);
                          if (quotaError) setQuotaError(null);
                        }}
                        onSubmit={() => sendMessage()}
                        isSending={isSending}
                        selectedModel={selectedModel}
                        onSelectModel={setSelectedModelId}
                        authSession={authSession}
                        quotaError={quotaError}
                        onOpenAuthUpgrade={() => setAdminModalOpen(true)}
                        onResetPreviewQuota={() => {
                          setAuthSession(createAuthSession(authSession.role));
                          setQuotaError(null);
                        }}
                        textareaRef={textareaRef}
                      />
                    </m.div>

                    <m.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="flex flex-wrap items-center justify-center gap-2.5"
                    >
                      {QUICK_STARTERS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <m.button
                            key={item.label}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.97 }}
                            type="button"
                            onClick={() => {
                              setSelectedModelId(item.modelId);
                              sendMessage(item.prompt, undefined, item.modelId);
                            }}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] hover:border-white/[0.16] transition-colors whitespace-nowrap"
                          >
                            <Icon className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </m.button>
                        );
                      })}
                    </m.div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex-1 overflow-y-auto custom-scrollbar">
                    <div
                      data-testid="chat-message-list"
                      className="max-w-3xl mx-auto px-4 sm:px-6 py-7 space-y-8"
                    >
                      {activeSession.messages.map((msg, idx) => (
                        <MessageBubble
                          key={msg.id}
                          message={msg}
                          onSelectImage={setLightboxArtwork}
                          onRegenerate={
                            msg.role === 'assistant'
                              ? () => handleRegenerateMessage(idx)
                              : undefined
                          }
                        />
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                  </div>

                  <div className="shrink-0 px-3.5 sm:px-6 pb-4 sm:pb-6 pt-2 bg-gradient-to-t from-[#06070A] via-[#06070A]/95 to-transparent">
                    <QuotaHaloComposer
                      value={inputValue}
                      onChange={(v) => {
                        setInputValue(v);
                        if (quotaError) setQuotaError(null);
                      }}
                      onSubmit={() => sendMessage()}
                      isSending={isSending}
                      selectedModel={selectedModel}
                      onSelectModel={setSelectedModelId}
                      authSession={authSession}
                      quotaError={quotaError}
                      onOpenAuthUpgrade={() => setAdminModalOpen(true)}
                      onResetPreviewQuota={() => {
                        setAuthSession(createAuthSession(authSession.role));
                        setQuotaError(null);
                      }}
                      textareaRef={textareaRef}
                    />
                  </div>
                </>
              )}
            </main>

            {/* Left Slide-Over Minimal History Drawer */}
            <AnimatePresence>
              {historyOpen && (
                <m.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setHistoryOpen(false)}
                  className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm"
                >
                  <m.aside
                    initial={{ x: -290 }}
                    animate={{ x: 0 }}
                    exit={{ x: -290 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                    onClick={(e) => e.stopPropagation()}
                    aria-label="历史会话抽屉"
                    className="w-[280px] max-w-[84vw] h-full bg-[#0B0E14] border-r border-white/[0.08] flex flex-col shadow-2xl"
                  >
                    <div className="h-14 px-4 flex items-center justify-between border-b border-white/[0.07]">
                      <span className="font-display font-semibold text-sm text-white">
                        会话记录
                      </span>
                      <button
                        type="button"
                        onClick={() => setHistoryOpen(false)}
                        aria-label="关闭历史会话"
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06]"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="p-3">
                      <button
                        type="button"
                        onClick={handleCreateSession}
                        className="w-full h-10 rounded-xl bg-white text-slate-950 hover:bg-slate-100 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>新建对话</span>
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar px-2.5 pb-4 space-y-1">
                      {sessions.map((session) => {
                        const active = session.id === activeSession?.id;
                        return (
                          <div
                            key={session.id}
                            className={cn(
                              'group flex items-center gap-1 rounded-xl transition-colors',
                              active
                                ? 'bg-white/[0.08] text-white'
                                : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSessionId(session.id);
                                setHistoryOpen(false);
                              }}
                              className="flex-1 min-w-0 text-left px-3 py-2.5 rounded-xl"
                            >
                              <div className="text-xs font-medium truncate">
                                {session.title}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                                {session.messages.length} 条消息 ·{' '}
                                {formatSessionTime(session.updatedAt)}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSession(session.id)}
                              aria-label={`删除会话：${session.title}`}
                              className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 mr-1.5 w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div className="p-3.5 border-t border-white/[0.07]">
                      <button
                        type="button"
                        onClick={() => {
                          setHistoryOpen(false);
                          setAuthSession(null);
                        }}
                        className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs text-slate-400 hover:text-white hover:bg-white/[0.05] transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>切换通行身份</span>
                      </button>
                    </div>
                  </m.aside>
                </m.div>
              )}
            </AnimatePresence>

            {/* Right Slide-Over Minimal Visual Gallery Drawer (100% Client Canvas Art) */}
            <AnimatePresence>
              {galleryOpen && (
                <m.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setGalleryOpen(false)}
                  className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm flex justify-end"
                >
                  <m.aside
                    initial={{ x: 380 }}
                    animate={{ x: 0 }}
                    exit={{ x: 380 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                    onClick={(e) => e.stopPropagation()}
                    aria-label="视觉作品画廊抽屉"
                    className="w-[380px] max-w-[90vw] h-full bg-[#0B0E14] border-l border-white/[0.08] flex flex-col shadow-2xl"
                  >
                    <div className="h-14 px-5 flex items-center justify-between border-b border-white/[0.07]">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-semibold text-sm text-white">
                          视觉画廊
                        </span>
                        <span className="text-xs font-mono text-slate-500 tabular-nums">
                          {gallery.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setGalleryOpen(false)}
                        aria-label="关闭视觉画廊"
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06]"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3.5">
                      {gallery.map((art) => (
                        <button
                          key={art.id}
                          type="button"
                          onClick={() => setLightboxArtwork(art)}
                          aria-label={`预览作品：${art.title}`}
                          className="group block w-full text-left rounded-2xl overflow-hidden border border-white/[0.08] bg-white/[0.02] hover:border-white/[0.18] transition-colors"
                        >
                          <div className="relative aspect-[16/10] w-full overflow-hidden">
                            <ResilientImage
                              src={art.imageUrl}
                              alt={art.prompt}
                              title={art.title}
                              seed={art.seed}
                              className="w-full h-full"
                              imageClassName="group-hover:scale-[1.04] transition-transform duration-700"
                            />
                          </div>
                          <div className="px-3.5 py-2.5">
                            <div className="text-xs font-medium text-slate-100 truncate">
                              {art.title}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                              {art.style} · {art.aspectRatio}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </m.aside>
                </m.div>
              )}
            </AnimatePresence>

            {/* Dynamically Loaded Modals (Zero Initial Bundle Overhead) */}
            {adminModalOpen && (
              <AdminSystemPromptModal
                open={adminModalOpen}
                onClose={() => setAdminModalOpen(false)}
                authSession={authSession}
                onUpgradeAuth={(next) => {
                  setAuthSession(next);
                  setQuotaError(null);
                }}
                onLogoutToGate={() => setAuthSession(null)}
                systemPrompt={systemPrompt}
                onSaveSystemPrompt={handleSaveSystemPrompt}
                enabledTools={enabledTools}
                onToggleTool={handleToggleTool}
                runtimeMode={runtimeMode}
                onChangeRuntimeMode={setRuntimeMode}
                serverStatus={serverStatus}
              />
            )}

            {lightboxArtwork && (
              <ImageLightbox
                artwork={lightboxArtwork}
                onClose={() => setLightboxArtwork(null)}
                onRefineInChat={handleRefineImageInChat}
              />
            )}
          </m.div>
        )}
      </AnimatePresence>
    </LazyMotion>
  );
}
