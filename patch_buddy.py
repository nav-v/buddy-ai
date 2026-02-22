with open("src/components/chat-shell.tsx", "r") as f:
    content = f.read()

bad_input = """            <div className="mt-6">
               <input
                 value={buddyDraft}
                 onChange={(e) => setBuddyDraft(e.target.value)}
                 className="w-full bg-[#EBE7E0] px-3 py-2 rounded-lg text-[12px] outline-none placeholder:text-[#8C8379] shadow-inner text-[#302B25]"
                 placeholder="Message buddy..."
                 onKeyDown={(e) => {
                   if (e.key === 'Enter') void submitBuddyMessage();
                 }}
               />
            </div>"""

fixed_input = """            <div className="mt-6 relative">
               <input
                 value={buddyDraft}
                 onChange={(e) => setBuddyDraft(e.target.value)}
                 className="w-full bg-[#EBE7E0] pl-3 pr-8 py-2 rounded-lg text-[12px] outline-none placeholder:text-[#8C8379] shadow-inner text-[#302B25]"
                 placeholder="Message buddy..."
                 onKeyDown={(e) => {
                   if (e.key === 'Enter') void submitBuddyMessage();
                 }}
               />
               <button onClick={() => void submitBuddyMessage()} className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 text-[#8C8379] hover:text-[#302B25]">
                 <IconSend className="w-3.5 h-3.5" />
               </button>
            </div>"""

if bad_input in content:
    content = content.replace(bad_input, fixed_input)
    with open("src/components/chat-shell.tsx", "w") as f:
        f.write(content)
    print("Patched successfully")
else:
    print("Could not find block to patch")
