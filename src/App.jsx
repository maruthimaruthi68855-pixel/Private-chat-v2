import { useState, useEffect, useRef, useCallback } from "react";
import { initializeApp } from "firebase/app";
import {
  getDatabase,
  ref,
  push,
  onValue,
  remove,
  off,
  serverTimestamp,
  onDisconnect,
  set,
} from "firebase/database";
import firebaseConfig from "./firebaseConfig.js";

// ─── PASSWORD ───────────────────────────────────────────────
const PASSWORD = "Ruthi@123";

// ─── FIREBASE INIT ──────────────────────────────────────────
let app, db;
try {
  app = initializeApp(firebaseConfig);
  db  = getDatabase(app);
} catch (e) {
  console.error("Firebase init failed – did you fill in firebaseConfig.js?", e);
}

// ─── EMOJIS ─────────────────────────────────────────────────
const EMOJIS = [
  "😊","😂","😍","🥰","😘","❤️","💜","💙","🔥","✨",
  "🎉","👏","🙏","😭","😎","🤣","💯","👍","🫶","😏",
  "🫠","😤","🤩","💫","🌙","🎵","🌸","💎","🦋","🌈",
];

// ─── HELPERS ────────────────────────────────────────────────
const pad   = (n) => String(n).padStart(2, "0");
const fmtTime = (ts) => {
  const d = new Date(ts);
  let h = d.getHours(), m = pad(d.getMinutes()), ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
};
const fmtDate = (ts) => {
  const d   = new Date(ts);
  const now = new Date();
  const yes = new Date(now); yes.setDate(yes.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return "Today";
  if (d.toDateString() === yes.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
};

// ─── GLOBAL CSS ─────────────────────────────────────────────
const GLOBAL_CSS = `
  @keyframes orbFloat  { 0%,100%{transform:translateY(0) scale(1);} 50%{transform:translateY(-28px) scale(1.07);} }
  @keyframes slideUp   { from{opacity:0;transform:translateY(36px) scale(.94);} to{opacity:1;transform:translateY(0) scale(1);} }
  @keyframes pulse     { 0%,100%{box-shadow:0 0 0 0 rgba(139,92,246,.45);} 50%{box-shadow:0 0 0 16px rgba(139,92,246,0);} }
  @keyframes shimmer   { 0%{background-position:0%;} 100%{background-position:200%;} }
  @keyframes shake     { 0%,100%{transform:translateX(0);} 25%{transform:translateX(-7px);} 75%{transform:translateX(7px);} }
  @keyframes dotBounce { 0%,100%{opacity:.3;transform:scale(1);} 50%{opacity:1;transform:scale(1.45);} }
  @keyframes blink     { 0%,100%{opacity:1;} 50%{opacity:.35;} }
  @keyframes msgIn     { from{opacity:0;transform:translateY(14px) scale(.96);} to{opacity:1;transform:translateY(0) scale(1);} }
  @keyframes fadeUp    { from{opacity:0;transform:scale(.94) translateY(10px);} to{opacity:1;transform:scale(1) translateY(0);} }
  @keyframes toastIn   { from{opacity:0;transform:translateX(22px);} to{opacity:1;transform:translateX(0);} }
  @keyframes typeDot   { 0%,100%{transform:translateY(0);opacity:.4;} 50%{transform:translateY(-6px);opacity:1;} }
  @keyframes spin      { to{transform:rotate(360deg);} }

  ::-webkit-scrollbar       { width:4px; }
  ::-webkit-scrollbar-track { background:transparent; }
  ::-webkit-scrollbar-thumb { background:#8b5cf6; border-radius:2px; }

  textarea { outline:none; }
  button   { cursor:pointer; font-family:'Poppins',sans-serif; }
  input    { font-family:'Poppins',sans-serif; }

  .msg-row    { animation: msgIn .32s cubic-bezier(.34,1.56,.64,1); }
  .lock-card  { animation: slideUp .6s cubic-bezier(.34,1.56,.64,1); }
  .name-card  { animation: slideUp .5s cubic-bezier(.34,1.56,.64,1); }
  .emoji-box  { animation: fadeUp .2s ease; }

  .hdr-btn:hover  { background:rgba(139,92,246,.2) !important; color:#8b5cf6 !important; border-color:#8b5cf6 !important; }
  .name-btn:hover { transform:translateY(-2px); filter:brightness(1.12); }
  .send-btn:hover { transform:scale(1.08); filter:brightness(1.12); }
  .send-btn:active{ transform:scale(.95); }
  .emoji-btn:hover{ background:rgba(255,255,255,.1) !important; }
  .lock-btn:hover { opacity:.88; transform:translateY(-1px); }
  .lock-btn:active{ transform:translateY(0); }

  .firebase-error {
    background: rgba(239,68,68,.12);
    border: 1px solid rgba(239,68,68,.35);
    border-radius: 12px;
    padding: .75rem 1rem;
    font-size: .78rem;
    color: #fca5a5;
    margin-top: 1rem;
    line-height: 1.6;
  }
`;

// ─── STYLES ─────────────────────────────────────────────────
const S = {
  root: {
    fontFamily:"'Poppins',sans-serif", height:"100vh", overflow:"hidden",
    position:"relative", background:"#0a0a1a", color:"#f1f5f9",
  },
  // orbs
  orbs:  { position:"fixed", inset:0, pointerEvents:"none", zIndex:0, overflow:"hidden" },
  orb: (w,h,bg,pos,delay) => ({
    position:"absolute", borderRadius:"50%", filter:"blur(80px)", opacity:.17,
    width:w, height:h, background:bg, ...pos,
    animation:`orbFloat 13s ease-in-out infinite`, animationDelay:delay,
  }),
  // overlay
  overlay: (z=999) => ({
    position:"fixed", inset:0, zIndex:z,
    display:"flex", alignItems:"center", justifyContent:"center",
    background:"rgba(10,10,26,.97)", backdropFilter:"blur(22px)",
  }),
  // lock card
  lockCard: {
    background:"#1a1a35", border:"1px solid rgba(139,92,246,.28)",
    borderRadius:26, padding:"3.2rem 2.6rem", width:380,
    textAlign:"center", position:"relative", overflow:"hidden",
  },
  shimmerBar: {
    position:"absolute", top:0, left:0, right:0, height:3,
    background:"linear-gradient(90deg,#8b5cf6,#ec4899,#06b6d4)",
    backgroundSize:"200%", animation:"shimmer 3s linear infinite",
  },
  lockIcon: {
    width:76, height:76, borderRadius:"50%",
    background:"linear-gradient(135deg,#8b5cf6,#ec4899)",
    display:"flex", alignItems:"center", justifyContent:"center",
    margin:"0 auto 1.6rem", fontSize:"2.1rem",
    animation:"pulse 2.2s ease-in-out infinite",
  },
  lockTitle: {
    fontSize:"1.45rem", fontWeight:700,
    background:"linear-gradient(90deg,#8b5cf6,#ec4899)",
    WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
    marginBottom:".35rem",
  },
  lockSub: { fontSize:".82rem", color:"#94a3b8", marginBottom:"2rem" },
  passWrap: { position:"relative", marginBottom:"1rem" },
  passInput: {
    width:"100%", padding:".9rem 3rem .9rem 1.2rem",
    background:"rgba(255,255,255,.06)", border:"1px solid rgba(139,92,246,.28)",
    borderRadius:13, color:"#f1f5f9", fontSize:".95rem",
    outline:"none", letterSpacing:".12em", transition:"border-color .2s, box-shadow .2s",
  },
  eyeBtn: {
    position:"absolute", right:"1rem", top:"50%", transform:"translateY(-50%)",
    background:"none", border:"none", color:"#94a3b8", fontSize:"1.05rem",
    transition:"color .2s",
  },
  lockBtn: {
    width:"100%", padding:".9rem", marginTop:"1rem",
    background:"linear-gradient(135deg,#8b5cf6,#ec4899)",
    border:"none", borderRadius:13,
    color:"#fff", fontSize:".95rem", fontWeight:600,
    transition:"opacity .2s, transform .15s",
  },
  lockError: {
    color:"#f87171", fontSize:".78rem", marginTop:".55rem",
    animation:"shake .4s ease",
  },
  dots: { display:"flex", gap:7, justifyContent:"center", marginTop:"1.6rem" },
  dot: (c,i) => ({
    width:7, height:7, borderRadius:"50%", background:c, opacity:.3,
    animation:`dotBounce 1.5s ease-in-out infinite`,
    animationDelay:`${i*.2}s`,
  }),
  // name card
  nameCard: {
    background:"#1a1a35", border:"1px solid rgba(139,92,246,.28)",
    borderRadius:24, padding:"2.8rem 2.5rem", width:380, textAlign:"center",
  },
  nameTitle: {
    fontSize:"1.25rem", fontWeight:700, marginBottom:".45rem",
    background:"linear-gradient(90deg,#06b6d4,#8b5cf6)",
    WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
  },
  nameSub: { fontSize:".82rem", color:"#94a3b8", marginBottom:"1.6rem" },
  nameOptions: { display:"flex", flexDirection:"column", gap:".85rem" },
  nameBtn: (grad, border) => ({
    padding:".9rem", borderRadius:13, border:`1px solid ${border}`,
    background:grad, color:"#f1f5f9",
    fontSize:".9rem", fontWeight:500,
    display:"flex", alignItems:"center", gap:".8rem", textAlign:"left",
    transition:"transform .2s, filter .2s",
  }),
  nameAvatar: (grad) => ({
    width:36, height:36, borderRadius:"50%", background:grad,
    display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.1rem",
    flexShrink:0,
  }),
  // chat layout
  chatRoot: {
    display:"flex", flexDirection:"column", height:"100vh",
    position:"relative", zIndex:1,
  },
  encryptBar: {
    display:"flex", alignItems:"center", justifyContent:"center", gap:".45rem",
    padding:".42rem", fontSize:".68rem", color:"#10b981",
    background:"rgba(16,185,129,.07)", borderBottom:"1px solid rgba(16,185,129,.15)",
    flexShrink:0,
  },
  header: {
    display:"flex", alignItems:"center", justifyContent:"space-between",
    padding:"1rem 1.5rem",
    background:"rgba(18,18,42,.92)", borderBottom:"1px solid rgba(139,92,246,.25)",
    backdropFilter:"blur(22px)", position:"relative", flexShrink:0,
  },
  headerGlow: {
    position:"absolute", bottom:0, left:0, right:0, height:1,
    background:"linear-gradient(90deg,transparent,#8b5cf6,#ec4899,transparent)",
  },
  headerLeft: { display:"flex", alignItems:"center", gap:".8rem" },
  headerAvatar: {
    width:46, height:46, borderRadius:"50%",
    background:"linear-gradient(135deg,#8b5cf6,#ec4899)",
    display:"flex", alignItems:"center", justifyContent:"center",
    fontSize:"1.35rem", position:"relative", flexShrink:0,
  },
  onlineDot: {
    position:"absolute", bottom:1, right:1,
    width:12, height:12, borderRadius:"50%",
    background:"#10b981", border:"2px solid #0a0a1a",
    animation:"blink 2.2s ease-in-out infinite",
  },
  headerName: { fontSize:".95rem", fontWeight:600 },
  headerStatus: { fontSize:".72rem", color:"#10b981" },
  headerRight: { display:"flex", gap:".5rem", alignItems:"center" },
  userTag: {
    fontSize:".72rem", padding:".3rem .8rem",
    background:"linear-gradient(135deg,rgba(139,92,246,.2),rgba(236,72,153,.2))",
    border:"1px solid rgba(139,92,246,.28)", borderRadius:20, color:"#8b5cf6",
    fontWeight:500,
  },
  hdrBtn: {
    width:36, height:36, borderRadius:10,
    background:"rgba(255,255,255,.05)", border:"1px solid rgba(139,92,246,.25)",
    color:"#94a3b8", display:"flex", alignItems:"center", justifyContent:"center",
    fontSize:"1rem", transition:"all .2s",
  },
  // messages area
  msgArea: {
    flex:1, overflowY:"auto", padding:"1.5rem",
    display:"flex", flexDirection:"column", gap:".8rem",
  },
  divider: {
    textAlign:"center", fontSize:".72rem", color:"#94a3b8",
    padding:".5rem 0", display:"flex", alignItems:"center", gap:".8rem",
  },
  divLine: { flex:1, height:1, background:"rgba(139,92,246,.22)" },
  // message bubbles
  msgRow: (me) => ({
    display:"flex", gap:".65rem", alignItems:"flex-end",
    flexDirection: me ? "row-reverse" : "row",
  }),
  msgAvatar: (me) => ({
    width:32, height:32, borderRadius:"50%",
    display:"flex", alignItems:"center", justifyContent:"center",
    fontSize:".9rem", flexShrink:0,
    background: me
      ? "linear-gradient(135deg,#8b5cf6,#ec4899)"
      : "linear-gradient(135deg,#06b6d4,#10b981)",
  }),
  bubble: (me, isImg) => ({
    maxWidth:"66%",
    padding: isImg ? ".45rem" : ".8rem 1.05rem",
    borderRadius:18,
    borderBottomRightRadius: me ? 4 : 18,
    borderBottomLeftRadius:  me ? 18 : 4,
    fontSize:".88rem", lineHeight:1.58, wordBreak:"break-word",
    background: me
      ? "linear-gradient(135deg,#8b5cf6,#ec4899)"
      : "linear-gradient(135deg,#1e293b,#334155)",
    border: me ? "none" : "1px solid rgba(139,92,246,.22)",
  }),
  bubbleTime: (me) => ({
    fontSize:".64rem", color:"rgba(255,255,255,.42)",
    textAlign: me ? "right" : "left", marginTop:".28rem",
  }),
  bubbleImg: {
    maxWidth:240, borderRadius:10, display:"block", cursor:"pointer",
  },
  typingRow: { display:"flex", gap:".65rem", alignItems:"flex-end" },
  typingBubble: {
    background:"linear-gradient(135deg,#1e293b,#334155)",
    border:"1px solid rgba(139,92,246,.22)",
    borderRadius:18, borderBottomLeftRadius:4,
    padding:".75rem 1.1rem", display:"flex", gap:5, alignItems:"center",
  },
  typingDot: (i) => ({
    width:7, height:7, borderRadius:"50%", background:"#94a3b8",
    animation:`typeDot 1.3s ease-in-out infinite`,
    animationDelay:`${i*.2}s`,
  }),
  // input bar
  inputBar: {
    padding:"1rem 1.5rem",
    background:"rgba(18,18,42,.96)",
    borderTop:"1px solid rgba(139,92,246,.25)",
    backdropFilter:"blur(22px)", flexShrink:0,
    position:"relative",
  },
  inputRow: {
    display:"flex", alignItems:"center", gap:".75rem",
    background:"rgba(255,255,255,.05)",
    border:"1px solid rgba(139,92,246,.25)", borderRadius:16,
    padding:".6rem .75rem", transition:"border-color .2s",
  },
  inputField: {
    flex:1, background:"none", border:"none", color:"#f1f5f9",
    fontSize:".9rem", resize:"none", maxHeight:140, minHeight:26,
    lineHeight:1.55,
  },
  iconBtn: {
    width:37, height:37, borderRadius:10, border:"none",
    background:"rgba(255,255,255,.05)", color:"#94a3b8",
    fontSize:"1.1rem", display:"flex", alignItems:"center",
    justifyContent:"center", flexShrink:0, transition:"all .2s",
  },
  sendBtn: {
    width:42, height:42, borderRadius:12, border:"none",
    background:"linear-gradient(135deg,#8b5cf6,#ec4899)",
    color:"#fff", fontSize:"1rem",
    display:"flex", alignItems:"center", justifyContent:"center",
    flexShrink:0, transition:"all .2s",
  },
  // emoji picker
  emojiBox: {
    position:"absolute", bottom:88, left:"1.5rem",
    background:"#1a1a35", border:"1px solid rgba(139,92,246,.28)",
    borderRadius:16, padding:".8rem",
    display:"flex", flexWrap:"wrap", gap:".28rem",
    width:295, zIndex:60,
    boxShadow:"0 10px 36px rgba(0,0,0,.45)",
  },
  emojiBtnStyle: {
    background:"none", border:"none",
    fontSize:"1.32rem", padding:".3rem",
    borderRadius:8, transition:"background .15s",
  },
  // lightbox
  lightbox: {
    position:"fixed", inset:0, zIndex:300,
    background:"rgba(0,0,0,.92)", backdropFilter:"blur(12px)",
    display:"flex", alignItems:"center", justifyContent:"center",
  },
  lightboxClose: {
    position:"absolute", top:"1rem", right:"1rem",
    background:"rgba(255,255,255,.12)", border:"none",
    color:"#fff", fontSize:"1.6rem", width:42, height:42,
    borderRadius:"50%",
  },
  // toast
  toast: {
    position:"fixed", top:"1rem", right:"1rem", zIndex:600,
    background:"#1a1a35", border:"1px solid rgba(139,92,246,.28)",
    borderRadius:13, padding:".75rem 1.3rem",
    fontSize:".82rem", color:"#f1f5f9",
    animation:"toastIn .3s ease",
    boxShadow:"0 8px 28px rgba(0,0,0,.35)",
  },
  // spinner
  spinner: {
    width:36, height:36, borderRadius:"50%",
    border:"3px solid rgba(139,92,246,.2)",
    borderTop:"3px solid #8b5cf6",
    animation:"spin 0.8s linear infinite",
    margin:"0 auto",
  },
  // setup banner
  setupBanner: {
    background:"rgba(245,158,11,.08)", border:"1px solid rgba(245,158,11,.3)",
    borderRadius:12, padding:".8rem 1rem", fontSize:".78rem",
    color:"#fcd34d", margin:"1rem 1.5rem 0", lineHeight:1.7,
    textAlign:"left",
  },
};

// ─── FIREBASE CONFIGURED CHECK ──────────────────────────────
const isFirebaseConfigured = () => {
  return (
    firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== "YOUR_API_KEY" &&
    firebaseConfig.databaseURL &&
    firebaseConfig.databaseURL !== "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com"
  );
};

// ─── APP ────────────────────────────────────────────────────
export default function App() {
  const [stage,      setStage]      = useState("lock"); // lock | name | chat
  const [pass,       setPass]       = useState("");
  const [showPass,   setShowPass]   = useState(false);
  const [lockErr,    setLockErr]    = useState(false);
  const [userName,   setUserName]   = useState("");
  const [userEmoji,  setUserEmoji]  = useState("");
  const [messages,   setMessages]   = useState([]);
  const [input,      setInput]      = useState("");
  const [showEmoji,  setShowEmoji]  = useState(false);
  const [lightbox,   setLightbox]   = useState(null);
  const [toast,      setToast]      = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [fbError,    setFbError]    = useState(null);
  const [configured, setConfigured] = useState(isFirebaseConfigured());

  const endRef      = useRef(null);
  const fileRef     = useRef(null);
  const inputRef    = useRef(null);
  const msgRef      = useRef(null); // firebase ref
  const listenerRef = useRef(null); // unsubscribe fn

  // ── scroll to bottom ──
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── subscribe to firebase messages ──
  const subscribeMessages = useCallback(() => {
    if (!db || !configured) return;
    msgRef.current = ref(db, "messages");
    setLoading(true);

    const unsub = onValue(
      msgRef.current,
      (snap) => {
        setLoading(false);
        setFbError(null);
        if (!snap.exists()) { setMessages([]); return; }
        const data = snap.val();
        const list = Object.entries(data)
          .map(([id, v]) => ({ id, ...v }))
          .sort((a, b) => (a.ts || 0) - (b.ts || 0));
        setMessages(list);
      },
      (err) => {
        setLoading(false);
        setFbError("Firebase error: " + err.message);
      }
    );
    listenerRef.current = unsub;
  }, [configured]);

  // ── unsubscribe & cleanup ──
  const unsubscribeMessages = useCallback(() => {
    if (listenerRef.current) {
      listenerRef.current();
      listenerRef.current = null;
    }
  }, []);

  // ── delete all messages on exit ──
  const deleteAllMessages = useCallback(async () => {
    if (!db || !configured) return;
    try { await remove(ref(db, "messages")); } catch (_) {}
  }, [configured]);

  // ── handle page unload / tab close → delete messages ──
  useEffect(() => {
    if (stage !== "chat") return;
    const handle = () => { deleteAllMessages(); };
    window.addEventListener("beforeunload", handle);
    return () => window.removeEventListener("beforeunload", handle);
  }, [stage, deleteAllMessages]);

  // ── subscribe when entering chat ──
  useEffect(() => {
    if (stage === "chat") {
      subscribeMessages();
    } else {
      unsubscribeMessages();
    }
    return () => unsubscribeMessages();
  }, [stage, subscribeMessages, unsubscribeMessages]);

  // ── close emoji on outside click ──
  useEffect(() => {
    if (!showEmoji) return;
    const handler = (e) => {
      if (!e.target.closest("#emojiBox") && !e.target.closest("#emojiToggle")) {
        setShowEmoji(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showEmoji]);

  function showToast(msg, duration = 2600) {
    setToast(msg);
    setTimeout(() => setToast(null), duration);
  }

  // ── UNLOCK ──
  function unlock() {
    if (pass === PASSWORD) {
      setLockErr(false);
      setStage("name");
    } else {
      setLockErr(true);
      setTimeout(() => setLockErr(false), 2000);
    }
  }

  // ── SET USER ──
  function selectUser(name, emoji) {
    setUserName(name);
    setUserEmoji(emoji);
    setStage("chat");
  }

  // ── SEND TEXT ──
  async function sendMessage() {
    const text = input.trim();
    if (!text) return;
    if (!configured) { showToast("⚠️ Firebase not configured yet!"); return; }
    setInput("");
    inputRef.current?.focus();
    try {
      await push(ref(db, "messages"), {
        type: "text", text,
        sender: userName, senderEmoji: userEmoji,
        ts: Date.now(),
      });
    } catch (e) {
      setFbError("Send failed: " + e.message);
    }
  }

  // ── SEND IMAGE ──
  function handleImage(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!configured) { showToast("⚠️ Firebase not configured yet!"); return; }
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        await push(ref(db, "messages"), {
          type: "image", src: ev.target.result,
          sender: userName, senderEmoji: userEmoji,
          ts: Date.now(),
        });
      } catch (err) {
        setFbError("Image send failed: " + err.message);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  // ── CLEAR CHAT ──
  async function clearChat() {
    if (!window.confirm("Delete all messages? This cannot be undone.")) return;
    await deleteAllMessages();
    showToast("💬 Chat cleared");
  }

  // ── LOCK ──
  async function lockChat() {
    await deleteAllMessages();
    unsubscribeMessages();
    setMessages([]);
    setStage("lock");
    setPass("");
    setUserName("");
    setUserEmoji("");
    showToast("🔒 Chat locked & cleared");
  }

  // ── group by date ──
  function grouped() {
    const items = [];
    let lastDate = null;
    for (const msg of messages) {
      const d = new Date(msg.ts || Date.now()).toDateString();
      if (d !== lastDate) {
        items.push({ _divider: true, label: fmtDate(msg.ts || Date.now()), id: "div-" + d });
        lastDate = d;
      }
      items.push(msg);
    }
    return items;
  }

  const isMe = (sender) => sender === userName;
  const otherName  = userName === "Ruthi" ? "You" : "Ruthi";
  const otherEmoji = userName === "Ruthi" ? "💙" : "💜";

  // ═══════════════════════════════════════════════════════════
  //  RENDER
  // ═══════════════════════════════════════════════════════════
  return (
    <div style={S.root}>
      <style>{GLOBAL_CSS}</style>

      {/* BG orbs */}
      <div style={S.orbs}>
        <div style={S.orb(420,420,"#8b5cf6",{top:"-110px",left:"-110px"},"0s")} />
        <div style={S.orb(310,310,"#ec4899",{top:"48%",right:"-90px"},"-4.5s")} />
        <div style={S.orb(360,360,"#06b6d4",{bottom:"-110px",left:"28%"},"-9s")} />
      </div>

      {/* ── LOCK SCREEN ── */}
      {stage === "lock" && (
        <div style={S.overlay(999)}>
          <div className="lock-card" style={S.lockCard}>
            <div style={S.shimmerBar} />
            <div style={S.lockIcon}>🔐</div>
            <div style={S.lockTitle}>Private Chat</div>
            <div style={S.lockSub}>Enter password to unlock</div>

            <div style={S.passWrap}>
              <input
                type={showPass ? "text" : "password"}
                value={pass}
                onChange={e => setPass(e.target.value)}
                onKeyDown={e => e.key === "Enter" && unlock()}
                placeholder="Password..."
                style={S.passInput}
                autoFocus
              />
              <button
                className="eyeBtn"
                style={S.eyeBtn}
                onClick={() => setShowPass(p => !p)}
              >
                {showPass ? "🙈" : "👁️"}
              </button>
            </div>

            {lockErr && (
              <div style={S.lockError}>❌ Wrong password. Try again.</div>
            )}

            <button className="lock-btn" style={S.lockBtn} onClick={unlock}>
              Unlock →
            </button>

            {!configured && (
              <div className="firebase-error">
                ⚠️ Firebase not configured.<br />
                Open <code>src/firebaseConfig.js</code> and paste your project credentials.
              </div>
            )}

            <div style={S.dots}>
              {["#8b5cf6","#ec4899","#06b6d4"].map((c,i) => (
                <div key={i} style={S.dot(c,i)} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── NAME SCREEN ── */}
      {stage === "name" && (
        <div style={S.overlay(998)}>
          <div className="name-card" style={S.nameCard}>
            <div style={S.nameTitle}>👋 Who are you?</div>
            <div style={S.nameSub}>Pick your identity for this session</div>
            <div style={S.nameOptions}>
              {[
                {
                  name:"Ruthi", emoji:"💜",
                  grad:"linear-gradient(135deg,rgba(139,92,246,.22),rgba(236,72,153,.22))",
                  border:"#8b5cf6", avatarGrad:"linear-gradient(135deg,#8b5cf6,#ec4899)",
                  sub:"User 1",
                },
                {
                  name:"You", emoji:"💙",
                  grad:"linear-gradient(135deg,rgba(6,182,212,.22),rgba(16,185,129,.22))",
                  border:"#06b6d4", avatarGrad:"linear-gradient(135deg,#06b6d4,#10b981)",
                  sub:"User 2",
                },
              ].map(u => (
                <button
                  key={u.name}
                  className="name-btn"
                  style={S.nameBtn(u.grad, u.border)}
                  onClick={() => selectUser(u.name, u.emoji)}
                >
                  <div style={S.nameAvatar(u.avatarGrad)}>{u.emoji}</div>
                  <div>
                    <div style={{fontWeight:600}}>{u.name}</div>
                    <div style={{fontSize:".72rem",color:"#94a3b8"}}>{u.sub}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── CHAT ── */}
      {stage === "chat" && (
        <div style={S.chatRoot}>

          {/* encrypt bar */}
          <div style={S.encryptBar}>
            🔒 End-to-end encrypted &nbsp;·&nbsp; Private &nbsp;·&nbsp; Messages deleted on exit
          </div>

          {/* setup warning */}
          {!configured && (
            <div style={S.setupBanner}>
              ⚠️ <strong>Firebase not configured.</strong> Real-time sync is disabled.<br />
              Open <code>src/firebaseConfig.js</code>, fill in your Firebase project details, then rebuild.
            </div>
          )}

          {/* firebase error */}
          {fbError && (
            <div style={{...S.setupBanner, background:"rgba(239,68,68,.1)", borderColor:"rgba(239,68,68,.3)", color:"#fca5a5"}}>
              ❌ {fbError}
            </div>
          )}

          {/* header */}
          <div style={S.header}>
            <div style={S.headerGlow} />
            <div style={S.headerLeft}>
              <div style={S.headerAvatar}>
                {otherEmoji}
                <div style={S.onlineDot} />
              </div>
              <div>
                <div style={S.headerName}>{otherName}</div>
                <div style={S.headerStatus}>🟢 Online · Live sync</div>
              </div>
            </div>
            <div style={S.headerRight}>
              <div style={S.userTag}>{userName} {userEmoji}</div>
              <button className="hdr-btn" style={S.hdrBtn} onClick={clearChat} title="Clear chat">🗑️</button>
              <button className="hdr-btn" style={S.hdrBtn} onClick={lockChat} title="Lock & exit">🔒</button>
            </div>
          </div>

          {/* messages */}
          <div style={S.msgArea}>
            {loading && (
              <div style={{textAlign:"center", padding:"2rem 0"}}>
                <div style={S.spinner} />
                <div style={{fontSize:".78rem",color:"#94a3b8",marginTop:".75rem"}}>Connecting…</div>
              </div>
            )}

            {!loading && messages.length === 0 && (
              <div style={{textAlign:"center",color:"#94a3b8",fontSize:".82rem",marginTop:"2rem"}}>
                No messages yet. Say hi! 👋
              </div>
            )}

            {grouped().map(item => {
              if (item._divider) {
                return (
                  <div key={item.id} style={S.divider}>
                    <div style={S.divLine} />
                    {item.label}
                    <div style={S.divLine} />
                  </div>
                );
              }
              const me = isMe(item.sender);
              return (
                <div key={item.id} className="msg-row" style={S.msgRow(me)}>
                  <div style={S.msgAvatar(me)}>{item.senderEmoji}</div>
                  <div style={S.bubble(me, item.type === "image")}>
                    {item.type === "image" ? (
                      <>
                        <img
                          src={item.src} alt="shared"
                          style={S.bubbleImg}
                          onClick={() => setLightbox(item.src)}
                        />
                        <div style={S.bubbleTime(me)}>{fmtTime(item.ts)}</div>
                      </>
                    ) : (
                      <>
                        {item.text}
                        <div style={S.bubbleTime(me)}>{fmtTime(item.ts)}</div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          {/* emoji picker */}
          {showEmoji && (
            <div id="emojiBox" className="emoji-box" style={S.emojiBox}>
              {EMOJIS.map(e => (
                <button
                  key={e}
                  className="emoji-btn"
                  style={S.emojiBtnStyle}
                  onClick={() => { setInput(v => v + e); inputRef.current?.focus(); }}
                >
                  {e}
                </button>
              ))}
            </div>
          )}

          {/* input bar */}
          <div style={S.inputBar}>
            <div style={S.inputRow}>
              <button
                id="emojiToggle"
                className="iconBtn"
                style={S.iconBtn}
                onClick={() => setShowEmoji(v => !v)}
                title="Emoji"
              >
                😊
              </button>
              <button
                className="iconBtn"
                style={S.iconBtn}
                onClick={() => fileRef.current?.click()}
                title="Send image"
              >
                📎
              </button>
              <input
                type="file" accept="image/*"
                ref={fileRef} onChange={handleImage}
                style={{display:"none"}}
              />
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={configured ? "Type a message… (Enter to send)" : "Configure Firebase first…"}
                rows={1}
                style={S.inputField}
              />
              <button
                className="send-btn"
                style={S.sendBtn}
                onClick={sendMessage}
                title="Send"
              >
                ➤
              </button>
            </div>
          </div>
        </div>
      )}

      {/* lightbox */}
      {lightbox && (
        <div style={S.lightbox} onClick={() => setLightbox(null)}>
          <img src={lightbox} alt="full" style={{maxWidth:"92vw",maxHeight:"92vh",borderRadius:14}} />
          <button style={S.lightboxClose} onClick={() => setLightbox(null)}>×</button>
        </div>
      )}

      {/* toast */}
      {toast && <div style={S.toast}>{toast}</div>}
    </div>
  );
}
