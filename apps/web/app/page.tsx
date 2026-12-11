"use client";
import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
type Doc = { id: string; filename: string; size: number; updatedAt: string };
type Source = { documentId: string; filename: string; page: number; excerpt: string };

export default function Home() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login"|"register">("register");
  const [docs, setDocs] = useState<Doc[]>([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function request(path: string, options: RequestInit = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: { ...(options.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }
    }).catch(() => { throw new Error(`Cannot reach the API at ${API}. Check that the API is running.`); });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
  }
  async function refreshDocs() { setDocs(await request("/documents")); }
  useEffect(() => { const saved = localStorage.getItem("vl_token"); if (saved) setToken(saved); }, []);
  useEffect(() => { if (token) { localStorage.setItem("vl_token", token); refreshDocs().catch(e => setError(e.message)); } }, [token]);

  async function authenticate(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const data = await request(`/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      setToken(data.token);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const form = new FormData(); form.append("file", file);
      const data = await request("/documents/upload", { method: "POST", body: form });
      setNotice(`${data.filename} indexed across ${data.pages} pages.`); await refreshDocs();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); e.target.value = ""; }
  }
  async function ask(e: React.FormEvent) {
    e.preventDefault(); if (!question.trim()) return;
    setBusy(true); setError(""); setAnswer(""); setSources([]);
    try {
      const data = await request("/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }) });
      setAnswer(data.answer); setSources(data.sources);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function remove(id: string) {
    if (!confirm("Delete this document and its indexed content?")) return;
    try { await request(`/documents/${id}`, { method: "DELETE" }); await refreshDocs(); setNotice("Document deleted."); }
    catch (e) { setError((e as Error).message); }
  }
  function logout() { localStorage.removeItem("vl_token"); setToken(""); setDocs([]); setAnswer(""); setSources([]); }

  if (!token) return <main className="min-h-screen flex items-center justify-center p-5">
    <form onSubmit={authenticate} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm">
      <div className="text-sm font-bold text-indigo-600">VIRALLENS</div><h1 className="mt-2 text-3xl font-bold">Chat with your documents</h1>
      <p className="mt-2 text-gray-500">Upload PDFs and ask questions grounded in their content.</p>
      <label className="mt-6 block text-sm font-medium">Email</label>
      <input className="mt-1 w-full rounded-lg border p-3" type="email" required value={email} onChange={e=>setEmail(e.target.value)} />
      <label className="mt-4 block text-sm font-medium">Password</label>
      <input className="mt-1 w-full rounded-lg border p-3" type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} />
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <button disabled={busy} className="mt-6 w-full rounded-lg bg-indigo-600 p-3 font-semibold text-white disabled:opacity-50">{busy ? "Please wait…" : mode === "register" ? "Create account" : "Sign in"}</button>
      <button type="button" onClick={()=>setMode(mode==="register"?"login":"register")} className="mt-4 w-full text-sm text-indigo-700">{mode==="register"?"Already have an account? Sign in":"New here? Create an account"}</button>
    </form>
  </main>;

  return <main className="mx-auto max-w-6xl p-5 md:p-8">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><div className="text-sm font-bold tracking-widest text-indigo-600">VIRALLENS</div><h1 className="text-3xl font-bold">Your document workspace</h1><p className="mt-1 text-gray-500">Ask questions. Verify every answer against its source.</p></div>
      <button onClick={logout} className="rounded-lg border bg-white px-4 py-2 text-sm">Sign out</button>
    </header>
    {error && <div className="mt-5 rounded-lg bg-red-50 p-3 text-red-700">{error}</div>}
    {notice && <div className="mt-5 rounded-lg bg-green-50 p-3 text-green-700">{notice}</div>}
    <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr]">
      <aside className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Your documents</h2>
        <label className="mt-4 flex cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50 p-5 text-center text-sm font-semibold text-indigo-700 hover:bg-indigo-100">
          {busy ? "Working…" : "+ Upload PDF"}
          <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={upload} disabled={busy}/>
        </label>
        <p className="mt-2 text-xs text-gray-400">PDF only. Maximum size is configured by the server.</p>
        <div className="mt-5 space-y-3">
          {docs.map(doc=><div key={doc.id} className="flex items-start justify-between gap-2 rounded-lg border p-3">
            <div className="min-w-0"><div className="break-words text-sm font-medium">{doc.filename}</div><div className="mt-1 text-xs text-gray-400">{(doc.size/1024/1024).toFixed(2)} MB</div></div>
            <button onClick={()=>remove(doc.id)} className="text-xs text-red-600">Delete</button>
          </div>)}
          {!docs.length && <p className="py-5 text-center text-sm text-gray-400">No PDFs uploaded yet.</p>}
        </div>
      </aside>
      <section className="rounded-2xl bg-white p-5 shadow-sm md:p-7">
        <h2 className="text-xl font-semibold">Ask your documents</h2>
        <form onSubmit={ask} className="mt-4">
          <textarea value={question} onChange={e=>setQuestion(e.target.value)} rows={3} maxLength={2000} placeholder="Example: What is the annual leave policy?" className="w-full resize-y rounded-xl border p-4 outline-none focus:border-indigo-500"/>
          <div className="mt-3 flex justify-end"><button disabled={busy || !docs.length} className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white disabled:opacity-40">{busy ? "Thinking…" : "Ask question"}</button></div>
        </form>
        {answer && <div className="mt-7 border-t pt-6"><h3 className="font-semibold">Answer</h3><p className="mt-3 whitespace-pre-wrap leading-7">{answer}</p>
          <h3 className="mt-6 font-semibold">Retrieved sources</h3>
          <div className="mt-3 space-y-3">{sources.map((s,i)=><div key={`${s.documentId}-${s.page}-${i}`} className="rounded-xl bg-gray-50 p-4"><div className="text-sm font-semibold">{s.filename} · Page {s.page}</div><p className="mt-2 text-sm text-gray-600">{s.excerpt}…</p></div>)}</div>
        </div>}
      </section>
    </div>
    <p className="mt-8 text-center text-xs text-gray-400">AI-generated answers can be wrong. Always verify important decisions against the cited PDF pages.</p>
  </main>;
}
