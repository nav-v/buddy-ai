import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import {
  buddyChatRequestSchema,
  createThreadSchema,
  mainChatRequestSchema,
  type BuddyJsonResponse
} from "@/lib/schemas";
import { provider } from "@/lib/llm/provider";
import { buildBuddyPrompt } from "@/server/prompt";
import { estimateMemorySignificance, shouldPersistBuddyMemory } from "@/server/memory";
import { loadLiteracyModules, summarizeModulesForPrompt, syncLiteracyModulesToDb } from "@/server/markdown";

type MessageForProvider = {
  role: "user" | "assistant";
  content: string;
};

const DEFAULT_MAIN_THREAD_TITLE = "New thread";
const DEFAULT_BUDDY_THREAD_TITLE = "Buddy thread";

const deriveThreadTitle = (message: string, fallback: string) => {
  const cleaned = message.replace(/\s+/g, " ").trim();

  if (!cleaned) {
    return fallback;
  }

  const title = cleaned
    .split(" ")
    .slice(0, 7)
    .join(" ")
    .replace(/[.,!?;:]+$/g, "");

  if (!title) {
    return fallback;
  }

  return title.length > 56 ? `${title.slice(0, 56).trim()}...` : title;
};

const toProviderMessages = (
  messages: Array<{
    role: string;
    content: string;
  }>
): MessageForProvider[] =>
  messages
    .filter((message) => message.role === "user" || message.role === "assistant")
    .map((message) => ({
      role: message.role as "user" | "assistant",
      content: message.content
    }));

export const listThreads = async () => {
  return prisma.thread.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1
      }
    }
  });
};

export const createThread = async (input: unknown) => {
  const parsed = createThreadSchema.safeParse(input);

  return prisma.$transaction(async (tx) => {
    const thread = await tx.thread.create({
      data: {
        title: parsed.success ? parsed.data.title ?? DEFAULT_MAIN_THREAD_TITLE : DEFAULT_MAIN_THREAD_TITLE
      }
    });

    await tx.buddyThread.create({
      data: {
        title: DEFAULT_BUDDY_THREAD_TITLE,
        mainThreadId: thread.id
      }
    });

    return thread;
  });
};

export const renameThread = async (threadId: string, title: string) =>
  prisma.thread.update({
    where: { id: threadId },
    data: {
      title: title.trim() || DEFAULT_MAIN_THREAD_TITLE
    }
  });

export const deleteThread = async (threadId: string) =>
  prisma.thread.delete({
    where: { id: threadId }
  });

export const listBuddyThreads = async () => {
  return prisma.buddyThread.findMany({
    orderBy: { updatedAt: "desc" },
    where: {
      mainThreadId: {
        not: null
      }
    },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1
      }
    }
  });
};

export const createBuddyThread = async (input: unknown) => {
  const payload = input as { title?: string; mainThreadId?: string };

  if (!payload?.mainThreadId || typeof payload.mainThreadId !== "string") {
    throw new Error("mainThreadId is required.");
  }

  const mainThread = await prisma.thread.findUnique({
    where: { id: payload.mainThreadId }
  });

  if (!mainThread) {
    throw new Error("Main thread not found.");
  }

  const existing = await prisma.buddyThread.findFirst({
    where: { mainThreadId: payload.mainThreadId }
  });

  if (existing) {
    return existing;
  }

  return prisma.buddyThread.create({
    data: {
      title:
        typeof payload.title === "string" && payload.title.trim().length > 0
          ? payload.title.trim()
          : DEFAULT_BUDDY_THREAD_TITLE,
      mainThreadId: payload.mainThreadId
    }
  });
};

export const getOrCreateBuddyThreadForMainThread = async (mainThreadId: string) => {
  const mainThread = await prisma.thread.findUnique({
    where: { id: mainThreadId }
  });

  if (!mainThread) {
    throw new Error("Main thread not found.");
  }

  const existing = await prisma.buddyThread.findFirst({
    where: { mainThreadId }
  });

  if (existing) {
    return existing;
  }

  return prisma.buddyThread.create({
    data: {
      title: DEFAULT_BUDDY_THREAD_TITLE,
      mainThreadId
    }
  });
};

export const getBuddyThreadForMainThread = async (mainThreadId: string) =>
  prisma.buddyThread.findFirst({
    where: { mainThreadId }
  });

export const renameBuddyThread = async (buddyThreadId: string, title: string) =>
  prisma.buddyThread.update({
    where: { id: buddyThreadId },
    data: {
      title: title.trim() || DEFAULT_BUDDY_THREAD_TITLE
    }
  });

export const deleteBuddyThread = async (buddyThreadId: string) =>
  prisma.buddyThread.delete({
    where: { id: buddyThreadId }
  });

const getOrCreateDefaultUserProfile = async () => {
  const existing = await prisma.userProfile.findFirst({
    orderBy: { createdAt: "asc" },
    include: {
      memory: {
        orderBy: { createdAt: "desc" },
        take: 8
      }
    }
  });

  if (existing) {
    return existing;
  }

  return prisma.userProfile.create({
    data: {
      displayName: "Learner",
      profileText:
        "Curious learner seeking practical AI literacy through hands-on experimentation and iterative prompting.",
      proficiencyScore: 50
    },
    include: {
      memory: {
        orderBy: { createdAt: "desc" },
        take: 8
      }
    }
  });
};

const summarizePastBuddyInteractions = async (buddyThreadId: string) => {
  const messages = await prisma.buddyMessage.findMany({
    where: { buddyThreadId },
    orderBy: { createdAt: "desc" },
    take: 8
  });

  if (messages.length === 0) {
    return "No previous buddy interactions.";
  }

  return messages
    .reverse()
    .map((message) => `${message.role}: ${message.content.slice(0, 220)}`)
    .join("\n");
};

export const processMainChat = async (input: unknown) => {
  const parsed = mainChatRequestSchema.parse(input);

  const thread = await prisma.thread.findUnique({
    where: { id: parsed.threadId }
  });

  if (!thread) {
    throw new Error("Thread not found.");
  }

  const recentMessages = await prisma.message.findMany({
    where: { threadId: parsed.threadId },
    orderBy: { createdAt: "asc" },
    take: 12
  });

  const normalizedImages = parsed.images.map((image) => {
    if (!image.relativePath.startsWith("uploads/")) {
      throw new Error("Invalid upload path.");
    }

    return {
      fileId: image.fileId,
      mimeType: image.mimeType,
      path: path.join(process.cwd(), image.relativePath)
    };
  });

  const normalizedFiles = parsed.files.map((file) => {
    if (!file.relativePath.startsWith("uploads/")) {
      throw new Error("Invalid file upload path.");
    }

    return {
      fileId: file.fileId,
      relativePath: file.relativePath,
      mimeType: file.mimeType,
      originalName: file.originalName
    };
  });

  const userMessage = await prisma.message.create({
    data: {
      threadId: parsed.threadId,
      role: "user",
      content: parsed.message,
      model: parsed.model,
      reasoning: parsed.reasoning,
      search: parsed.search,
      images:
        parsed.images.length > 0 || parsed.files.length > 0
          ? JSON.stringify({ images: parsed.images, files: parsed.files })
          : null
    }
  });

  const llmResult = await provider.generateMainChatResponse({
    model: parsed.model,
    reasoning: parsed.reasoning,
    reasoningLevel: parsed.reasoningLevel,
    search: parsed.search,
    deepResearch: parsed.deepResearch,
    imageGeneration: parsed.imageGeneration ?? false,
    codeExecution: parsed.codeExecution ?? false,
    message: parsed.message,
    images: normalizedImages,
    files: normalizedFiles,
    history: toProviderMessages(recentMessages)
  });

  // Save any generated images to public/generated/
  const generatedImagePaths: string[] = [];
  if (llmResult.generatedImages && llmResult.generatedImages.length > 0) {
    const generatedDir = path.join(process.cwd(), "public", "generated");
    await mkdir(generatedDir, { recursive: true });

    for (const img of llmResult.generatedImages) {
      const ext = img.mimeType.includes("png") ? ".png" : ".jpg";
      const fileId = randomUUID();
      const fileName = `${fileId}${ext}`;
      const absolutePath = path.join(generatedDir, fileName);
      await writeFile(absolutePath, Buffer.from(img.data, "base64"));
      generatedImagePaths.push(`/generated/${fileName}`);
    }
  }

  // Build the images JSON field with grounding + generated
  const imagesData: Record<string, unknown> = {};
  if (llmResult.groundingChunks && llmResult.groundingChunks.length > 0) {
    imagesData.grounding = llmResult.groundingChunks;
  }
  if (generatedImagePaths.length > 0) {
    imagesData.generated = generatedImagePaths;
  }

  const assistantMessage = await prisma.message.create({
    data: {
      threadId: parsed.threadId,
      role: "assistant",
      content: llmResult.assistantMessage || (generatedImagePaths.length > 0 ? "Here's the generated image:" : ""),
      model: parsed.model,
      reasoning: parsed.reasoning,
      search: parsed.search,
      images: Object.keys(imagesData).length > 0 ? JSON.stringify(imagesData) : null
    }
  });

  await prisma.thread.update({
    where: { id: parsed.threadId },
    data: {
      title:
        thread.title === DEFAULT_MAIN_THREAD_TITLE
          ? deriveThreadTitle(parsed.message, DEFAULT_MAIN_THREAD_TITLE)
          : thread.title,
      updatedAt: new Date()
    }
  });

  return {
    userMessage,
    assistantMessage,
    usage: llmResult.usage
  };
};

export const processMainChatWithBuddyFirst = async (input: unknown) => {
  const parsed = mainChatRequestSchema.parse(input);
  const buddyThread = await getOrCreateBuddyThreadForMainThread(parsed.threadId);

  const buddyResult = await processBuddyChat({
    buddyThreadId: buddyThread.id,
    userMessage: parsed.message,
    model: parsed.model,
    reasoning: parsed.reasoning,
    reasoningLevel: parsed.reasoningLevel,
    search: parsed.search,
    deepResearch: parsed.deepResearch,
    uiContext: parsed.uiContext
  });

  const mainResult = await processMainChat(parsed);

  return {
    buddyThread,
    buddyResult,
    mainResult
  };
};

const renderBuddyForUi = (payload: BuddyJsonResponse) => {
  if (payload.advice === "no advice") {
    return "No advice.";
  }

  const chunks = [payload.advice];

  if (payload.next_step_prompt) {
    chunks.push(`Try this next: ${payload.next_step_prompt}`);
  }

  if (payload.resource_paths.length > 0) {
    chunks.push(`Resources: ${payload.resource_paths.join(", ")}`);
  }

  if (payload.highlight_controls.length > 0) {
    chunks.push(`Suggested controls: ${payload.highlight_controls.join(", ")}`);
  }

  return chunks.join("\n\n");
};

export const processBuddyChat = async (input: unknown) => {
  const parsed = buddyChatRequestSchema.parse(input);

  const thread = await prisma.buddyThread.findUnique({
    where: { id: parsed.buddyThreadId }
  });

  if (!thread) {
    throw new Error("Buddy thread not found.");
  }

  const recentMessages = await prisma.buddyMessage.findMany({
    where: { buddyThreadId: parsed.buddyThreadId },
    orderBy: { createdAt: "asc" },
    take: 12
  });

  await prisma.buddyMessage.create({
    data: {
      buddyThreadId: parsed.buddyThreadId,
      role: "user",
      content: parsed.userMessage,
      model: parsed.model,
      reasoning: parsed.reasoning,
      search: parsed.search
    }
  });

  const modules = await loadLiteracyModules();
  await syncLiteracyModulesToDb(modules);

  const profile = await getOrCreateDefaultUserProfile();
  const uiContextSummary = JSON.stringify(
    {
      model: parsed.uiContext?.selectedModel ?? parsed.model,
      reasoningEnabled: parsed.uiContext?.reasoningEnabled ?? parsed.reasoning,
      reasoningLevel: parsed.uiContext?.reasoningLevel ?? parsed.reasoningLevel,
      searchEnabled: parsed.uiContext?.searchEnabled ?? parsed.search,
      deepResearchEnabled: parsed.uiContext?.deepResearchEnabled ?? parsed.deepResearch,
      uploadedImageCount: parsed.uiContext?.uploadedImageCount ?? 0,
      uploadedFileCount: parsed.uiContext?.uploadedFileCount ?? 0,
      availableTools: parsed.uiContext?.availableTools ?? [],
      recentActions: parsed.uiContext?.recentActions ?? []
    },
    null,
    2
  );

  const prompt = await buildBuddyPrompt({
    profile:
      (profile.profileText ?? "").slice(0, 200) ||
      "Learner profile unknown; infer conservatively and prioritize practical help.",
    proficiencyScore: profile.proficiencyScore,
    curriculumSummary: summarizeModulesForPrompt(modules),
    pastInteractions: await summarizePastBuddyInteractions(parsed.buddyThreadId),
    uiContextSummary
  });

  const llmResult = await provider.generateBuddyResponse({
    model: parsed.model,
    reasoning: parsed.reasoning,
    reasoningLevel: parsed.reasoningLevel,
    search: parsed.search,
    deepResearch: parsed.deepResearch,
    userMessage: parsed.userMessage,
    history: toProviderMessages(recentMessages),
    systemPrompt: prompt,
    uiContext: parsed.uiContext
  });

  const memoryShouldPersist = shouldPersistBuddyMemory(llmResult.parsed);

  if (memoryShouldPersist && llmResult.parsed.memory_update.summary) {
    await prisma.buddyMemory.create({
      data: {
        userProfileId: profile.id,
        summary: llmResult.parsed.memory_update.summary,
        significance: estimateMemorySignificance(llmResult.parsed.memory_update.summary)
      }
    });
  }

  const rendered = renderBuddyForUi(llmResult.parsed);

  const assistantMessage = await prisma.buddyMessage.create({
    data: {
      buddyThreadId: parsed.buddyThreadId,
      role: "assistant",
      content: rendered,
      rendered,
      model: parsed.model,
      reasoning: parsed.reasoning,
      search: parsed.search,
      rawJson: JSON.stringify(llmResult.parsed),
      resourceRefs: JSON.stringify(llmResult.resourceRefs),
      memoryUpdated: memoryShouldPersist
    }
  });

  await prisma.buddyThread.update({
    where: { id: parsed.buddyThreadId },
    data: {
      title:
        thread.title === DEFAULT_BUDDY_THREAD_TITLE
          ? deriveThreadTitle(parsed.userMessage, DEFAULT_BUDDY_THREAD_TITLE)
          : thread.title,
      updatedAt: new Date()
    }
  });

  return {
    assistantMessage,
    renderedMessage: rendered,
    rawJson: llmResult.parsed,
    memoryUpdated: memoryShouldPersist,
    resourceRefs: llmResult.resourceRefs,
    highlightControls: llmResult.highlightControls
  };
};

export const getMainMessages = async (threadId: string) =>
  prisma.message.findMany({
    where: { threadId },
    orderBy: { createdAt: "asc" },
    take: 80
  });

export const getBuddyMessages = async (buddyThreadId: string) =>
  prisma.buddyMessage.findMany({
    where: { buddyThreadId },
    orderBy: { createdAt: "asc" },
    take: 120
  });

export const saveUpload = async (file: File) => {
  const uploadsRoot = path.join(process.cwd(), "uploads");
  await mkdir(uploadsRoot, { recursive: true });

  const extension = path.extname(file.name) || ".bin";
  const fileId = randomUUID();
  const fileName = `${fileId}${extension}`;
  const absolutePath = path.join(uploadsRoot, fileName);
  const relativePath = path.join("uploads", fileName).replaceAll("\\", "/");

  const bytes = await file.arrayBuffer();
  await writeFile(absolutePath, Buffer.from(bytes));

  return {
    fileId,
    path: relativePath,
    relativePath,
    mimeType: file.type || "application/octet-stream",
    originalName: file.name
  };
};
