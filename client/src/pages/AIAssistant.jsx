import { useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const TABS = ["Chat", "Summarize Notes", "Generate Questions"];

const AIAssistant = () => {
  const [tab, setTab] = useState("Chat");

  // Chat state
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // Summarizer state
  const [notesText, setNotesText] = useState("");
  const [summary, setSummary] = useState("");
  const [summarizing, setSummarizing] = useState(false);

  // Question generator state
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(5);
  const [questions, setQuestions] = useState([]);
  const [generating, setGenerating] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");

  const sendChat = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const newMessages = [...messages, { role: "user", content: input }];
    setMessages(newMessages);
    setInput("");
    setSending(true);
    setErrorMsg("");
    try {
      const res = await api.post("/ai/chat", { message: input, history: newMessages });
      setMessages([...newMessages, { role: "assistant", content: res.data.reply }]);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "AI request failed");
    } finally {
      setSending(false);
    }
  };

  const handleSummarize = async (e) => {
    e.preventDefault();
    if (!notesText.trim()) return;
    setSummarizing(true);
    setErrorMsg("");
    setSummary("");
    try {
      const res = await api.post("/ai/summarize", { text: notesText });
      setSummary(res.data.summary);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "AI request failed");
    } finally {
      setSummarizing(false);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setGenerating(true);
    setErrorMsg("");
    setQuestions([]);
    try {
      const res = await api.post("/ai/generate-questions", { topic, count });
      setQuestions(res.data.questions);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "AI request failed");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <DashboardLayout title="AI Assistant">
      <div className="flex gap-2 mb-4 border-b">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 ${
              tab === t ? "border-primary text-primary" : "border-transparent text-gray-500"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {errorMsg && (
        <p className="text-red-500 text-sm mb-3">
          {errorMsg}
          {(errorMsg.includes("Gemini API key") || errorMsg.includes("GEMINI_API_KEY")) && (
            <> Get a free key at{" "}
              <a className="underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
                aistudio.google.com/apikey
              </a>{" "}
              and add it to server/.env, then restart the server.
            </>
          )}
        </p>
      )}

      {tab === "Chat" && (
        <div className="bg-white border rounded-xl flex flex-col h-[60vh] max-w-2xl">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 && (
              <p className="text-gray-400 text-sm">Ask me anything about your coursework — I'm here to help you study.</p>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`text-sm ${m.role === "user" ? "text-right" : ""}`}>
                <span className={`inline-block px-3 py-2 rounded-xl ${m.role === "user" ? "bg-primary text-white" : "bg-gray-100"}`}>
                  {m.content}
                </span>
              </div>
            ))}
          </div>
          <form onSubmit={sendChat} className="border-t p-3 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a study question..."
              className="flex-1 border rounded-lg px-3 py-2 text-sm"
            />
            <button type="submit" disabled={sending} className="bg-primary text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50">
              {sending ? "..." : "Send"}
            </button>
          </form>
        </div>
      )}

      {tab === "Summarize Notes" && (
        <div className="max-w-2xl grid gap-3">
          <form onSubmit={handleSummarize} className="grid gap-3">
            <textarea
              rows={8}
              value={notesText}
              onChange={(e) => setNotesText(e.target.value)}
              placeholder="Paste your lecture notes here..."
              className="border rounded-lg px-3 py-2 text-sm"
            />
            <button type="submit" disabled={summarizing} className="bg-primary text-white rounded-lg py-2 font-medium disabled:opacity-50">
              {summarizing ? "Summarizing..." : "Summarize"}
            </button>
          </form>
          {summary && (
            <div className="bg-white border rounded-xl p-4 text-sm whitespace-pre-wrap">{summary}</div>
          )}
        </div>
      )}

      {tab === "Generate Questions" && (
        <div className="max-w-2xl grid gap-3">
          <form onSubmit={handleGenerate} className="grid sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Topic (e.g. Newton's Laws)"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="border rounded-lg px-3 py-2 sm:col-span-2"
            />
            <input
              type="number"
              min="1"
              max="20"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="border rounded-lg px-3 py-2"
            />
            <button type="submit" disabled={generating} className="sm:col-span-3 bg-primary text-white rounded-lg py-2 font-medium disabled:opacity-50">
              {generating ? "Generating..." : "Generate MCQ Questions"}
            </button>
          </form>
          {questions.length > 0 && (
            <div className="grid gap-2">
              {questions.map((q, i) => (
                <div key={i} className="bg-white border rounded-xl p-3 text-sm">
                  <p className="font-medium mb-1">{i + 1}. {q.questionText}</p>
                  {q.options && (
                    <ul className="text-gray-600 ml-4 list-disc">
                      {q.options.map((o, oi) => <li key={oi}>{o}</li>)}
                    </ul>
                  )}
                  {q.correctAnswer && <p className="text-xs text-green-600 mt-1">Answer: {q.correctAnswer}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};

export default AIAssistant;
