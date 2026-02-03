"use client";
import { useState, useRef, useEffect } from "react";
import { Send, Paperclip, Bot, User, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { motion, AnimatePresence } from "framer-motion";

export default function Home() {
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Yo! Gue VibeBot. Ada yang bisa gue bantu? Coding? Curhat? Gas!" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleFileChange = (e) => {
    if (e.target.files[0]) setFile(e.target.files[0]);
  };

  const convertFileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  };

  const sendMessage = async () => {
    if (!input.trim() && !file) return;

    const userMsg = { role: "user", content: input };
    const newMessages = [...messages, userMsg];
    
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      let fileBase64 = null;
      if (file) {
        fileBase64 = await convertFileToBase64(file);
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages, fileBase64 }),
      });

      const data = await res.json();
      setMessages([...newMessages, { role: "assistant", content: data.reply }]);
    } catch (e) {
      setMessages([...newMessages, { role: "assistant", content: "Error connection, bro. Cek internet lo." }]);
    } finally {
      setLoading(false);
      setFile(null);
    }
  };

  return (
    <main className="flex flex-col h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-indigo-500/30">
      {/* Header */}
      <header className="p-4 border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Bot className="text-white" size={24} />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight">Vibe Chat <span className="text-indigo-500 text-xs px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20">BETA</span></h1>
            <p className="text-xs text-zinc-400">Powered by Your Logic</p>
          </div>
        </div>
      </header>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
        <div className="max-w-3xl mx-auto space-y-6 pb-20">
          <AnimatePresence>
            {messages.map((msg, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === "user" ? "bg-zinc-700" : "bg-indigo-600/20 text-indigo-400"}`}>
                  {msg.role === "user" ? <User size={16} /> : <Bot size={16} />}
                </div>
                <div className={`rounded-2xl p-4 max-w-[85%] text-sm leading-relaxed shadow-sm ${
                  msg.role === "user" 
                    ? "bg-zinc-800 text-zinc-100 rounded-tr-sm" 
                    : "bg-zinc-900/80 border border-zinc-800 text-zinc-300 rounded-tl-sm"
                }`}>
                  <ReactMarkdown 
                    className="prose prose-invert prose-sm max-w-none prose-pre:bg-zinc-950 prose-pre:border prose-pre:border-zinc-800"
                    components={{
                        code: ({node, ...props}) => <code className="bg-zinc-950/50 px-1 py-0.5 rounded text-indigo-300 font-mono" {...props} />
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {loading && (
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
               <div className="w-8 h-8 bg-indigo-600/20 rounded-full flex items-center justify-center text-indigo-400">
                 <Bot size={16} />
               </div>
               <div className="flex items-center gap-2 text-zinc-500 text-sm">
                 <Loader2 className="animate-spin" size={16} />
                 <span>Sedang mengetik...</span>
               </div>
             </motion.div>
          )}
          <div ref={scrollRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 bg-zinc-900/80 border-t border-zinc-800 backdrop-blur-md">
        <div className="max-w-3xl mx-auto relative">
            {file && (
                <div className="absolute -top-10 left-0 bg-zinc-800 px-3 py-1 rounded-lg text-xs flex items-center gap-2 text-zinc-300 border border-zinc-700">
                    <Paperclip size={12} /> {file.name}
                    <button onClick={() => setFile(null)} className="text-red-400 hover:text-red-300 ml-2">✕</button>
                </div>
            )}
            <div className="flex gap-2 bg-zinc-950 p-2 rounded-2xl border border-zinc-800 focus-within:border-indigo-500/50 transition-colors shadow-xl">
                <label className="p-3 text-zinc-400 hover:text-indigo-400 cursor-pointer transition-colors rounded-xl hover:bg-zinc-900">
                    <Paperclip size={20} />
                    <input type="file" className="hidden" onChange={handleFileChange} />
                </label>
                <input 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                    placeholder="Tanya sesuatu atau drop file..."
                    className="flex-1 bg-transparent outline-none text-zinc-100 placeholder:text-zinc-600"
                />
                <button 
                    onClick={sendMessage}
                    disabled={loading || (!input && !file)}
                    className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-500/20"
                >
                    <Send size={20} />
                </button>
            </div>
            <div className="text-center mt-2 text-[10px] text-zinc-600">
                AI can make mistakes. Check important info.
            </div>
        </div>
      </div>
    </main>
  );
}