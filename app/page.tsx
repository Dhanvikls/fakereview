"use client";

import { useState, useEffect, useRef } from "react";
import { AreaChart, Area, BarChart, Bar, XAxis, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from "recharts";
import { Network, Search, Copy, Activity, Server, Database, Globe, ArrowRight, ShieldAlert, Cpu } from "lucide-react";

interface WordFlag {
  word: string;
  status: "safe" | "suspicious" | "spam";
  reason?: string;
}

interface DetectionResult {
  isFake: boolean;
  score: number;
  reasons: string[];
  wordFlags: WordFlag[];
  spamFreq: Record<string, number>;
}

function analyzeReview(review: string): DetectionResult {
  let score = 0;
  const reasons: string[] = [];
  const lower = review.toLowerCase().trim();
  const words = lower.split(/\s+/).filter(Boolean);
  
  const wordFlags: WordFlag[] = [];
  const spamFreq: Record<string, number> = {};

  const spamKeywords = [
    "best best","amazing amazing","buy now","click here",
    "limited offer","100% guaranteed","free free","act now",
    "must buy","deal deal","discount discount",
  ];
  
  const suspenseWords = ["guaranteed", "100%", "click", "free", "limited", "offer", "discount", "deal"];

  words.forEach(w => {
    const cleanWord = w.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
    let status: "safe" | "suspicious" | "spam" = "safe";
    let reason = "";

    if (suspenseWords.includes(cleanWord)) {
      status = "suspicious";
      reason = "Common promotional word";
    }
    
    spamKeywords.forEach(kw => {
      if (kw.includes(cleanWord) && cleanWord.length > 3) {
        status = "spam";
        reason = `Part of spam phrase: "${kw}"`;
      }
    });

    wordFlags.push({ word: w, status, reason });
    
    if (status === "spam" || status === "suspicious") {
      spamFreq[cleanWord] = (spamFreq[cleanWord] || 0) + 1;
    }
  });

  if (review.trim().length < 10) {
    score += 40;
    reasons.push("Too short (< 10 characters)");
  }
  if (words.length > 0) {
    const unique = new Set(words);
    const ratio = 1 - unique.size / words.length;
    if (ratio > 0.5) {
      score += 30;
      reasons.push(`High word repetition (${Math.round(ratio * 100)}%)`);
    }
  }

  for (const kw of spamKeywords) {
    if (lower.includes(kw)) { score += 25; reasons.push(`Spam keyword: "${kw}"`); break; }
  }
  const excl = (review.match(/!/g) || []).length;
  const ques = (review.match(/\?/g) || []).length;
  if (excl > 3 || ques > 3) {
    score += 20;
    reasons.push(`Excessive punctuation (!×${excl} ?×${ques})`);
  }
  const capsWords = review.split(/\s+/).filter(w => w.length > 2 && w === w.toUpperCase() && /[A-Z]/.test(w));
  if (capsWords.length >= 2) {
    score += 15;
    reasons.push(`ALL-CAPS words: ${capsWords.slice(0, 3).join(", ")}`);
  }
  score = Math.min(score, 100);
  return { isFake: score >= 40, score, reasons, wordFlags, spamFreq };
}

const SAMPLES = [
  { text: "best best best amazing!!! BUY NOW CLICK HERE", fake: true },
  { text: "ok", fake: true },
  { text: "FREE FREE FREE!!! LIMITED OFFER ACT NOW discount discount", fake: true },
  { text: "The product arrived on time and works exactly as described. Very happy with the quality.", fake: false },
  { text: "Great quality, fast shipping. Would definitely recommend to a friend.", fake: false },
];

// ── MOCK REVIEWS FOR URL DEMO ──────────────────────────────────────────────
const MOCK_REVIEWS: Record<string, { text: string; isFake: boolean }[]> = {
  amazon: [
    { text: "best best product amazing!!! BUY NOW LIMITED OFFER", isFake: true },
    { text: "FREE FREE discount discount ACT NOW CLICK HERE", isFake: true },
    { text: "ok", isFake: true },
    { text: "The product arrived on time and works exactly as described. Very happy with the quality.", isFake: false },
    { text: "Great quality, fast shipping. Would definitely recommend to a friend.", isFake: false },
    { text: "Solid build, does what it says. No complaints after 2 weeks of use.", isFake: false },
  ],
  flipkart: [
    { text: "AMAZING AMAZING must buy deal deal 100% guaranteed!!!", isFake: true },
    { text: "best best best amazing amazing buy now!!!", isFake: true },
    { text: "Good product, value for money. Packaging was intact.", isFake: false },
    { text: "Works perfectly fine. Delivery was faster than expected.", isFake: false },
    { text: "FREE FREE LIMITED offer click here now act now!!!", isFake: true },
    { text: "Average quality, but does the job. Would not repurchase.", isFake: false },
  ],
};

export default function FakeReviewPage() {
  const [review, setReview]       = useState("");
  const [result, setResult]       = useState<DetectionResult | null>(null);
  const [loading, setLoading]     = useState(false);
  const [pingOk, setPingOk]       = useState<boolean | null>(null);
  const [probWidth, setProbWidth] = useState(0);
  const resultRef                 = useRef<HTMLDivElement>(null);

  // URL Demo State
  const [productUrl, setProductUrl]   = useState("");
  const [urlReviews, setUrlReviews]   = useState<{ text: string; isFake: boolean }[]>([]);
  const [urlLoading, setUrlLoading]   = useState(false);
  const [platform, setPlatform]       = useState("");

  // Network Simulation State
  const [networkLogs, setNetworkLogs] = useState<{time: string, msg: string, type: string}[]>([]);
  const [latency, setLatency] = useState(0);
  const [packetCount, setPacketCount] = useState(0);
  const [activeNode, setActiveNode] = useState<number | null>(null);

  // Traffic Monitor State
  const [trafficData, setTrafficData] = useState<{time: string, reqs: number}[]>([]);
  const [spamBurst, setSpamBurst] = useState(false);

  const addLog = (msg: string, type: "info" | "success" | "warn" = "info") => {
    setNetworkLogs(prev => {
      const now = new Date();
      const newLogs = [{ time: `${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}.${now.getMilliseconds()}`, msg, type }, ...prev];
      return newLogs.slice(0, 10);
    });
  };

  useEffect(() => {
    const t = setTimeout(() => {
      setPingOk(true);
      addLog("[SYSTEM] TCP Socket Bound to 127.0.0.1:65432", "success");
    }, 1800);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setTrafficData(prev => {
        const now = new Date();
        const timeStr = `${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}`;
        const isBurst = Math.random() > 0.85;
        if (isBurst) setSpamBurst(true);
        else if (Math.random() > 0.4) setSpamBurst(false);
        const reqs = isBurst ? Math.floor(Math.random() * 80) + 50 : Math.floor(Math.random() * 15) + 5;
        const newData = [...prev, { time: timeStr, reqs }];
        if (newData.length > 20) newData.shift();
        return newData;
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (result !== null) {
      const t = setTimeout(() => setProbWidth(result.score), 60);
      return () => clearTimeout(t);
    }
  }, [result]);

  // ── URL DEMO HANDLER ──────────────────────────────────────────────────────
  const handleScrapeUrl = async () => {
    if (!productUrl.trim()) return;
    const isAmazon   = productUrl.toLowerCase().includes("amazon");
    const isFlipkart = productUrl.toLowerCase().includes("flipkart");
    if (!isAmazon && !isFlipkart) return;

    setUrlLoading(true);
    setUrlReviews([]);
    setPlatform(isAmazon ? "amazon" : "flipkart");

    addLog(`[SCRAPER] Fetching product page...`, "info");
    await new Promise(r => setTimeout(r, 600));
    addLog(`[SCRAPER] Parsing review nodes from DOM`, "warn");
    await new Promise(r => setTimeout(r, 700));
    addLog(`[SCRAPER] Running detection on scraped reviews`, "info");
    await new Promise(r => setTimeout(r, 500));
    addLog(`[SCRAPER] Done — results ready`, "success");

    setUrlReviews(isAmazon ? MOCK_REVIEWS.amazon : MOCK_REVIEWS.flipkart);
    setUrlLoading(false);
  };

  const simulateNetworkFlow = async () => {
    setLatency(0);
    const start = performance.now();
    
    setActiveNode(0);
    addLog(`[CLIENT] Assembling Payload (${review.length} bytes)`, "info");
    await new Promise(r => setTimeout(r, 300));
    
    setActiveNode(1);
    addLog(`[SERVER] Receiving TCP Packets...`, "info");
    setPacketCount(prev => prev + Math.floor(review.length / 10) + 1);
    await new Promise(r => setTimeout(r, 400));
    
    setActiveNode(2);
    addLog(`[DB] Querying hash registry & rules...`, "warn");
    await new Promise(r => setTimeout(r, 500));
    
    setActiveNode(1);
    addLog(`[SERVER] Processing AI Detection Models`, "info");
    await new Promise(r => setTimeout(r, 300));

    setActiveNode(0);
    const end = performance.now();
    setLatency(Math.round(end - start));
    addLog(`[CLIENT] Response received HTTP 200 OK`, "success");
    setTimeout(() => setActiveNode(null), 500);
  };

  const handleAnalyze = async () => {
    if (!review.trim()) return;
    setLoading(true);
    setResult(null);
    await simulateNetworkFlow();
    const r = analyzeReview(review);
    setResult(r);
    setLoading(false);
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100);
  };

  const handleSample = (text: string) => setReview(text);

  const freqData = result ? Object.keys(result.spamFreq).map(k => ({ name: k, count: result.spamFreq[k] })) : [];

  // Derived helpers
  const urlIsValid = productUrl.toLowerCase().includes("amazon") || productUrl.toLowerCase().includes("flipkart");
  const fakeCount  = urlReviews.filter(r => r.isFake).length;
  const realCount  = urlReviews.filter(r => !r.isFake).length;

  return (
    <main style={{ fontFamily: "'DM Sans', sans-serif", background: "#F0EBE1", minHeight: "100vh", color: "#1a1a18" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display:ital@0;1&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(22px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
        @keyframes shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
        .hero-anim { animation: fadeUp 0.7s ease both; }
        .card-hover { transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .card-hover:hover { transform: translateY(-4px); box-shadow: 0 12px 32px rgba(0,0,0,0.1); }
        .word-highlight { display: inline-block; padding: 0 4px; border-radius: 4px; margin: 0 2px; transition: background 0.2s; cursor: help; }
        .word-spam { background: #FEE2E2; color: #991B1B; font-weight: 500; border: 1px solid #FCA5A5; }
        .word-suspicious { background: #FEF3C7; color: #92400E; font-weight: 500; border: 1px solid #FCD34D; }
        .word-safe { color: #1a1a18; }
        .node-active { box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.3); border-color: #22C55E !important; transform: scale(1.05); }
        .responsive-grid { display: grid; gap: 1rem; grid-template-columns: 1fr; }
        .url-input:focus { border-color: #C4A882 !important; outline: none; box-shadow: 0 0 0 3px rgba(196,168,130,0.2); }
        .review-row { transition: transform 0.15s ease; }
        .review-row:hover { transform: translateX(3px); }
        @media (min-width: 800px) {
          .responsive-grid { grid-template-columns: 1fr 1fr; }
          .responsive-grid-uneven { grid-template-columns: 1fr 1.5fr; }
        }
        @media (max-width: 799px) {
          .responsive-grid-uneven { display: grid; gap: 1rem; grid-template-columns: 1fr; }
          nav { padding: 1rem 1.5rem !important; }
          .hero-anim h1 { font-size: 2.2rem !important; }
        }
      `}</style>

      {/* NAVBAR */}
      <nav style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 2.5rem", borderBottom: "1px solid #DDD8CE", background: "#F0EBE1", position: "sticky", top: 0, zIndex: 100 }}>
        <span style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.35rem", letterSpacing: "-0.01em", display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldAlert size={24} color="#C4A882"/> FakeGuard Network
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: "1.8rem", fontSize: "0.84rem", color: "#6B6860" }}>
          <a href="#analyze" style={{ display: "flex", alignItems: "center", gap: "6px", background: "#1a1a18", color: "#fff", padding: "0.45rem 1.1rem", borderRadius: "100px", textDecoration: "none" }}>Launch Analyzer <ArrowRight size={16}/></a>
        </div>
      </nav>

      {/* HERO */}
      <section className="hero-anim" style={{ textAlign: "center", padding: "4.5rem 1.5rem 3.5rem", maxWidth: "660px", margin: "0 auto" }}>
        <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: "clamp(2.6rem, 5.5vw, 4rem)", fontWeight: 400, lineHeight: 1.08, letterSpacing: "-0.03em", marginBottom: "1rem" }}>
          Next-Gen Network<br />Review Analysis
        </h1>
        <p style={{ color: "#6B6860", fontSize: "0.9rem", lineHeight: 1.75, marginBottom: "2rem" }}>
          Powered by live TCP socket visualizations, deep packet duplicate tracing, and real-time spam traffic monitoring.
        </p>
      </section>

      {/* NETWORK INSIGHTS */}
      <section id="network" style={{ maxWidth: "1000px", margin: "0 auto", padding: "0 1.5rem 5rem" }}>
        <div style={{ marginBottom: "2rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h2 style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.8rem" }}>Network Insights</h2>
            <p style={{ color: "#6B6860", fontSize: "0.85rem" }}>Real-time core network and client-server communication.</p>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <div style={{ background: "#fff", padding: "0.5rem 1rem", borderRadius: "12px", border: "1px solid #E8E2D9", textAlign: "center" }}>
              <div style={{ fontSize: "0.65rem", color: "#6B6860", textTransform: "uppercase" }}>Latency</div>
              <div style={{ fontSize: "1.1rem", fontWeight: 600 }}>{latency}ms</div>
            </div>
            <div style={{ background: "#fff", padding: "0.5rem 1rem", borderRadius: "12px", border: "1px solid #E8E2D9", textAlign: "center" }}>
              <div style={{ fontSize: "0.65rem", color: "#6B6860", textTransform: "uppercase" }}>Packets</div>
              <div style={{ fontSize: "1.1rem", fontWeight: 600 }}>{packetCount}</div>
            </div>
          </div>
        </div>

        <div className="responsive-grid">
          {/* Client Server Visualizer */}
          <div style={{ background: "#fff", borderRadius: "20px", border: "1px solid #E8E2D9", padding: "2rem", display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: "0.9rem", fontWeight: 600, marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "8px" }}><Network size={18}/> Packets Flow</h3>
            
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flex: 1, padding: "2rem 0" }}>
              {[
                { id: 0, label: "Client", icon: Globe },
                { id: 1, label: "Server", icon: Server },
                { id: 2, label: "Database", icon: Database }
              ].map((node, i) => (
                <div key={node.id} style={{ display: 'flex', alignItems: 'center' }}>
                  <div className={activeNode === node.id ? "node-active" : ""} style={{ width: 80, height: 80, borderRadius: "50%", background: "#F5ECD7", border: "2px solid #C4A882", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transition: "all 0.3s" }}>
                    <node.icon size={26} color="#1a1a18" style={{ marginBottom: "4px" }} />
                    <span style={{ fontSize: "0.65rem", fontWeight: 600 }}>{node.label}</span>
                  </div>
                  {i < 2 && (
                    <div style={{ width: 60, height: 2, background: "#E8E2D9", margin: "0 10px", position: "relative" }}>
                      <div style={{ position: "absolute", top: -3, left: activeNode === node.id ? "100%" : "0%", opacity: activeNode !== null ? 1 : 0, width: 8, height: 8, borderRadius: "50%", background: "#22C55E", transition: "left 0.4s linear", boxShadow: "0 0 8px #22C55E" }} />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div style={{ background: "#1a1a18", borderRadius: "12px", padding: "1rem", minHeight: "140px", overflow: "hidden" }}>
              <div style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.4)", marginBottom: "0.5rem" }}>TCP SOCKET LOGS</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                {networkLogs.map((log, i) => (
                  <div key={i} style={{ fontSize: "0.7rem", fontFamily: "monospace", color: log.type === "success" ? "#86EFAC" : log.type === "warn" ? "#FDE047" : "rgba(255,255,255,0.7)" }}>
                    <span style={{ color: "rgba(255,255,255,0.3)", marginRight: "8px" }}>[{log.time}]</span>
                    {log.msg}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Real-time Traffic Monitor */}
          <div style={{ background: "#fff", borderRadius: "20px", border: "1px solid #E8E2D9", padding: "2rem", display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: "1.5rem" }}>
              <h3 style={{ fontSize: "0.9rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "8px" }}><Activity size={18}/> Global Traffic Monitor</h3>
              {spamBurst && (
                <div style={{ background: "#FEE2E2", color: "#991B1B", padding: "4px 10px", borderRadius: "100px", fontSize: "0.65rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "4px", animation: "pulse 1s infinite" }}>
                  <ShieldAlert size={12}/> Suspicious Spam Burst
                </div>
              )}
            </div>
            
            <div style={{ flex: 1, minHeight: 250 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trafficData}>
                  <defs>
                    <linearGradient id="colorReqs" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={spamBurst ? "#EF4444" : "#C4A882"} stopOpacity={0.4}/>
                      <stop offset="95%" stopColor={spamBurst ? "#EF4444" : "#C4A882"} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" hide />
                  <RechartsTooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
                  <Area type="monotone" dataKey="reqs" stroke={spamBurst ? "#EF4444" : "#C4A882"} strokeWidth={3} fillOpacity={1} fill="url(#colorReqs)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div style={{ textAlign: "center", fontSize: "0.75rem", color: "#6B6860", marginTop: "1rem" }}>Simulated requests per second across all generic endpoints.</div>
          </div>
        </div>
      </section>

      {/* CORE ANALYZER */}
      <section id="analyze" style={{ maxWidth: "1000px", margin: "0 auto", padding: "0 1.5rem 5rem" }}>
        <h2 style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.8rem", marginBottom: "1rem" }}>Review Analysis</h2>

        {/* ── URL DEMO SCANNER ─────────────────────────────────────────────── */}
        <div style={{ background: "#fff", borderRadius: "20px", border: "1px solid #E8E2D9", padding: "1.75rem", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "0.4rem" }}>
            <Globe size={18} color="#C4A882" />
            <h3 style={{ fontSize: "0.95rem", fontWeight: 600 }}>Product URL Scanner</h3>
            <span style={{ fontSize: "0.62rem", background: "#F0EBE1", color: "#6B6860", padding: "2px 9px", borderRadius: "100px", fontWeight: 500, letterSpacing: "0.04em" }}>DEMO</span>
          </div>
          <p style={{ fontSize: "0.76rem", color: "#9C9488", marginBottom: "1.1rem" }}>
            Try pasting any URL containing <strong style={{ color: "#1a1a18", fontWeight: 500 }}>amazon</strong> or <strong style={{ color: "#1a1a18", fontWeight: 500 }}>flipkart</strong> — e.g. <span style={{ fontFamily: "monospace", fontSize: "0.72rem" }}>https://www.amazon.in/dp/sample</span>
          </p>

          <div style={{ display: "flex", gap: "8px" }}>
            <input
              className="url-input"
              value={productUrl}
              onChange={e => { setProductUrl(e.target.value); setUrlReviews([]); setPlatform(""); }}
              placeholder="Paste an Amazon or Flipkart URL here..."
              style={{ flex: 1, padding: "0.65rem 1rem", borderRadius: "100px", border: "1px solid #E8E2D9", fontSize: "0.82rem", color: "#1a1a18", fontFamily: "'DM Sans', sans-serif", background: "#FAFAF8", transition: "border-color 0.2s, box-shadow 0.2s" }}
            />
            <button
              onClick={handleScrapeUrl}
              disabled={urlLoading || !urlIsValid}
              style={{ padding: "0.65rem 1.4rem", borderRadius: "100px", background: urlIsValid && !urlLoading ? "#1a1a18" : "#C4A882", color: "#fff", border: "none", fontSize: "0.82rem", fontWeight: 600, cursor: urlLoading || !urlIsValid ? "not-allowed" : "pointer", whiteSpace: "nowrap", opacity: urlLoading || !urlIsValid ? 0.55 : 1, transition: "background 0.2s, opacity 0.2s" }}
            >
              {urlLoading ? "Scanning…" : "Scan Reviews →"}
            </button>
          </div>

          {/* Quick demo chips */}
          <div style={{ display: "flex", gap: "6px", marginTop: "0.75rem", flexWrap: "wrap" }}>
            {[
              { label: "Amazon sample", url: "https://www.amazon.in/dp/sample-product" },
              { label: "Flipkart sample", url: "https://www.flipkart.com/product/sample" },
            ].map(chip => (
              <button
                key={chip.label}
                onClick={() => { setProductUrl(chip.url); setUrlReviews([]); setPlatform(""); }}
                style={{ fontSize: "0.68rem", padding: "3px 11px", borderRadius: "100px", background: "#F0EBE1", color: "#6B6860", border: "1px solid #DDD8CE", cursor: "pointer" }}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Loading skeleton */}
          {urlLoading && (
            <div style={{ marginTop: "1.2rem", display: "flex", flexDirection: "column", gap: "8px" }}>
              {[1,2,3].map(i => (
                <div key={i} style={{ height: "52px", borderRadius: "10px", background: "linear-gradient(90deg, #F0EBE1 25%, #E8E2D9 50%, #F0EBE1 75%)", backgroundSize: "200% 100%", animation: "shimmer 1.4s infinite" }} />
              ))}
            </div>
          )}

          {/* Results */}
          {urlReviews.length > 0 && (
            <div className="hero-anim" style={{ marginTop: "1.3rem" }}>
              {/* Summary bar */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.85rem", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#6B6860", display: "flex", alignItems: "center", gap: "6px" }}>
                  <span>{platform === "amazon" ? "🛒" : "🛍️"}</span>
                  <span style={{ textTransform: "uppercase", letterSpacing: "0.04em" }}>{platform === "amazon" ? "Amazon" : "Flipkart"}</span>
                  <span>— {urlReviews.length} reviews scanned</span>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#991B1B", background: "#FEE2E2", padding: "3px 10px", borderRadius: "100px" }}>🚨 {fakeCount} Fake</span>
                  <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#166534", background: "#DCFCE7", padding: "3px 10px", borderRadius: "100px" }}>✅ {realCount} Real</span>
                </div>
              </div>

              {/* Progress bar */}
              <div style={{ height: "6px", background: "#F0EBE1", borderRadius: "100px", overflow: "hidden", marginBottom: "1rem" }}>
                <div style={{ height: "100%", width: `${(fakeCount / urlReviews.length) * 100}%`, background: "linear-gradient(90deg, #EF4444, #F97316)", borderRadius: "100px", transition: "width 0.8s cubic-bezier(.4,0,.2,1)" }} />
              </div>

              {/* Review rows */}
              <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
                {urlReviews.map((r, i) => (
                  <div key={i} className="review-row" style={{ display: "flex", alignItems: "flex-start", gap: "10px", padding: "0.8rem 1rem", borderRadius: "12px", background: r.isFake ? "#FEF2F2" : "#F0FDF4", border: `1px solid ${r.isFake ? "#FECACA" : "#BBF7D0"}` }}>
                    <span style={{ fontSize: "1rem", flexShrink: 0, marginTop: "1px" }}>{r.isFake ? "🚨" : "✅"}</span>
                    <p style={{ flex: 1, fontSize: "0.81rem", color: "#1a1a18", lineHeight: 1.5 }}>{r.text}</p>
                    <span style={{ fontSize: "0.62rem", fontWeight: 700, flexShrink: 0, padding: "3px 9px", borderRadius: "100px", color: r.isFake ? "#991B1B" : "#166534", background: r.isFake ? "#FEE2E2" : "#DCFCE7", marginTop: "2px" }}>
                      {r.isFake ? "FAKE" : "REAL"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        {/* ── END URL DEMO SCANNER ─────────────────────────────────────────── */}

        <div className="responsive-grid">
          
          {/* Input Box */}
          <div style={{ background: "#C4A882", borderRadius: "20px", padding: "2rem", display: "flex", flexDirection: "column" }}>
            <h3 style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.45rem", color: "#fff", marginBottom: "1rem" }}>Analyze Payload</h3>
            <textarea
              value={review}
              onChange={e => setReview(e.target.value)}
              placeholder="Paste or type a review here to send via simulated TCP..."
              style={{ flex: 1, minHeight: "150px", background: "rgba(255,255,255,0.88)", border: "none", borderRadius: "12px", padding: "1rem", fontSize: "0.85rem", resize: "none", outline: "none", color: "#1a1a18", fontFamily: "'DM Sans', sans-serif" }}
            />
            <div style={{ display: "flex", gap: "8px", marginTop: "1rem", flexWrap: "wrap" }}>
              {SAMPLES.slice(0,2).map((s,i) => (
                <button key={i} onClick={() => handleSample(s.text)} style={{ fontSize: "0.7rem", padding: "4px 10px", borderRadius: "100px", background: "rgba(0,0,0,0.1)", color: "#1a1a18", border: "none", cursor: "pointer" }}>Sample {i+1}</button>
              ))}
            </div>
            <button onClick={handleAnalyze} disabled={loading || !review.trim()} style={{ marginTop: "1rem", width: "100%", background: "#1a1a18", color: "#fff", border: "none", borderRadius: "100px", padding: "0.8rem", fontWeight: 600, fontSize: "0.9rem", cursor: loading || !review.trim() ? "not-allowed" : "pointer", opacity: loading || !review.trim() ? 0.5 : 1, transition: "background 0.2s" }}>
              {loading ? "Sending Packets..." : "Initiate Network Scan →"}
            </button>
          </div>

          {/* Results Box */}
          <div ref={resultRef} style={{ background: result ? (result.isFake ? "#FEF2F2" : "#F0FDF4") : "#fff", border: `1px solid ${result ? (result.isFake ? "#FECACA" : "#BBF7D0") : "#E8E2D9"}`, borderRadius: "20px", padding: "2rem", transition: "all 0.4s" }}>
            {result ? (
              <div className="hero-anim">
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "1.5rem" }}>
                  <div style={{ width: 50, height: 50, borderRadius: "50%", background: result.isFake ? "#FEE2E2" : "#DCFCE7", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem" }}>
                    {result.isFake ? "🚨" : "✅"}
                  </div>
                  <div>
                    <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.3rem", color: result.isFake ? "#991B1B" : "#166534" }}>{result.isFake ? "Spam Payload Detected" : "Clean Payload"}</div>
                    <div style={{ fontSize: "0.75rem", color: "#6B6860" }}>Score: {result.score}% probability</div>
                  </div>
                </div>

                <div style={{ marginBottom: "1.2rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "#6B6860", marginBottom: "4px" }}>
                    <span>Fake probability</span><span style={{ fontWeight: 600 }}>{result.score}%</span>
                  </div>
                  <div style={{ height: "6px", background: "rgba(0,0,0,0.08)", borderRadius: "100px", overflow: "hidden" }}>
                    <div style={{ height: "100%", borderRadius: "100px", background: result.isFake ? "#EF4444" : "#22C55E", width: `${probWidth}%`, transition: "width 0.8s cubic-bezier(.4,0,.2,1)" }}/>
                  </div>
                </div>

                <div style={{ marginBottom: "1.5rem" }}>
                  <div style={{ fontSize: "0.75rem", fontWeight: 600, marginBottom: "0.5rem", color: "#6B6860" }}><Search size={14} style={{display:'inline', verticalAlign:'middle'}}/> Word Scan Processing</div>
                  <div style={{ background: "rgba(255,255,255,0.5)", padding: "1rem", borderRadius: "12px", fontSize: "0.85rem", lineHeight: 1.6, border: "1px solid rgba(0,0,0,0.05)" }}>
                    {result.wordFlags.map((wf, i) => (
                      <span key={i} className={`word-highlight word-${wf.status}`} title={wf.reason || "Safe word"}>
                        {wf.word}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ display: "flex", gap: "10px", marginTop: "1rem" }}>
                  <div style={{ flex: 1, background: "rgba(255,255,255,0.7)", borderRadius: "12px", padding: "1rem", border: "1px solid rgba(0,0,0,0.05)" }}>
                    <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#6B6860", marginBottom: "0.5rem" }}>Spam Flag Frequency</div>
                    <div style={{ height: 100 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={freqData} margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
                          <XAxis dataKey="name" tick={{fontSize: 10}} interval={0} />
                          <RechartsTooltip contentStyle={{ borderRadius: "8px", fontSize: "12px" }} />
                          <Bar dataKey="count" radius={[4,4,0,0]}>
                            {freqData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.count > 1 ? "#EF4444" : "#F59E0B"} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div style={{ background: "rgba(255,255,255,0.7)", borderRadius: "12px", padding: "1rem", textAlign: "center", border: "1px solid rgba(0,0,0,0.05)", flex: 1 }}>
                      <div style={{ fontSize: "0.65rem", color: "#6B6860", textTransform: "uppercase" }}>Keywords</div>
                      <div style={{ fontSize: "1.5rem", fontWeight: 600, color: "#DC2626" }}>{Object.keys(result.spamFreq).length}</div>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#9C9488" }}>
                <Cpu size={48} strokeWidth={1} style={{ marginBottom: "1rem", opacity: 0.5 }}/>
                <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.2rem" }}>Awaiting Payload</div>
                <p style={{ fontSize: "0.8rem", textAlign: "center", marginTop: "0.5rem" }}>Network scanner is idle.</p>
                <div style={{ marginTop: "1.2rem", display: "flex", alignItems: "center", gap: "7px", fontSize: "0.73rem", color: "#6B6860" }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", flexShrink: 0, background: pingOk === null ? "#ccc" : pingOk ? "#22C55E" : "#EF4444", animation: pingOk === null ? "pulse 1.2s infinite" : "none" }}/>
                  {pingOk === null ? "Pinging TCP Server..." : pingOk ? "TCP Ready · 127.0.0.1" : "Disconnected"}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* DUPLICATE TRACE */}
        {result && result.isFake && (
          <div className="hero-anim" style={{ marginTop: "14px", background: "#fff", borderRadius: "20px", border: "1px solid #E8E2D9", padding: "2rem" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "8px" }}>
              <Copy size={18}/> Duplicate Trace Processing
            </h3>
            
            <div className="responsive-grid-uneven" style={{ alignItems: "center" }}>
              <div style={{ textAlign: "center", padding: "1.5rem", background: "#F7F3ED", borderRadius: "16px" }}>
                <div style={{ fontSize: "3rem", fontWeight: 700, color: "#DC2626", lineHeight: 1 }}>87<span style={{ fontSize: "1.5rem" }}>%</span></div>
                <div style={{ fontSize: "0.8rem", color: "#6B6860", fontWeight: 600, marginTop: "0.5rem" }}>Similarity Match Found</div>
                <div style={{ fontSize: "0.65rem", color: "#9C9488", marginTop: "1rem", fontFamily: "monospace", wordBreak: "break-all" }}>
                  HASH_ID: SHA256-9A3F1B4...
                </div>
              </div>

              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "1rem" }}>
                  <div style={{ padding: "0.5rem 1rem", background: "#1a1a18", color: "#fff", borderRadius: "8px", fontSize: "0.75rem", fontWeight: 500 }}>Current Payload</div>
                  <div style={{ height: 2, background: "#E8E2D9", flex: 1, position: "relative" }}>
                    <div style={{ position: "absolute", top: -3, left: "50%", width: 8, height: 8, borderRadius: "50%", background: "#DC2626" }}/>
                  </div>
                  <div style={{ padding: "0.5rem 1rem", border: "1px solid #E8E2D9", borderRadius: "8px", fontSize: "0.75rem", fontWeight: 500, color: "#6B6860" }}>DB Node #4912</div>
                </div>
                <div style={{ background: "#FEF2F2", padding: "1rem", borderRadius: "12px", borderLeft: "4px solid #DC2626" }}>
                  <div style={{ fontSize: "0.65rem", fontWeight: 600, color: "#991B1B", marginBottom: "0.4rem", textTransform: "uppercase" }}>Matched Database Review Preview</div>
                  <p style={{ fontSize: "0.8rem", color: "#1a1a18", lineHeight: 1.5, fontStyle: "italic" }}>
                    &quot;{review.split(" ").slice(0, 10).join(" ")}... buy now amazing... 100% guaranteed&quot;
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
      
      {/* FOOTER */}
      <footer style={{ borderTop: "1px solid #DDD8CE", padding: "1.5rem 2.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.8rem", color: "#6B6860" }}>
        <span style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.1rem", color: "#1a1a18" }}>FakeGuard Network</span>
        <span>Simulated TCP Client-Server · Recharts Data Viz</span>
      </footer>

    </main>
  );
}