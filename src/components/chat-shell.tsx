"use client";

import React, { Fragment, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn, formatTime } from "@/lib/utils";
import { VoiceOrb } from "@/components/voice-orb";
import {
  IconBrain,
  IconPlus,
  IconSearch,
  IconSend,
  IconSettings,
  IconThread
} from "@/components/icons";

type BuddyPreset = {
  id: string;
  label: string;
  description: string;
};

const BUDDY_PRESETS: BuddyPreset[] = [
  {
    id: "default",
    label: "Buddy",
    description: "Prompt engineering coach"
  }
];

type MainThread = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

type BuddyThread = {
  id: string;
  title: string;
  mainThreadId?: string | null;
  createdAt: string;
  updatedAt: string;
};

type MainMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  images?: string | null;
  createdAt: string;
};

type BuddyMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  rendered: string | null;
  rawJson: string | null;
  createdAt: string;
};

type ParsedBuddyJson = {
  technique?: string;
  advice?: string;
  next_step_prompt?: string;
  skip_ai_flag?: {
    flagged: boolean;
    trigger: string | null;
    reason: string | null;
  };
  highlight_controls?: string[];
};

const parseBuddyRawJson = (raw: string | null): ParsedBuddyJson | null => {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ParsedBuddyJson;
  } catch {
    return null;
  }
};

type ModelOption = {
  id: string;
  label: string;
  provider: "gemini" | "openai" | "openrouter" | "anthropic";
  supportsVision: boolean;
};

type UploadedImage = {
  fileId: string;
  path: string;
  relativePath: string;
  mimeType: string;
  originalName?: string;
  localUrl?: string;
};

type HighlightedControl = "model" | "reasoning" | "search" | "upload" | "deep_research" | "image_generation" | "code_execution";

const fetchJson = async <T,>(url: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(url, init);

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error ?? `Request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
};

export function ChatShell() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [threads, setThreads] = useState<MainThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string>("");
  const [messages, setMessages] = useState<MainMessage[]>([]);

  const [activeBuddyThread, setActiveBuddyThread] = useState<BuddyThread | null>(null);
  const [selectedBuddyThreadId, setSelectedBuddyThreadId] = useState<string>("");
  const [buddyMessages, setBuddyMessages] = useState<BuddyMessage[]>([]);

  const [models, setModels] = useState<ModelOption[]>([]);
  const [model, setModel] = useState("gemini-2.5-flash");
  const [reasoningLevel, setReasoningLevel] = useState<"off" | "standard" | "extended">("off");
  const reasoning = reasoningLevel !== "off";
  const [search, setSearch] = useState(false);
  const [deepResearch, setDeepResearch] = useState(false);
  const [imageGeneration, setImageGeneration] = useState(false);
  const [codeExecution, setCodeExecution] = useState(false);
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const [isBuddyActive, setIsBuddyActive] = useState(false);
  const lastBuddyMessageRef = useRef<HTMLDivElement>(null);

  const activeBuddyPreset = BUDDY_PRESETS[0];
  const cycleBuddyPreset = (_direction: 1 | -1) => {
    // Single Buddy identity for now; keep the handler no-op until multiple personas return.
  };

  const [mainDraft, setMainDraft] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [buddyDraft, setBuddyDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [pendingBuddy, setPendingBuddy] = useState(false);
  const [controlActions, setControlActions] = useState<string[]>([]);
  const [highlightedControls, setHighlightedControls] = useState<HighlightedControl[]>([]);
  const [hoveredControl, setHoveredControl] = useState<HighlightedControl | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  /* Pulse the buddy orb while thinking and briefly when a new buddy message lands */
  const prevBuddyCountRef = useRef(0);

  useEffect(() => {
    if (pendingBuddy) {
      setIsBuddyActive(true);
    } else {
      const newCount = buddyMessages.length;
      if (newCount > prevBuddyCountRef.current && prevBuddyCountRef.current > 0) {
        setIsBuddyActive(true);
        const timer = setTimeout(() => {
          setIsBuddyActive(false);
        }, 2000);
        prevBuddyCountRef.current = newCount;
        return () => clearTimeout(timer);
      }
      prevBuddyCountRef.current = newCount;
      setIsBuddyActive(false);
    }
  }, [pendingBuddy, buddyMessages.length]);

  useEffect(() => {
    if (lastBuddyMessageRef.current) {
      lastBuddyMessageRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [buddyMessages.length]);

  const [uploads, setUploads] = useState<UploadedImage[]>([]);
  const uploadFileInputRef = useRef<HTMLInputElement>(null);
  const uploadPhotoInputRef = useRef<HTMLInputElement>(null);

  const logControlAction = (action: string) => {
    setControlActions((previous) => [...previous.slice(-14), `${new Date().toISOString()}: ${action}`]);
  };

  /* Close model drop-up on outside click */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setShowModelMenu(false);
      }
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target as Node)) {
        setShowPlusMenu(false);
      }
    };
    if (showModelMenu || showPlusMenu) {
      document.addEventListener("mousedown", handler);
    }
    return () => document.removeEventListener("mousedown", handler);
  }, [showModelMenu, showPlusMenu]);

  /* Model grouping for the drop-up */
  const MODEL_CATEGORIES = useMemo(() => {
    const grouped: Record<string, ModelOption[]> = {};
    for (const m of models) {
      const cat = m.provider === "gemini" ? "Gemini" : m.provider;
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(m);
    }
    return grouped;
  }, [models]);

  const REASONING_OPTIONS: { value: "off" | "standard" | "extended"; label: string; description: string }[] = [
    { value: "off", label: "Instant", description: "No extra thinking" },
    { value: "standard", label: "Thinking", description: "Thinks for better answers" },
    { value: "extended", label: "Deep thinking", description: "Thinks much longer" },
  ];

  const currentModelLabel = models.find((m) => m.id === model)?.label ?? model;
  const currentReasoningLabel = REASONING_OPTIONS.find((r) => r.value === reasoningLevel)?.label ?? "Instant";

  const latestBuddyMessage = useMemo(() => {
    return [...buddyMessages].reverse().find((message) => message.role === "assistant") ?? null;
  }, [buddyMessages]);

  const isHighlighted = (control: HighlightedControl) => highlightedControls.includes(control) || hoveredControl === control;

  const highlightedClass = (control: HighlightedControl) =>
    isHighlighted(control) ? "ring-2 ring-[#C49B76] bg-[#EDE4D8] text-[#302B25]" : "";

  const loadMainMessages = async (threadId: string) => {
    const payload = await fetchJson<{ messages: MainMessage[] }>(`/api/threads/${threadId}/messages`);
    setMessages(payload.messages);
  };

  const loadBuddyForMainThread = async (threadId: string) => {
    const payload = await fetchJson<{ buddyThread: BuddyThread; messages: BuddyMessage[] }>(
      `/api/threads/${threadId}/buddy`
    );

    setActiveBuddyThread(payload.buddyThread);
    setSelectedBuddyThreadId(payload.buddyThread.id);
    setBuddyMessages(payload.messages);
    return payload.buddyThread.id;
  };

  const createMainThread = async () => {
    const payload = await fetchJson<{ thread: MainThread }>("/api/threads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New thread" })
    });

    setThreads((previous) => [payload.thread, ...previous]);
    setSelectedThreadId(payload.thread.id);
    setMessages([]);
    await loadBuddyForMainThread(payload.thread.id);
    return payload.thread.id;
  };

  const renameThread = async (id?: string) => {
    const threadId = id || selectedThreadId;
    if (!threadId) return;

    const current = threads.find((thread) => thread.id === threadId);
    const nextTitle = window.prompt("Rename thread", current?.title ?? "New thread");

    if (!nextTitle || !nextTitle.trim()) return;

    const payload = await fetchJson<{ thread: MainThread }>(`/api/threads/${threadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: nextTitle.trim() })
    });

    setThreads((previous) =>
      previous.map((thread) => (thread.id === threadId ? payload.thread : thread))
    );
  };

  const deleteThread = async (id?: string) => {
    const threadId = id || selectedThreadId;
    if (!threadId) return;

    const confirmed = window.confirm("Delete this thread?");
    if (!confirmed) return;

    await fetchJson<{ ok: boolean }>(`/api/threads/${threadId}`, { method: "DELETE" });

    const remaining = threads.filter((thread) => thread.id !== threadId);
    setThreads(remaining);

    if (threadId === selectedThreadId) {
      if (remaining.length === 0) {
        await createMainThread();
        return;
      }

      const nextId = remaining[0].id;
      setSelectedThreadId(nextId);
      await loadMainMessages(nextId);
      await loadBuddyForMainThread(nextId);
    }
  };

  useEffect(() => {
    const bootstrap = async () => {
      setLoading(true);
      setError(null);

      try {
        const [threadPayload, modelPayload] = await Promise.all([
          fetchJson<{ threads: MainThread[] }>("/api/threads"),
          fetchJson<{
            models: ModelOption[];
            routing?: {
              capabilities?: {
                main_chat?: { provider: ModelOption["provider"]; model: string };
              };
            };
          }>("/api/models")
        ]);

        const mainChatProvider = modelPayload.routing?.capabilities?.main_chat?.provider;
        const routedMainModel = modelPayload.routing?.capabilities?.main_chat?.model;
        const visibleModels = mainChatProvider
          ? modelPayload.models.filter((entry) => entry.provider === mainChatProvider)
          : modelPayload.models;

        setModels(visibleModels);
        if (visibleModels.length > 0) {
          setModel((previous) => {
            if (visibleModels.some((entry) => entry.id === previous)) {
              return previous;
            }
            if (routedMainModel && visibleModels.some((entry) => entry.id === routedMainModel)) {
              return routedMainModel;
            }
            return visibleModels[0].id;
          });
        }

        let mainThreads = threadPayload.threads;

        if (mainThreads.length === 0) {
          const id = await createMainThread();
          mainThreads = [{ id, title: "New thread", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
        }

        setThreads(threadPayload.threads.length > 0 ? threadPayload.threads : mainThreads);

        const mainSelected = (threadPayload.threads[0]?.id ?? mainThreads[0]?.id) || "";

        setSelectedThreadId(mainSelected);

        if (mainSelected) {
          await loadMainMessages(mainSelected);
          await loadBuddyForMainThread(mainSelected);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load workspace.");
      } finally {
        setLoading(false);
      }
    };

    void bootstrap();
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("buddy_ai_prefs") ?? localStorage.getItem("ai_tutor_prefs");
      if (!raw) return;

      const parsed = JSON.parse(raw) as {
        model?: string;
        reasoningLevel?: "off" | "standard" | "extended";
        search?: boolean;
        deepResearch?: boolean;
        codeExecution?: boolean;
      };

      if (parsed.model) setModel(parsed.model);
      if (parsed.reasoningLevel) setReasoningLevel(parsed.reasoningLevel);
      if (typeof parsed.search === "boolean") setSearch(parsed.search);
      if (typeof parsed.deepResearch === "boolean") setDeepResearch(parsed.deepResearch);
      if (typeof parsed.codeExecution === "boolean") setCodeExecution(parsed.codeExecution);
    } catch {
      // Ignore invalid local preferences.
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "buddy_ai_prefs",
      JSON.stringify({ model, reasoningLevel, search, deepResearch, codeExecution })
    );
  }, [model, reasoningLevel, search, deepResearch, codeExecution]);

  const handleThreadSelect = async (threadId: string) => {
    setSelectedThreadId(threadId);
    await loadMainMessages(threadId);
    await loadBuddyForMainThread(threadId);
  };

  const handleUpload = async (file: File | undefined, mode: "file" | "photo") => {
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    const payload = await fetchJson<UploadedImage>("/api/upload/image", {
      method: "POST",
      body: formData
    });

    try {
      if (file.type.startsWith("image/")) {
        payload.localUrl = URL.createObjectURL(file);
      }
    } catch (_) { }

    setUploads((previous) => [...previous, payload]);
    logControlAction(mode === "photo" ? `upload_photo:${file.name}` : `upload_file:${file.name}`);
  };

  const buildUiContextPayload = () => ({
    selectedModel: model,
    reasoningEnabled: reasoning,
    reasoningLevel,
    searchEnabled: search,
    deepResearchEnabled: deepResearch,
    imageGenerationEnabled: imageGeneration,
    codeExecutionEnabled: codeExecution,
    availableTools: [
      "model_selector",
      "reasoning_toggle",
      "search_toggle",
      "upload_file",
      "upload_photo",
      "deep_research_toggle",
      "image_generation_toggle",
      "code_execution_toggle"
    ],
    uploadedImageCount: uploads.filter((item) => item.mimeType.startsWith("image/")).length,
    uploadedFileCount: uploads.filter((item) => !item.mimeType.startsWith("image/")).length,
    recentActions: controlActions.slice(-8)
  });

  const submitMainMessage = async () => {
    if (!mainDraft.trim() || pending) return;

    setPending(true);
    setPendingBuddy(true);
    setError(null);

    try {
      const threadId = selectedThreadId || (await createMainThread());
      const draft = mainDraft.trim();
      setMainDraft("");

      const optimisticUser: MainMessage = {
        id: `temp-user-${Date.now()}`,
        role: "user",
        content: draft,
        createdAt: new Date().toISOString()
      };
      const optimisticAssistant: MainMessage = {
        id: `temp-assistant-${Date.now()}`,
        role: "assistant",
        content: "Working...",
        createdAt: new Date().toISOString()
      };
      setMessages((previous) => [...previous, optimisticUser, optimisticAssistant]);

      const payload = await fetchJson<{
        messages: MainMessage[];
        buddyMessages: BuddyMessage[];
        buddyThreadId: string;
        buddyHighlightControls?: HighlightedControl[];
      }>("/api/chat/main", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId,
          message: draft,
          model,
          reasoning,
          reasoningLevel,
          search,
          deepResearch,
          imageGeneration,
          codeExecution,
          images: uploads.map((item) => ({
            fileId: item.fileId,
            relativePath: item.relativePath,
            mimeType: item.mimeType
          })).filter((item) => item.mimeType.startsWith("image/")),
          files: uploads
            .map((item) => ({
              fileId: item.fileId,
              relativePath: item.relativePath,
              mimeType: item.mimeType,
              originalName: item.originalName
            }))
            .filter((item) => !item.mimeType.startsWith("image/")),
          uiContext: buildUiContextPayload()
        })
      });

      setMessages(payload.messages);
      setBuddyMessages(payload.buddyMessages);
      setSelectedBuddyThreadId(payload.buddyThreadId);
      setHighlightedControls(payload.buddyHighlightControls ?? []);
      if ((payload.buddyHighlightControls ?? []).length > 0) {
        setTimeout(() => {
          setHighlightedControls([]);
        }, 7000);
      }
      setUploads([]);
      const refreshed = await fetchJson<{ threads: MainThread[] }>("/api/threads");
      setThreads(refreshed.threads);
      await loadBuddyForMainThread(threadId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message.");
      if (selectedThreadId) {
        await loadMainMessages(selectedThreadId);
        await loadBuddyForMainThread(selectedThreadId);
      }
    } finally {
      setPending(false);
      setPendingBuddy(false);
    }
  };

  const submitBuddyMessage = async () => {
    if (!buddyDraft.trim() || pendingBuddy) return;

    setPendingBuddy(true);
    setError(null);

    try {
      const buddyThreadId = selectedBuddyThreadId
        ? selectedBuddyThreadId
        : selectedThreadId
          ? await loadBuddyForMainThread(selectedThreadId)
          : "";
      if (!buddyThreadId) {
        throw new Error("No buddy thread found for selected chat thread.");
      }
      const optimisticUser: BuddyMessage = {
        id: `temp-buddy-user-${Date.now()}`,
        role: "user",
        content: buddyDraft.trim(),
        rendered: null,
        rawJson: null,
        createdAt: new Date().toISOString()
      };
      const optimisticAssistant: BuddyMessage = {
        id: `temp-buddy-assistant-${Date.now()}`,
        role: "assistant",
        content: "Buddy is thinking...",
        rendered: null,
        rawJson: null,
        createdAt: new Date().toISOString()
      };
      setBuddyMessages((previous) => [...previous, optimisticUser, optimisticAssistant]);

      const payload = await fetchJson<{
        messages: BuddyMessage[];
        highlightControls?: HighlightedControl[];
      }>("/api/chat/buddy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buddyThreadId,
          userMessage: buddyDraft.trim(),
          model,
          reasoning,
          reasoningLevel,
          search,
          deepResearch,
          uiContext: buildUiContextPayload()
        })
      });

      setBuddyMessages(payload.messages);
      setHighlightedControls(payload.highlightControls ?? []);
      if ((payload.highlightControls ?? []).length > 0) {
        setTimeout(() => {
          setHighlightedControls([]);
        }, 7000);
      }
      setBuddyDraft("");
      if (selectedThreadId) {
        await loadBuddyForMainThread(selectedThreadId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to message Buddy.");
      if (selectedThreadId) {
        await loadBuddyForMainThread(selectedThreadId);
      }
    } finally {
      setPendingBuddy(false);
    }
  };


  /* ── Helper: selected thread title for top bar ── */
  const selectedThread = threads.find((t) => t.id === selectedThreadId);
  const selectedBuddyThread = activeBuddyThread;

  /* ── Helper: render Buddy card for right-sidebar AND mobile main feed ── */
  const renderBuddyCard = (msg: BuddyMessage, isLast: boolean, isMobileOnly: boolean) => {
    const parsed = parseBuddyRawJson(msg.rawJson);
    const technique = parsed?.technique || "";
    const advice = parsed?.advice && parsed.advice !== "no advice" ? parsed.advice : msg.content;
    const nextStep = parsed?.next_step_prompt || "";
    const highlights = parsed?.highlight_controls || [];
    const skipAiFlag = parsed?.skip_ai_flag;

    return (
      <div key={msg.id} ref={isLast && !isMobileOnly ? lastBuddyMessageRef : null} className={cn("rounded-2xl border border-[#DFDCD5] bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-3", isMobileOnly ? "lg:hidden mx-auto mt-4 w-full" : "")}>
        {isMobileOnly && (
          <div className="flex items-center gap-1.5 border-b border-[#F2ECE4] pb-2 mb-2">
            <p className="text-[11px] font-bold tracking-widest text-[#8D6B4D] uppercase">
              {activeBuddyPreset.label} says
            </p>
          </div>
        )}

        {/* Section 1: Feedback */}
        <div className="space-y-2">
          {technique && !isMobileOnly && (
            <div className="flex items-center gap-1.5 border-b border-[#F2ECE4] pb-2">
              <span className="text-[12px] leading-snug">💡</span>
              <p className="text-[11px] font-bold tracking-widest text-[#8D6B4D] uppercase">
                Feedback: {technique}
              </p>
            </div>
          )}
          {technique && isMobileOnly && (
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] leading-snug">💡</span>
              <p className="text-[10px] font-bold tracking-widest text-[#8D6B4D] uppercase">
                Feedback: {technique}
              </p>
            </div>
          )}

          {skipAiFlag?.flagged && (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-[#DCA8A8]/60 bg-[#FBF4F4] px-2 py-1 mb-1">
              <span className="text-[11px] leading-none mb-[1px]">⚠️</span>
              <p className="text-[9px] font-bold tracking-widest text-[#B24C3D] uppercase">
                Exercise Caution
              </p>
            </div>
          )}

          <div className="prose prose-sm prose-gray max-w-none text-[14px] leading-relaxed text-[#554A40] prose-p:my-2.5 prose-p:leading-relaxed prose-pre:bg-[#EBE7E0] prose-pre:text-[#302B25] prose-pre:border prose-pre:border-[#DFDCD5] prose-pre:rounded-xl break-words">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {advice}
            </ReactMarkdown>
          </div>
        </div>

        {/* Section 2: Tool Use (Highlighted controls badges) */}
        {highlights.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-[#F2ECE4]">
            <p className="text-[10px] font-bold tracking-widest text-[#8D6B4D] uppercase">
              🔧 Tool Use
            </p>
            <div className="flex flex-wrap gap-1.5">
              {highlights.map((ctrl) => {
                let tooltip = "";
                switch (ctrl) {
                  case "search": tooltip = "Search the web for up-to-date information to ground the response."; break;
                  case "reasoning": tooltip = "Enable thinking mode to let the AI process complex logic step-by-step."; break;
                  case "image_generation": tooltip = "Generate images from text prompts using Gemini's image model."; break;
                  case "deep_research": tooltip = "Conduct an extensive, multi-step search to compile thorough answers."; break;
                  case "upload": tooltip = "Attach files or images for the AI to analyze and reference."; break;
                  case "model": tooltip = "Switch between different AI models (like Flash for speed or Pro for reasoning)."; break;
                  default: tooltip = "Use this tool to improve the prompt."; break;
                }
                return (
                  <span
                    key={ctrl}
                    onMouseEnter={() => setHoveredControl(ctrl as HighlightedControl)}
                    onMouseLeave={() => setHoveredControl(null)}
                    className="group relative inline-flex cursor-help items-center rounded-md bg-[#F2ECE4] px-2 py-1 text-[9px] font-bold text-[#8D6B4D] uppercase tracking-wider hover:bg-[#EAE4DC] transition-colors"
                  >
                    Try toggling {ctrl.replace("_", " ")}
                    {/* Instant Custom Tooltip */}
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 w-[180px] -translate-x-1/2 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                      <div className="rounded-md bg-[#302B25] px-2 py-1.5 text-center text-[10.5px] font-medium leading-[1.3] normal-case tracking-normal text-white shadow-xl shadow-black/10">
                        {tooltip}
                      </div>
                      <div className="mx-auto h-0 w-0 border-l-[4px] border-r-[4px] border-t-[4px] border-l-transparent border-r-transparent border-t-[#302B25]" />
                    </div>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 3: Suggested Prompt — clickable card to populate main chat */}
        {nextStep && (
          <div className="pt-1">
            <p className="text-[10px] font-bold tracking-widest text-[#8D6B4D] uppercase mb-1">
              ✍️ Suggested Prompt
            </p>
            <button
              onClick={() => setMainDraft(nextStep)}
              className="group mt-1 w-full rounded-xl border border-[#C49B76]/40 bg-gradient-to-br from-[#FAF7F2] to-[#F5EFE6] p-3.5 text-left transition-all hover:border-[#C49B76] hover:shadow-md active:scale-[0.98]"
              title="Click to use this prompt"
            >
              <div className="flex items-center gap-1.5 mb-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-[#A07B59]"><polyline points="9 18 15 12 9 6" /></svg>
                <p className="text-[9px] font-black uppercase tracking-[0.15em] text-[#A07B59]">
                  Try this next
                </p>
              </div>
              <p className="whitespace-pre-wrap break-words text-[11px] leading-relaxed text-[#554A40] group-hover:text-[#302B25]">
                {nextStep}
              </p>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-app min-h-0 w-full bg-[#EBE7E0] font-[family-name:var(--font-ui)] overflow-hidden">

      {/* ── Left Sidebar Overlay for Mobile ── */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px] transition-opacity md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* ── Left Sidebar ── */}
      <aside
        className={cn(
          "no-scrollbar flex w-[260px] shrink-0 flex-col overflow-y-auto bg-[#EBE7E0] px-4 pt-[calc(var(--safe-top)+1rem)] pb-[calc(var(--safe-bottom)+1rem)] text-[13px] text-[#554A40] md:p-4",
          "fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 shadow-2xl md:shadow-none",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* App Header */}
        <div className="mb-5 flex items-center gap-2.5 pl-1 pt-2">
          <div className="flex h-7 w-7 items-center justify-center rounded bg-[#C49B76] text-white shadow-sm font-semibold">
            A
          </div>
          <p className="text-[14px] font-semibold text-[#302B25]">buddy.ai</p>
        </div>

        {/* New Thread Button */}
        <div className="mb-5 pl-1 pr-1">
          <button
            onClick={() => { void createMainThread(); }}
            className="flex w-full items-center gap-2 rounded-full border border-white bg-[#F9F8F6] px-4 py-2 font-medium text-[#302B25] shadow-sm transition hover:bg-white"
          >
            <IconPlus className="h-4 w-4" />
            New thread
          </button>
        </div>

        {/* Threads Section Header */}
        <div className="mb-2 mt-2 flex items-center justify-between pl-3 pr-2">
          <p className="text-[10px] font-bold tracking-[0.1em] text-[#8C8379] uppercase">THREADS</p>
          <button
            onClick={() => { void createMainThread(); }}
            className="text-[#8C8379] hover:text-[#302B25]"
          >
            <IconPlus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Thread list */}
        <div className="flex-1 space-y-[2px] overflow-y-auto scroll-sidebar pr-1">
          {threads.map((thread) => (
            <div
              key={thread.id}
              className={cn(
                "group flex w-full items-center justify-between rounded-lg px-3 py-1.5 transition-colors",
                selectedThreadId === thread.id
                  ? "bg-[#DFDCD5] text-[#302B25] font-medium"
                  : "text-[#554A40] hover:bg-[#DFDCD5]"
              )}
            >
              <button
                onClick={() => void handleThreadSelect(thread.id)}
                className="flex flex-1 items-center gap-2 overflow-hidden text-left"
              >
                <IconThread className="h-[15px] w-[15px] shrink-0 text-[#8C8379]" />
                <span className="truncate">{thread.title}</span>
              </button>

              <div className="flex shrink-0 items-center justify-end pl-2 ml-auto">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    void deleteThread(thread.id);
                  }}
                  className="hidden group-hover:block transition-colors text-[#8D4C43] hover:text-[#7A3E36] mr-1"
                  title="Delete thread"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /><line x1="10" x2="10" y1="11" y2="17" /><line x1="14" x2="14" y1="11" y2="17" /></svg>
                </button>
                {selectedThreadId === thread.id && (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C49B76] group-hover:hidden" />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Settings */}
        <div className="mt-4 border-t border-[#DFDCD5]/60 pt-3 pl-1 pr-1 pb-1">
          <button
            onClick={() => {
              window.location.href = "/settings";
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-[#554A40] transition hover:bg-[#DFDCD5] hover:text-[#302B25]"
          >
            <IconSettings className="h-4 w-4" />
            Settings
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <main
        className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border-x border-[#DFDCD5] bg-[#FAF9F6]"
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (e.dataTransfer.types.includes("Files")) {
            setIsDragging(true);
          }
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          // only hide if leaving the main container
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsDragging(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            Array.from(e.dataTransfer.files).forEach((file) => {
              const mode = file.type.startsWith("image/") ? "photo" : "file";
              void handleUpload(file, mode);
            });
          }
        }}
      >
        {/* Full-width drag overlay */}
        {isDragging && (
          <div className="absolute inset-0 z-[100] flex items-center justify-center bg-white/60 backdrop-blur-[2px]">
            <div className="flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-[#A07B59] bg-[#FAF9F6] px-16 py-12 shadow-2xl">
              <span className="text-4xl">📥</span>
              <p className="text-[14px] font-bold tracking-widest text-[#8D6B4D] uppercase">Drop files anywhere to upload</p>
            </div>
          </div>
        )}
        {/* Top Navbar */}
        <div className="flex items-end justify-between border-b border-[#DFDCD5] px-4 md:px-8 pt-[calc(var(--safe-top)+0.75rem)] md:pt-6 pb-0">
          <div className="flex gap-3 md:gap-4 items-center">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden pb-3 pr-1 text-[#302B25] hover:opacity-70 transition-opacity"
              title="Open menu"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
            </button>
            <button
              onClick={() => void renameThread()}
              className="flex items-center gap-2 pb-3 border-b-2 border-[#302B25] -mb-[1px] hover:opacity-70 transition-opacity text-left cursor-text"
              title="Click to rename thread"
            >
              <IconThread className="h-[15px] w-[15px] text-[#302B25] hidden sm:block" />
              <p className="max-w-[140px] truncate text-[14px] font-semibold text-[#302B25]">
                {selectedThread?.title ?? "New thread"}
              </p>
            </button>
          </div>
          <div className="flex items-center gap-3 pb-3">
            {deepResearch ? (
              <div className="rounded-full border border-[#CEB28A] bg-[#F2E8D9] px-2.5 py-1 text-[11px] font-semibold text-[#7D5B3A]">
                Deep research
              </div>
            ) : null}
            {imageGeneration ? (
              <div className="rounded-full border border-[#A3C4A3] bg-[#E8F5E8] px-2.5 py-1 text-[11px] font-semibold text-[#3A6B3A]">
                🎨 Image gen
              </div>
            ) : null}
            {codeExecution ? (
              <div className="rounded-full border border-[#9B8EC4] bg-[#EDE8F5] px-2.5 py-1 text-[11px] font-semibold text-[#4A3A7A]">
                ⚡ Code on
              </div>
            ) : null}
            <button
              onClick={() => { void createMainThread(); }}
              className="flex items-center gap-1.5 rounded-md bg-[#A07B59] px-2.5 py-1 text-[12px] font-medium text-white shadow-sm transition hover:bg-[#8D6B4D]"
            >
              <IconPlus className="h-3 w-3" />
              New
            </button>
          </div>
        </div>

        {/* Messages area */}
        <div className="scroll-warm min-h-0 flex-1 overflow-y-auto px-3 md:px-6 py-4 md:py-6 pb-40">
          <div className="mx-auto max-w-[800px] space-y-4">
            {loading && (
              <div className="flex items-center justify-center py-[20vh] text-[#8C8379] text-sm">Loading…</div>
            )}
            {error && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>
            )}
            {messages.map((message, index, arr) => {
              let warningMessage: string | null = null;
              let buddyMessagesForThisRound: BuddyMessage[] = [];

              if (message.role === "assistant" && index > 0) {
                const prevUser = arr[index - 1];
                if (prevUser && prevUser.role === "user") {
                  const buddyUserIndex = buddyMessages.findIndex(
                    (bm) =>
                      bm.role === "user" &&
                      bm.content === prevUser.content &&
                      Math.abs(new Date(bm.createdAt).getTime() - new Date(prevUser.createdAt).getTime()) < 15000
                  );
                  if (buddyUserIndex !== -1 && buddyMessages[buddyUserIndex + 1]) {
                    const buddyResponse = buddyMessages[buddyUserIndex + 1];
                    if (buddyResponse.role === "assistant" && buddyResponse.rawJson) {
                      const parsed = parseBuddyRawJson(buddyResponse.rawJson);
                      if (parsed?.skip_ai_flag?.flagged && parsed.skip_ai_flag.reason) {
                        warningMessage = parsed.skip_ai_flag.reason;
                      }
                    }

                    // Collect mobile buddy cards
                    for (let i = buddyUserIndex + 1; i < buddyMessages.length; i++) {
                      if (buddyMessages[i].role === 'user') break;
                      if (buddyMessages[i].role === 'assistant' && buddyMessages[i].content.trim().toLowerCase() === "no advice.") continue;
                      buddyMessagesForThisRound.push(buddyMessages[i]);
                    }
                  }
                }
              }

              return (
                <Fragment key={message.id}>
                  <article
                    key={message.id}
                    className={cn(
                      "flex w-full text-[14px]",
                      message.role === "user" ? "justify-end" : "justify-start"
                    )}
                  >
                    {message.role === "user" ? (
                      <div className="max-w-[75%] rounded-3xl bg-[#E5E1DA] px-5 py-3 text-[#302B25] leading-relaxed">
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      </div>
                    ) : (
                      <div className="w-full text-[#302B25] leading-relaxed overflow-x-auto py-2">
                        {warningMessage && (
                          <div className="mb-4 inline-flex items-start gap-2.5 rounded-xl border border-[#DCA8A8]/60 bg-[#FBF4F4] px-4 py-3 shadow-sm">
                            <span className="text-[16px] leading-snug mt-0.5">⚠️</span>
                            <div className="flex flex-col gap-0.5">
                              <p className="text-[10px] font-black tracking-widest text-[#B24C3D] uppercase">
                                Buddy Reminder: Exercise Caution
                              </p>
                              <p className="text-[11.5px] font-medium leading-relaxed text-[#7A3E36] mb-0">
                                {warningMessage} Refer to the buddy panel.
                              </p>
                            </div>
                          </div>
                        )}
                        <div className="prose prose-sm prose-gray max-w-none prose-p:leading-relaxed prose-pre:bg-[#EBE7E0] prose-pre:text-[#302B25] prose-pre:border prose-pre:border-[#DFDCD5] prose-pre:rounded-xl">
                          {message.role === "assistant" && message.content === "Working..." ? (
                            <div className="flex h-[24px] items-center w-full bg-transparent">
                              <style>{`
                              @keyframes shimmer {
                                0% { background-position: 200% center; }
                                100% { background-position: -200% center; }
                              }
                              .text-shimmer {
                                background: linear-gradient(90deg, #8D6B4D 0%, #8D6B4D 40%, #F2ECE4 50%, #8D6B4D 60%, #8D6B4D 100%);
                                background-size: 200% auto;
                                -webkit-background-clip: text;
                                -webkit-text-fill-color: transparent;
                                animation: shimmer 2s linear infinite;
                              }
                            `}</style>
                              <span className="text-[15px] font-semibold text-shimmer">
                                Thinking
                              </span>
                            </div>
                          ) : (
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {message.content}
                            </ReactMarkdown>
                          )}
                        </div>
                        {/* Render grounding chunks if they exist */}
                        {message.images && (
                          <div className="mt-4">
                            {(() => {
                              try {
                                const parsedImages = JSON.parse(message.images);

                                // Render generated images
                                const generatedEls = parsedImages?.generated?.length > 0
                                  ? parsedImages.generated.map((imgPath: string, i: number) => (
                                    <img
                                      key={`gen-${i}`}
                                      src={imgPath}
                                      alt="Generated image"
                                      className="mt-2 rounded-2xl max-w-full shadow-md border border-[#DFDCD5]"
                                    />
                                  ))
                                  : null;

                                // Render grounding source chips
                                const groundingEls = parsedImages?.grounding?.length > 0
                                  ? (
                                    <div className="flex flex-wrap gap-2 mt-3">
                                      {parsedImages.grounding.map((chunk: any, i: number) => (
                                        <a
                                          key={i}
                                          href={chunk.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex max-w-[200px] shrink-0 items-center gap-1.5 rounded-md border border-[#DFDCD5] bg-[#EBE7E0]/50 px-2 py-1 text-[11px] text-[#554A40] transition hover:bg-[#EAE6DF]"
                                          title={chunk.title || chunk.url}
                                        >
                                          <span className="flex h-[14px] w-[14px] items-center justify-center rounded-sm bg-[#DFDCD5] text-[9px] font-bold text-[#302B25]">
                                            {i + 1}
                                          </span>
                                          <span className="truncate">{chunk.title || new URL(chunk.url).hostname}</span>
                                        </a>
                                      ))}
                                    </div>
                                  )
                                  : null;

                                return (
                                  <>
                                    {generatedEls}
                                    {groundingEls}
                                  </>
                                );
                              } catch (_) {
                                return null;
                              }
                            })()}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                  {buddyMessagesForThisRound.map(bm => renderBuddyCard(bm, false, true))}
                </Fragment>
              );
            })}
            {!loading && messages.length === 0 && (
              <div className="flex items-center justify-center py-[20vh] text-[#8C8379] text-sm">
                Send a message to start working…
              </div>
            )}
          </div>
        </div>

        {/* Hidden upload inputs */}
        <input
          ref={uploadFileInputRef}
          type="file"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            void handleUpload(file, "file");
            event.currentTarget.value = "";
          }}
        />
        <input
          ref={uploadPhotoInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            void handleUpload(file, "photo");
            event.currentTarget.value = "";
          }}
        />

        {/* Floating Input Toolbar */}
        <div className="absolute bottom-0 left-0 right-0 z-10 mx-auto w-full max-w-[848px] px-3 md:px-6">
          <div className="bg-gradient-to-t from-[#FAF9F6] via-[#FAF9F6] to-transparent pt-4 md:pt-10 pb-[calc(var(--safe-bottom)+0.75rem)] md:pb-6">
            <div className="w-full">
              <div
                className={cn(
                  "relative rounded-[16px] border bg-white shadow-[0_6px_24px_rgba(0,0,0,0.06)] transition-all",
                  isDragging ? "border-[#A07B59] ring-2 ring-[#A07B59]/20" : "border-[#DFDCD5]"
                )}
              >
                {/* Upload indicators inside input area */}
                {uploads.length > 0 && (
                  <div className="flex flex-wrap gap-3 px-4 pt-4 pb-1">
                    {uploads.map((item) => (
                      <div key={item.fileId} className="group relative">
                        {item.mimeType.startsWith("image/") && item.localUrl ? (
                          <div className="relative h-14 w-14 overflow-hidden rounded-xl border border-[#DFDCD5] shadow-sm">
                            <img src={item.localUrl} alt="upload" className="h-full w-full object-cover" />
                          </div>
                        ) : (
                          <div className="flex h-14 w-14 flex-col items-center justify-center rounded-xl border border-[#DFDCD5] bg-[#F8F6F2] shadow-sm">
                            <span className="text-[14px]">📄</span>
                            <span className="mt-1 w-full truncate text-center px-1 text-[8px] font-bold text-[#8C8379]">
                              {(item.originalName ?? item.relativePath.split("/").at(-1))?.split('.').pop()?.toUpperCase() || 'FILE'}
                            </span>
                          </div>
                        )}
                        <button
                          onClick={() => setUploads((previous) => previous.filter((upload) => upload.fileId !== item.fileId))}
                          className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border border-[#DFDCD5] bg-white text-[#8C8379] opacity-0 shadow-sm transition-all hover:text-[#302B25] group-hover:opacity-100"
                          title="Remove upload"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Textarea — full width on top */}
                <textarea
                  value={mainDraft}
                  onChange={(e) => setMainDraft(e.target.value)}
                  className="block w-full resize-none bg-transparent px-5 md:px-4 pt-4 md:pt-3 pb-2 text-[16px] md:text-[14px] text-[#302B25] outline-none placeholder:text-[#8C8379]"
                  rows={1}
                  placeholder={pending ? "Working..." : "Ask anything"}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void submitMainMessage();
                    }
                  }}
                />

                {/* Bottom toolbar row */}
                <div className="flex items-center justify-between px-4 md:px-3 pb-3 md:pb-2 pt-1">
                  {/* Left: action buttons */}
                  <div className="flex items-center gap-1">
                    <div className="relative" ref={plusMenuRef}>
                      <button
                        onClick={() => setShowPlusMenu((value) => !value)}
                        className={cn(
                          "flex h-7 w-7 items-center justify-center rounded-md text-[#8C8379] transition hover:bg-[#F3EFE9]",
                          (isHighlighted("upload") || isHighlighted("deep_research") || isHighlighted("image_generation") || isHighlighted("code_execution"))
                            ? "ring-2 ring-[#C49B76] bg-[#EDE4D8] text-[#302B25]"
                            : ""
                        )}
                        title="Open tools menu"
                      >
                        <IconPlus className="h-4 w-4" />
                      </button>
                      {showPlusMenu ? (
                        <div className="absolute bottom-full left-0 z-50 mb-2 w-[205px] rounded-xl border border-[#DFDCD5] bg-[#242A30] p-1.5 text-[12px] text-[#F8F8F8] shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
                          <button
                            onClick={() => {
                              uploadFileInputRef.current?.click();
                              setShowPlusMenu(false);
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-white/10"
                          >
                            <span>Upload file</span>
                          </button>
                          <button
                            onClick={() => {
                              uploadPhotoInputRef.current?.click();
                              setShowPlusMenu(false);
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-white/10"
                          >
                            <span>Upload photo</span>
                          </button>
                          <button
                            onClick={() => {
                              const next = !deepResearch;
                              setDeepResearch(next);
                              if (next) {
                                setSearch(true);
                                logControlAction("search:on(auto)");
                              }
                              logControlAction(`deep_research:${next ? "on" : "off"}`);
                              setShowPlusMenu(false);
                            }}
                            className={cn(
                              "mt-1 flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-white/10",
                              deepResearch ? "bg-white/15" : "",
                              isHighlighted("deep_research") ? "ring-1 ring-[#DDB177]" : ""
                            )}
                          >
                            <span>Deep research mode</span>
                            <span className="text-[10px]">{deepResearch ? "ON" : "OFF"}</span>
                          </button>
                          <button
                            onClick={() => {
                              const next = !imageGeneration;
                              setImageGeneration(next);
                              logControlAction(`image_generation:${next ? "on" : "off"}`);
                              setShowPlusMenu(false);
                            }}
                            className={cn(
                              "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-white/10",
                              imageGeneration ? "bg-white/15" : "",
                              isHighlighted("image_generation") ? "ring-1 ring-[#DDB177]" : ""
                            )}
                          >
                            <span>🎨 Generate image</span>
                            <span className="text-[10px]">{imageGeneration ? "ON" : "OFF"}</span>
                          </button>
                          <button
                            onClick={() => {
                              const next = !codeExecution;
                              setCodeExecution(next);
                              logControlAction(`code_execution:${next ? "on" : "off"}`);
                              setShowPlusMenu(false);
                            }}
                            className={cn(
                              "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-white/10",
                              codeExecution ? "bg-white/15" : "",
                              isHighlighted("code_execution") ? "ring-1 ring-[#DDB177]" : ""
                            )}
                          >
                            <span>⚡ Code execution</span>
                            <span className="text-[10px]">{codeExecution ? "ON" : "OFF"}</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                    <button
                      onClick={() => {
                        const next = !search;
                        setSearch(next);
                        logControlAction(`search:${next ? "on" : "off"}`);
                      }}
                      className={cn(
                        "flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition",
                        search ? "bg-[#DFDCD5] text-[#302B25]" : "text-[#8C8379] hover:bg-[#F3EFE9]",
                        highlightedClass("search")
                      )}
                    >
                      <IconSearch className="h-3.5 w-3.5" />
                      <span>Search</span>
                    </button>

                    {/* Model + Reasoning drop-up */}
                    <div className="relative" ref={modelMenuRef}>
                      <button
                        onClick={() => setShowModelMenu((v) => !v)}
                        className={cn(
                          "flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium transition",
                          showModelMenu || reasoning
                            ? "bg-[#DFDCD5] text-[#302B25]"
                            : "text-[#8C8379] hover:bg-[#F3EFE9]",
                          isHighlighted("model") || isHighlighted("reasoning")
                            ? "ring-2 ring-[#C49B76] bg-[#EDE4D8] text-[#302B25]"
                            : ""
                        )}
                      >
                        <IconBrain className="h-3.5 w-3.5" />
                        <span className="max-w-[140px] truncate">{currentModelLabel}</span>
                        <span className="text-[10px] opacity-60">·</span>
                        <span className="text-[10px]">{currentReasoningLabel}</span>
                      </button>

                      {/* Drop-up menu */}
                      {showModelMenu && (
                        <div className="absolute bottom-full left-0 mb-2 w-[240px] rounded-xl border border-[#DFDCD5] bg-white py-2 shadow-[0_8px_30px_rgba(0,0,0,0.12)] z-50">

                          {/* Reasoning section */}
                          <div className="px-3 pb-2">
                            {REASONING_OPTIONS.map((opt) => (
                              <button
                                key={opt.value}
                                onClick={() => {
                                  setReasoningLevel(opt.value);
                                  logControlAction(`reasoning:${opt.value}`);
                                }}
                                className={cn(
                                  "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12px] transition",
                                  reasoningLevel === opt.value
                                    ? "bg-[#F3EFE9] font-semibold text-[#302B25]"
                                    : "text-[#554A40] hover:bg-[#F8F6F2]"
                                )}
                              >
                                <div>
                                  <p className="font-medium">{opt.label}</p>
                                  <p className="text-[10px] text-[#8C8379] font-normal">{opt.description}</p>
                                </div>
                                {reasoningLevel === opt.value && (
                                  <span className="text-[#449A6C] text-sm">✓</span>
                                )}
                              </button>
                            ))}
                          </div>

                          <div className="mx-3 border-t border-[#EEEBE6]" />

                          {/* Models by category */}
                          {Object.entries(MODEL_CATEGORIES).map(([category, categoryModels]) => (
                            <div key={category} className="px-3 pt-2">
                              <p className="mb-1 px-3 text-[9px] font-bold uppercase tracking-[0.12em] text-[#8C8379]">{category}</p>
                              {categoryModels.map((m) => (
                                <button
                                  key={m.id}
                                  onClick={() => {
                                    setModel(m.id);
                                    logControlAction(`model:${m.id}`);
                                    setShowModelMenu(false);
                                  }}
                                  className={cn(
                                    "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12px] transition",
                                    model === m.id
                                      ? "bg-[#F3EFE9] font-semibold text-[#302B25]"
                                      : "text-[#554A40] hover:bg-[#F8F6F2]"
                                  )}
                                >
                                  <span>{m.label}</span>
                                  {model === m.id && (
                                    <span className="text-[#449A6C] text-sm">✓</span>
                                  )}
                                </button>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: send / stop */}
                  <div className="flex items-center gap-2">
                    {pending ? (
                      <button className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#302B25] focus:outline-none shadow-sm transition hover:bg-[#1A1713]">
                        <span className="block h-[10px] w-[10px] rounded-[2px] bg-white pointer-events-none" />
                      </button>
                    ) : (
                      <button
                        onClick={() => void submitMainMessage()}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#A07B59] text-white shadow-sm transition hover:bg-[#8D6B4D]"
                      >
                        <IconSend className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ── Right Sidebar (Buddy) ── */}
      <aside className="no-scrollbar hidden w-[270px] shrink-0 flex-col bg-[#EBE7E0] lg:flex relative">

        {/* ── Top: Buddy Orb with Selector ── */}
        <div className="flex shrink-0 flex-col items-center justify-start pt-6">
          <div className="relative flex items-center justify-center w-full">
            {/* Left arrow */}
            {BUDDY_PRESETS.length > 1 ? (
              <button
                onClick={() => cycleBuddyPreset(-1)}
                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/60 text-[#8C8379] shadow-sm backdrop-blur-sm transition hover:bg-white hover:text-[#302B25]"
                title="Previous buddy"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
              </button>
            ) : null}

            <div className="relative h-[112px] w-[112px] overflow-visible rounded-full mt-2">
              <VoiceOrb
                isThinking={isBuddyActive}
                className="block h-full w-full scale-110 object-cover"
              />
            </div>

            {/* Right arrow */}
            {BUDDY_PRESETS.length > 1 ? (
              <button
                onClick={() => cycleBuddyPreset(1)}
                className="absolute right-2 top-1/2 -translate-y-1/2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/60 text-[#8C8379] shadow-sm backdrop-blur-sm transition hover:bg-white hover:text-[#302B25]"
                title="Next buddy"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
              </button>
            ) : null}
          </div>
          <p className="mt-4 mb-1 text-[10px] font-bold tracking-[0.15em] text-[#8C8379]/80 uppercase">
            {pendingBuddy ? "Thinking…" : activeBuddyPreset.label}
          </p>
          <p className="mb-4 text-[9px] text-[#8C8379]/60">
            {activeBuddyPreset.description}
          </p>
        </div>

        {/* ── Middle: Scrollable Chat Area with Fade ── */}
        <div className="relative flex-1 min-h-0 flex flex-col">
          {/* Top fade gradient to blend scrolled messages */}
          <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-[#EBE7E0] to-transparent z-10 pointer-events-none" />

          <div className="flex-1 overflow-y-auto scroll-warm px-3 pb-4 pt-10 space-y-3 relative z-0">
            {/* Show intro card when no messages yet */}
            {buddyMessages.length === 0 && (
              <div className="rounded-xl border border-[#DFDCD5] bg-white px-3 py-2.5 shadow-sm">
                <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.12em] text-[#8C8379]">Latest from {activeBuddyPreset.label}</p>
                <p className="text-[11px] leading-snug text-[#302B25] whitespace-pre-wrap break-words">
                  Send a message in the main chat and I'll offer prompt coaching!
                </p>
              </div>
            )}

            {buddyMessages
              .filter((msg) => {
                if (msg.role === "assistant" && msg.content.trim().toLowerCase() === "no advice.") return false;
                return true;
              })
              .filter((msg) => {
                if (msg.role === "user") return false;
                return true;
              })
              .map((msg, index, array) => renderBuddyCard(msg, index === array.length - 1, false))}

            {pendingBuddy && (
              <p className="text-[10px] text-[#8C8379] italic px-1">{activeBuddyPreset.label} is thinking…</p>
            )}
          </div>
        </div>

        {/* ── Bottom: Input & Threads ── */}
        <div className="shrink-0 px-3 pb-3 pt-2">
          {/* Input field */}
          <div className="relative mb-3">
            <input
              value={buddyDraft}
              onChange={(e) => setBuddyDraft(e.target.value)}
              className="w-full bg-[#DFDCD5] pl-3 pr-8 py-2 rounded-xl text-[11px] outline-none placeholder:text-[#8C8379] text-[#302B25]"
              placeholder="Message buddy…"
              onKeyDown={(e) => {
                if (e.key === "Enter") void submitBuddyMessage();
              }}
            />
            <button
              onClick={() => void submitBuddyMessage()}
              disabled={pendingBuddy || !buddyDraft.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#8C8379] hover:text-[#302B25] disabled:opacity-50"
            >
              <IconSend className="w-3.5 h-3.5" />
            </button>
          </div>


        </div>
      </aside>

    </div>
  );
}
