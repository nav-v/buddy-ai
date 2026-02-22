with open("src/components/chat-shell.tsx", "r") as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if "/* ── Buddy right‑side pane ── */" in line:
        break

start_lines = lines[:i]

new_code = """
  return (
    <div className="flex h-screen w-full items-center justify-center bg-[#E0DFDD] p-4 font-[family-name:var(--font-ui)] lg:p-8">
      <div className="flex h-full w-full max-w-[1440px] overflow-hidden rounded-[14px] bg-[#FAF9F6] shadow-2xl ring-1 ring-black/5">
        
        {/* ── Left Sidebar (Cowork) ── */}
        <aside className="no-scrollbar flex w-[260px] shrink-0 flex-col overflow-y-auto bg-[#EBE7E0] p-4 text-[13px] text-[#554A40]">
          {/* macOS Controls */}
          <div className="mb-6 flex items-center gap-2 pt-1 pl-1">
            <div className="h-3 w-3 rounded-full bg-[#FF5F56] border border-[#E0443E]" />
            <div className="h-3 w-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]" />
            <div className="h-3 w-3 rounded-full bg-[#27C93F] border border-[#1AAB2A]" />
          </div>

          {/* App Header */}
          <div className="mb-5 flex items-center gap-2.5 pl-1">
            <div className="flex h-7 w-7 items-center justify-center rounded bg-[#C49B76] text-white shadow-sm font-semibold">
               A
            </div>
            <p className="text-[14px] font-semibold text-[#302B25]">AI Tutor</p>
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

          {/* Skills */}
          <div className="mb-6 pl-1 pr-1">
            <button className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-[#554A40] transition hover:bg-[#DFDCD5] hover:text-[#302B25]">
              <IconSpark className="h-[15px] w-[15px]" />
              Skills
            </button>
          </div>

          {/* Workspaces Section Header */}
          <div className="mb-2 mt-2 flex items-center justify-between pl-3 pr-2">
            <p className="text-[10px] font-bold tracking-[0.1em] text-[#8C8379] uppercase">WORKSPACES</p>
            <button className="text-[#8C8379] hover:text-[#302B25]"><IconPlus className="h-3.5 w-3.5" /></button>
          </div>

          {/* Folders & Threads */}
          <div className="flex-1 space-y-[2px]">
            {/* Folder Mock */}
            <div className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 hover:bg-[#DFDCD5] text-[#554A40]">
               <IconThread className="h-4 w-4 shrink-0 text-[#8C8379]" />
               <span className="truncate">untitled folder</span>
            </div>
            <div className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 bg-[#DFDCD5] font-medium text-[#302B25]">
               <IconThread className="h-4 w-4 shrink-0" />
               <span className="truncate">Active Workspace</span>
            </div>
            
            {/* Indented Threads */}
            <div className="ml-5 mt-1 space-y-[2px]">
              {threads.map((thread) => (
                <button
                  key={thread.id}
                  onClick={() => void handleThreadSelect(thread.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left transition-colors",
                    selectedThreadId === thread.id
                      ? "text-[#302B25] font-medium"
                      : "text-[#554A40] hover:bg-[#DFDCD5]"
                  )}
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <IconThread className="h-[15px] w-[15px] shrink-0 text-[#8C8379]" />
                    <span className="truncate">{thread.title}</span>
                  </div>
                  {selectedThreadId === thread.id && (
                    <span className="mr-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C49B76]" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Settings */}
          <div className="mt-4 border-t border-[#DFDCD5]/60 pt-3 pl-1 pr-1 pb-1">
            <button className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-[#554A40] transition hover:bg-[#DFDCD5] hover:text-[#302B25]">
              <IconSettings className="h-4 w-4" />
              Settings
            </button>
          </div>
        </aside>

        {/* ── Main Content Area ── */}
        <main className="relative flex min-w-0 flex-1 flex-col bg-[#FAF9F6] border-x border-[#DFDCD5]">
          {/* Top Navbar */}
          <div className="flex items-end justify-between px-8 pt-6 pb-0 border-b border-[#DFDCD5]">
             <div className="flex gap-4">
               <div className="flex items-center gap-2 pb-3 border-b-2 border-[#302B25] -mb-[1px]">
                 <IconThread className="h-[15px] w-[15px] text-[#302B25]" />
                 <p className="text-[14px] font-semibold text-[#302B25]">New thread</p>
               </div>
             </div>
             <div className="flex items-center gap-3 pb-3">
                <div className="flex items-center gap-1.5 rounded-full border border-[#DFDCD5] bg-[#F3EFE9] px-2.5 py-1 text-[11px] font-medium text-[#554A40]">
                   <span className="h-[10px] w-[10px] rounded-full border border-white shadow-[0_0_0_1px_rgba(0,0,0,0.08)] bg-transparent"></span>
                   {pending ? "Busy" : "Ready"}
                </div>
                <button
                  onClick={() => { void createMainThread(); }}
                  className="flex items-center gap-1.5 rounded-md bg-[#A07B59] px-2.5 py-1 text-[12px] font-medium text-white shadow-sm transition hover:bg-[#8D6B4D]"
                >
                  <IconPlus className="h-3 w-3" />
                  New
                </button>
             </div>
          </div>

          {/* Middle Body */}
          <div className="scroll-warm flex-1 overflow-y-auto px-6 py-6 pb-40">
            <div className="mx-auto max-w-[800px] space-y-4">
               {messages.map((message) => (
                 <article key={message.id} className="rounded-2xl border border-[#DFDCD5]/60 bg-[#F3EFE9] p-4 text-[13px]">
                   <div className="mb-3 flex items-center justify-between">
                     <div className="flex items-center gap-3">
                       <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAE6DF] text-[#554A40] shadow-sm font-semibold text-xs">
                         {message.role === "assistant" ? "Sk" : "Us"}
                       </div>
                       <div className="leading-tight">
                         <p className="font-semibold text-[#302B25]">
                           {message.role === "assistant" ? "Skill" : "User"}
                         </p>
                         <p className="text-[12px] text-[#8C8379] font-medium">Completed</p>
                       </div>
                     </div>
                     <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#449A6C]">
                       <span className="flex h-[13px] w-[13px] items-center justify-center rounded-full border border-[#449A6C]">✓</span>
                       DONE
                       <span className="ml-1 text-[#8C8379] font-normal cursor-pointer text-[14px] opacity-70">⌄</span>
                     </div>
                   </div>

                   <div className="rounded-xl bg-[#EBE7E0] p-4 leading-[1.6] text-[#302B25] overflow-x-auto shadow-inner ring-1 ring-[#DFDCD5]/50 border-white/50 border">
                     <p className="whitespace-pre-wrap font-mono relative">
                       {message.content}
                     </p>
                   </div>
                 </article>
               ))}
               {!loading && messages.length === 0 && (
                 <div className="flex items-center justify-center py-[20vh] text-[#8C8379] text-sm">
                   Send a message to start working...
                 </div>
               )}
            </div>
          </div>

          {/* Floating Input Toolbar */}
          <div className="absolute bottom-0 left-0 right-0 z-10 mx-auto w-full max-w-[848px] px-6">
            <div className="bg-gradient-to-t from-[#FAF9F6] via-[#FAF9F6] to-transparent pt-12 pb-6">
               <div className="w-full">
                 <div className="flex items-center gap-3 rounded-[16px] border border-[#DFDCD5] bg-white p-2 shadow-[0_6px_24px_rgba(0,0,0,0.06)]">
                   <textarea
                     value={mainDraft}
                     onChange={(e) => setMainDraft(e.target.value)}
                     className="h-[44px] flex-1 resize-none bg-transparent px-3 py-3 text-[14px] text-[#302B25] outline-none placeholder:text-[#8C8379]"
                     placeholder={pending ? "Working..." : "Message..."}
                     onKeyDown={(e) => {
                       if (e.key === "Enter" && !e.shiftKey) {
                         e.preventDefault();
                         void submitMainMessage();
                       }
                     }}
                   />
                   
                   {/* Inline Toolbar for features so they look neat in input */}
                   <div className="flex items-center gap-2 pr-1 h-full">
                     <button
                       onClick={() => setReasoning(!reasoning)}
                       className={cn("flex h-8 items-center rounded-md px-2 text-[11px] font-medium transition", reasoning ? "bg-[#DFDCD5] text-[#302B25]" : "text-[#8C8379] hover:bg-[#F3EFE9]")}
                     >
                       <IconBrain className="mr-1 h-3 w-3" /> Reas
                     </button>
                     <button
                       onClick={() => setSearch(!search)}
                       className={cn("flex h-8 items-center rounded-md px-2 text-[11px] font-medium transition", search ? "bg-[#DFDCD5] text-[#302B25]" : "text-[#8C8379] hover:bg-[#F3EFE9]")}
                     >
                       <IconSearch className="mr-1 h-3 w-3" /> Web
                     </button>
                     <button
                       onClick={() => fileInputRef.current?.click()}
                       className="flex h-8 w-8 items-center justify-center rounded-md text-[#8C8379] transition hover:bg-[#F3EFE9]"
                     >
                       <IconPlus className="h-4 w-4" />
                     </button>
                     <div className="w-[1px] h-5 bg-[#DFDCD5] ml-1 mr-1" />
                     {pending ? (
                       <button className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#B24C3D] shadow-sm transition hover:bg-[#9B4132]">
                         <span className="block h-[12px] w-[12px] rounded-sm bg-white" />
                       </button>
                     ) : (
                       <button
                         onClick={() => void submitMainMessage()}
                         className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#A07B59] text-white shadow-sm transition hover:bg-[#8D6B4D]"
                       >
                         <IconSend className="h-4 w-4" />
                       </button>
                     )}
                   </div>
                 </div>
                 {pending && <p className="mt-4 text-center text-[12px] text-[#8C8379]">Agent is working...</p>}
               </div>
            </div>
          </div>
        </main>

        {/* ── Right Sidebar (Buddy aka TASKS / FILES mirror) ── */}
        <aside className="no-scrollbar hidden w-[270px] shrink-0 flex-col gap-4 overflow-y-auto bg-[#EBE7E0] p-4 lg:flex relative">
          
          {/* Box 1: TASKS styled -> Buddy Chat output */}
          <div className="flex flex-col rounded-2xl bg-[#FAF9F6] p-4 shadow-sm pb-5">
            <p className="mb-4 text-[10px] font-bold tracking-[0.15em] text-[#8C8379] uppercase">TASKS</p>
            <div className="space-y-[14px]">
              <div className="flex items-start gap-2.5">
                 <div className="mt-0.5 flex h-[14px] w-[14px] shrink-0 items-center justify-center rounded-full border border-[#449A6C] text-[#449A6C]">
                   <span className="text-[9px] font-bold pb-px">✓</span>
                 </div>
                 <p className="text-[12px] leading-snug line-through opacity-50 text-[#554A40]">
                   Initialize AI Literacy skills
                 </p>
              </div>
              <div className="flex items-start gap-2.5">
                 <div className="mt-0.5 flex h-[14px] w-[14px] shrink-0 items-center justify-center rounded-full border border-[#DFDCD5]"></div>
                 <p className="text-[12px] leading-snug text-[#302B25] font-medium">
                   {latestBuddyMessage?.content || "Waiting for your prompts to analyze context and patterns."}
                 </p>
              </div>
            </div>
            
            {/* Input inside Box 1 exactly like Buddy Input */}
            <div className="mt-6">
               <input
                 value={buddyDraft}
                 onChange={(e) => setBuddyDraft(e.target.value)}
                 className="w-full bg-[#EBE7E0] px-3 py-2 rounded-lg text-[12px] outline-none placeholder:text-[#8C8379] shadow-inner text-[#302B25]"
                 placeholder="Message buddy..."
                 onKeyDown={(e) => {
                   if (e.key === 'Enter') void submitBuddyMessage();
                 }}
               />
            </div>
          </div>

          {/* Box 2: FILES styled -> Buddy Threads */}
          <div className="flex flex-col rounded-2xl bg-[#FAF9F6] p-4 shadow-sm pb-5 mb-2">
            <p className="mb-4 text-[10px] font-bold tracking-[0.15em] text-[#8C8379] uppercase">FILES</p>
            <div className="space-y-[10px]">
               {buddyThreads.slice(0, 5).map(thread => (
                 <button
                   key={thread.id}
                   onClick={() => void handleBuddyThreadSelect(thread.id)}
                   className="flex w-full items-center gap-3 text-left transition hover:opacity-70"
                 >
                   <IconThread className="h-4 w-4 shrink-0 text-[#8C8379]" />
                   <span className="truncate text-[12px] text-[#302B25] font-medium">
                     {thread.title}
                   </span>
                 </button>
               ))}
               {!buddyThreads.length && (
                  <p className="text-[11px] text-[#8C8379] font-medium">No threads yet</p>
               )}
            </div>
          </div>

          {/* The visual handle on right edge */}
          <div className="absolute top-1/2 right-0 -translate-y-1/2 flex h-8 w-3 cursor-pointer items-center justify-center rounded-l-md bg-white shadow-[0_0_10px_rgba(0,0,0,0.05)] text-[#DFDCD5]">
            <span className="text-[8px] pr-0.5">{"<"}</span>
          </div>

        </aside>

      </div>
    </div>
  );
}
"""

with open("src/components/chat-shell.tsx", "w") as f:
    f.writelines(start_lines)
    f.write(new_code)
