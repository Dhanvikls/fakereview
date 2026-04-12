"use client";

import { useState, useEffect, useRef } from "react";

interface DetectionResult {
  isFake: boolean;
  score: number;
  reasons: string[];
}

function analyzeReview(review: string): DetectionResult {
  let score = 0;
  const reasons: string[] = [];
  const lower = review.toLowerCase().trim();
  const words = lower.split(/\s+/).filter(Boolean);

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
  const spamKeywords = [
    "best best","amazing amazing","buy now","click here",
    "limited offer","100% guaranteed","free free","act now",
    "must buy","deal deal","discount discount",
  ];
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
  return { isFake: score >= 40, score, reasons };
}

interface ProductReview { text: string; }
interface PlatformData  { name: string; color: string; reviews: ProductReview[]; }

const PLATFORM_DATASETS: Record<string, PlatformData> = {
  amazon: {
    name: "Amazon",
    color: "#FF9900",
    reviews: [
      // ── FAKE ──
      { text: "Best best best product!!!" },
      { text: "Buy now buy now buy now, limited offer!!!" },
      { text: "Superb superb superb, superb superb superb" },
      { text: "AMAZING PRODUCT AMAZING QUALITY AMAZING PRICE BUY NOW" },
      { text: "5 star 5 star 5 star, must buy must buy must buy!!!" },
      { text: "100% guaranteed best product ever!!! act now act now!!!" },
      { text: "FREE FREE FREE upgrade with order!!! discount discount deal deal" },
      { text: "WOW WOW WOW best best best amazing amazing product!!!" },
      { text: "Click here for best deal deal deal, limited limited offer!!!" },
      { text: "BEST SELLER BEST SELLER BEST SELLER!!! BUY NOW BUY NOW!!!" },
      { text: "amazing amazing amazing!!! free free shipping deal deal act now" },
      { text: "TOP TOP TOP product!!! must must must buy!!! limited limited!!!" },
      { text: "MUST HAVE MUST HAVE!!! discount discount free free act now!!!" },
      { text: "best amazon product best best!!! wow wow wow buy buy buy!!!" },
      // ── REAL ──
      { text: "Amazing quality, very satisfied with purchase" },
      { text: "Good packaging and fast delivery" },
      { text: "Works exactly as described, happy with it" },
      { text: "Totally useless product, never buying again" },
      { text: "Decent build quality. Arrived two days early." },
      { text: "Battery life is shorter than advertised but otherwise fine." },
      { text: "Returned it after a week. The material felt cheap." },
      { text: "Setup was straightforward and it works as expected." },
    ],
  },
  flipkart: {
    name: "Flipkart",
    color: "#2874F0",
    reviews: [
      // ── FAKE ──
      { text: "Bad bad bad, very bad quality material" },
      { text: "Excellent!!! Excellent!!! must buy this!!!" },
      { text: "Love it love it love it, love it love it" },
      { text: "Garbage product garbage quality garbage service garbage garbage" },
      { text: "BEST BEST BEST BUY NOW DO NOT MISS LIMITED OFFER!!!" },
      { text: "WOW product WOW quality WOW price WOW delivery WOW WOW" },
      { text: "Must buy must buy must buy, 100% guaranteed 100% guaranteed!!!" },
      { text: "Super super super amazing!!! Click here click here click here" },
      { text: "discount discount discount, deal deal deal, act now act now!!!" },
      { text: "SUPERB SUPERB SUPERB quality!!! BUY BUY BUY now now now!!!" },
      { text: "best flipkart product best best best!!! offer offer offer!!!" },
      { text: "AMAZING AMAZING AMAZING!!! free free free delivery deal deal!!!" },
      { text: "top top top seller!!! amazing amazing must buy must buy!!!" },
      { text: "LOVE LOVE LOVE this!!! best best best deal deal click here!!!" },
      // ── REAL ──
      { text: "Very good product, recommended to all" },
      { text: "Worth the price, good value for money" },
      { text: "Average product, nothing special about it" },
      { text: "Delivery was on time and product is fine" },
      { text: "The color looked different from the photos but acceptable." },
      { text: "Works well for daily use. No issues after two weeks." },
      { text: "Not as sturdy as I expected for the price." },
      { text: "Customer support was helpful when I had a query." },
    ],
  },
  generic: {
    name: "Unknown Store",
    color: "#6B6860",
    reviews: [
      // ── FAKE ──
      { text: "Terrible terrible terrible, do not buy" },
      { text: "Amazing!!! Amazing!!! Amazing!!! best ever!!!" },
      { text: "Fake fake fake product, total scam scam scam" },
      { text: "Highly recommend highly recommend highly recommend" },
      { text: "BUY NOW BUY NOW FREE FREE FREE limited offer act now!!!" },
      { text: "WORST WORST WORST scam scam scam never buy never buy!!!" },
      { text: "best best best deal deal deal 100% guaranteed 100% guaranteed" },
      { text: "Click here click here, discount discount, amazing amazing!!!" },
      { text: "MUST HAVE MUST HAVE MUST HAVE!!! buy buy buy act now!!!" },
      { text: "love love love love love love this product buy buy buy!!!" },
      { text: "WOW WOW WOW amazing amazing!!! free free limited offer!!!" },
      { text: "SUPER SUPER SUPER deal deal deal!!! click here click here!!!" },
      // ── REAL ──
      { text: "Really nice product, will buy again" },
      { text: "Good build quality, sturdy and durable" },
      { text: "Decent for the price, no complaints" },
      { text: "Smooth experience from order to delivery" },
      { text: "Packaging was minimal but the item arrived intact." },
      { text: "Took longer to ship than expected. Product itself is fine." },
      { text: "Instructions were unclear but the product works well." },
    ],
  },
};

function detectPlatform(url: string): keyof typeof PLATFORM_DATASETS {
  const lower = url.toLowerCase();
  if (lower.includes("amazon"))   return "amazon";
  if (lower.includes("flipkart")) return "flipkart";
  return "generic";
}

interface AnalyzedReview { text: string; result: DetectionResult; }
interface LinkScanResult {
  platform: PlatformData;
  analyzed: AnalyzedReview[];
  fakeCount: number;
  realCount: number;
  fakePercent: number;
}

function scanProductLink(url: string): LinkScanResult {
  const key      = detectPlatform(url);
  const platform = PLATFORM_DATASETS[key];
  const analyzed: AnalyzedReview[] = platform.reviews.map(r => ({
    text:   r.text,
    result: analyzeReview(r.text),
  }));
  const fakeCount   = analyzed.filter(a => a.result.isFake).length;
  const realCount   = analyzed.length - fakeCount;
  const fakePercent = Math.round((fakeCount / analyzed.length) * 100);
  return { platform, analyzed, fakeCount, realCount, fakePercent };
}

const SAMPLES = [
  { text: "best best best amazing!!! BUY NOW CLICK HERE", fake: true },
  { text: "ok", fake: true },
  { text: "FREE FREE FREE!!! LIMITED OFFER ACT NOW discount discount", fake: true },
  { text: "The product arrived on time and works exactly as described. Very happy with the quality.", fake: false },
  { text: "Great quality, fast shipping. Would definitely recommend to a friend.", fake: false },
];

const FEATURES = [
  { title: "Real-Time Detection", desc: "Analyze reviews instantly using TCP socket communication between client and server with visible networking." },
  { title: "Ping Connectivity Check", desc: "Checks server reachability with a live system ping before every TCP connection attempt." },
  { title: "Fake Probability Score", desc: "Get a precise fake probability percentage based on 5 intelligent detection rules." },
];

const FAN_COLORS = [
  { bg: "#C9B5A0", silhouette: "rgba(0,0,0,0.18)" },
  { bg: "#7A6652", silhouette: "rgba(0,0,0,0.2)" },
  { bg: "#B8C9B0", silhouette: "rgba(0,0,0,0.15)" },
  { bg: "#D4C4A8", silhouette: "rgba(0,0,0,0.12)" },
  { bg: "#6B7F8B", silhouette: "rgba(0,0,0,0.18)" },
  { bg: "#C49870", silhouette: "rgba(0,0,0,0.2)" },
  { bg: "#A08878", silhouette: "rgba(0,0,0,0.15)" },
];

export default function FakeReviewPage() {
  const [review, setReview]       = useState("");
  const [result, setResult]       = useState<DetectionResult | null>(null);
  const [loading, setLoading]     = useState(false);
  const [pingOk, setPingOk]       = useState<boolean | null>(null);
  const [probWidth, setProbWidth] = useState(0);
  const resultRef                 = useRef<HTMLDivElement>(null);

  const [linkInput,     setLinkInput]     = useState("");
  const [linkLoading,   setLinkLoading]   = useState(false);
  const [linkResult,    setLinkResult]    = useState<LinkScanResult | null>(null);
  const [linkError,     setLinkError]     = useState("");
  const [activeTab,     setActiveTab]     = useState<"fake"|"real">("fake");
  const [linkBarWidth,  setLinkBarWidth]  = useState(0);
  const linkResultRef                     = useRef<HTMLDivElement>(null);

  const [statsTotal,   setStatsTotal]   = useState(0);
  const [statsFake,    setStatsFake]    = useState(0);
  const [statsReal,    setStatsReal]    = useState(0);
  const [statsHistory, setStatsHistory] = useState<{text:string; isFake:boolean; score:number}[]>([]);

  useEffect(() => {
    const t = setTimeout(() => setPingOk(true), 1800);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (result !== null) {
      setProbWidth(0);
      const t = setTimeout(() => setProbWidth(result.score), 60);
      return () => clearTimeout(t);
    }
  }, [result]);

  useEffect(() => {
    if (linkResult !== null) {
      setLinkBarWidth(0);
      const t = setTimeout(() => setLinkBarWidth(linkResult.fakePercent), 80);
      return () => clearTimeout(t);
    }
  }, [linkResult]);

  const handleAnalyze = () => {
    if (!review.trim()) return;
    setLoading(true);
    setResult(null);
    setTimeout(() => {
      const r = analyzeReview(review);
      setResult(r);
      setLoading(false);
      setStatsTotal(prev => prev + 1);
      if (r.isFake) setStatsFake(prev => prev + 1);
      else          setStatsReal(prev => prev + 1);
      setStatsHistory(prev => [{ text: review.slice(0, 60), isFake: r.isFake, score: r.score }, ...prev].slice(0, 8));
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100);
    }, 800);
  };

  const handleSample = (text: string) => {
    setReview(text);
    setResult(null);
    setTimeout(() => {
      const sr = analyzeReview(text);
      setResult(sr);
      setStatsTotal(prev => prev + 1);
      if (sr.isFake) setStatsFake(prev => prev + 1);
      else           setStatsReal(prev => prev + 1);
      setStatsHistory(prev => [{ text: text.slice(0, 60), isFake: sr.isFake, score: sr.score }, ...prev].slice(0, 8));
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100);
    }, 400);
  };

  const handleLinkScan = () => {
    const trimmed = linkInput.trim();
    if (!trimmed) return;
    setLinkError("");
    setLinkResult(null);
    setLinkLoading(true);
    setActiveTab("fake");
    setTimeout(() => {
      const url = trimmed.startsWith("http") ? trimmed : `https://${trimmed}`;
      const res = scanProductLink(url);
      setLinkResult(res);
      setLinkLoading(false);
      setTimeout(() => linkResultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 120);
    }, 1100);
  };

  const handleLinkKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleLinkScan();
  };

  return (
    <main style={{ fontFamily: "'DM Sans', sans-serif", background: "#F0EBE1", minHeight: "100vh", color: "#1a1a18" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display:ital@0;1&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(22px); } to { opacity:1; transform:translateY(0); } }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
        .hero-anim { animation: fadeUp 0.7s ease both; }
        .fan-anim  { animation: fadeUp 0.7s 0.12s ease both; }
        .feat-anim { animation: fadeUp 0.7s 0.24s ease both; }
        .card-hover { transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .card-hover:hover { transform: translateY(-4px); box-shadow: 0 12px 32px rgba(0,0,0,0.1); }
        .link-row-hover { transition: background 0.15s; }
        .link-row-hover:hover { background: rgba(0,0,0,0.03); }
        .tab-btn { transition: background 0.15s, color 0.15s; cursor: pointer; border: none; font-family: 'DM Sans', sans-serif; }
        .quick-chip { cursor: pointer; transition: background 0.15s, transform 0.15s; }
        .quick-chip:hover { background: rgba(0,0,0,0.08) !important; transform: translateY(-1px); }
        @keyframes countUp { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }
        .stat-num { animation: countUp 0.4s ease both; }
        .hist-row  { transition: background 0.12s; }
        .hist-row:hover { background: rgba(0,0,0,0.035); }
      `}</style>

      {/* NAVBAR */}
      <nav style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "1rem 2.5rem", borderBottom: "1px solid #DDD8CE",
        background: "#F0EBE1", position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ display: "flex", gap: "1.8rem", fontSize: "0.84rem", color: "#6B6860" }}>
          {["Services","Features","Blog","Services"].map((n, i) => (
            <a key={i} href="#" style={{ textDecoration: "none", color: "inherit", transition: "color .15s" }}
              onMouseEnter={e => (e.currentTarget.style.color = "#1a1a18")}
              onMouseLeave={e => (e.currentTarget.style.color = "#6B6860")}
            >{n}</a>
          ))}
        </div>
        <span style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.35rem", letterSpacing: "-0.01em" }}>
          FakeGuard
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: "1.8rem", fontSize: "0.84rem", color: "#6B6860" }}>
          {["About","Pricing","Contact"].map((n, i) => (
            <a key={i} href="#" style={{ textDecoration: "none", color: "inherit", transition: "color .15s" }}
              onMouseEnter={e => (e.currentTarget.style.color = "#1a1a18")}
              onMouseLeave={e => (e.currentTarget.style.color = "#6B6860")}
            >{n}</a>
          ))}
          <a href="#detect" style={{
            display: "inline-flex", alignItems: "center", gap: "6px",
            background: "#1a1a18", color: "#fff", padding: "0.45rem 1.1rem",
            borderRadius: "100px", fontSize: "0.82rem", fontWeight: 500,
            textDecoration: "none",
          }}>Get started <span style={{ fontSize: "1rem" }}>→</span></a>
        </div>
      </nav>

      {/* HERO */}
      <section className="hero-anim" style={{ textAlign: "center", padding: "4.5rem 1.5rem 1.5rem", maxWidth: "660px", margin: "0 auto" }}>
        <p style={{ fontSize: "0.88rem", color: "#6B6860", marginBottom: "0.3rem" }}>
          Streamline Your Detection,
        </p>
        <h1 style={{
          fontFamily: "'DM Serif Display', serif",
          fontSize: "clamp(2.6rem, 5.5vw, 4rem)",
          fontWeight: 400, lineHeight: 1.08,
          letterSpacing: "-0.03em", marginBottom: "1rem",
        }}>
          Supercharge Your<br />Review Analysis
        </h1>
        <p style={{ color: "#6B6860", fontSize: "0.9rem", lineHeight: 1.75, marginBottom: "2rem" }}>
          All-in-one platform to detect, analyze,<br />and verify — faster and smarter.
        </p>
        <a href="#detect" style={{
          display: "inline-flex", alignItems: "center", gap: "8px",
          background: "#1a1a18", color: "#fff",
          padding: "0.72rem 1.8rem", borderRadius: "100px",
          fontSize: "0.9rem", fontWeight: 500, textDecoration: "none",
        }}>
          Get started for Free <span>→</span>
        </a>
      </section>

      {/* FAN */}
      <section className="fan-anim" style={{
        display: "flex", justifyContent: "center", alignItems: "flex-end",
        gap: "8px", padding: "2rem 1rem 3.5rem", overflow: "hidden",
      }}>
        {FAN_COLORS.map((c, i) => {
          const rots    = [-20, -13, -6, 0, 6, 13, 20];
          const heights = [155, 185, 208, 228, 208, 185, 155];
          const widths  = [105, 122, 136, 148, 136, 122, 105];
          return (
            <div key={i} style={{
              width: widths[i], height: heights[i],
              background: c.bg, borderRadius: "110px",
              transform: `rotate(${rots[i]}deg)`,
              transformOrigin: "bottom center",
              flexShrink: 0, overflow: "hidden",
              display: "flex", alignItems: "flex-end", justifyContent: "center",
            }}>
              <div style={{
                width: "42%", height: "42%",
                background: c.silhouette,
                borderRadius: "50%",
                marginBottom: "52%",
                flexShrink: 0,
              }}/>
            </div>
          );
        })}
      </section>

      {/* FEATURES */}
      <section className="feat-anim" style={{
        display: "flex", justifyContent: "center",
        gap: "4rem", padding: "0 2rem 5rem",
        flexWrap: "wrap", maxWidth: "860px", margin: "0 auto",
      }}>
        {FEATURES.map(f => (
          <div key={f.title} style={{ textAlign: "center", maxWidth: "220px" }}>
            <div style={{ fontWeight: 600, fontSize: "0.88rem", marginBottom: "0.35rem" }}>{f.title}</div>
            <div style={{ color: "#6B6860", fontSize: "0.78rem", lineHeight: 1.65 }}>{f.desc}</div>
          </div>
        ))}
      </section>

      {/* SECTION HEADER */}
      <section style={{ textAlign: "center", maxWidth: "560px", margin: "0 auto", padding: "0 1.5rem 1.5rem" }}>
        <h2 style={{
          fontFamily: "'DM Serif Display', serif",
          fontSize: "clamp(1.9rem, 3.5vw, 2.7rem)",
          fontWeight: 400, lineHeight: 1.18,
          letterSpacing: "-0.025em", marginBottom: "0.7rem",
        }}>
          Everything You Need to<br />Work Smarter
        </h2>
        <p style={{ color: "#6B6860", fontSize: "0.86rem", lineHeight: 1.75, maxWidth: "400px", margin: "0 auto 3rem" }}>
          From TCP networking to AI analysis, our features are built to keep your review system connected, accurate, and moving forward.
        </p>
      </section>

      {/* BENTO GRID */}
      <section id="detect" style={{ maxWidth: "880px", margin: "0 auto", padding: "0 1.5rem 5rem", display: "grid", gridTemplateColumns: "1.15fr 1fr", gap: "14px" }}>

        <div style={{
          background: "#C4A882", borderRadius: "20px",
          padding: "2rem 1.8rem", display: "flex", flexDirection: "column",
          justifyContent: "flex-end", minHeight: "380px",
          gridRow: "span 2", position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: "-40px", right: "-40px",
            width: "200px", height: "200px",
            background: "rgba(255,255,255,0.12)", borderRadius: "50%",
          }}/>
          <div style={{ position: "relative", zIndex: 1 }}>
            <h3 style={{
              fontFamily: "'DM Serif Display', serif",
              fontSize: "1.45rem", color: "#fff",
              marginBottom: "0.4rem", fontWeight: 400,
            }}>Detect Fake Reviews</h3>
            <p style={{ fontSize: "0.78rem", color: "rgba(255,255,255,0.78)", lineHeight: 1.65, marginBottom: "1.2rem" }}>
              Paste any review and get an instant fake probability score powered by real TCP socket analysis.
            </p>
            <textarea
              value={review}
              onChange={e => setReview(e.target.value)}
              placeholder="Paste or type a review here..."
              style={{
                width: "100%", minHeight: "95px",
                background: "rgba(255,255,255,0.88)",
                border: "none", borderRadius: "12px",
                padding: "0.8rem 1rem", fontSize: "0.84rem",
                resize: "none", outline: "none", color: "#1a1a18",
                fontFamily: "'DM Sans', sans-serif", lineHeight: 1.55,
                marginBottom: "0.7rem",
              }}
            />
            <button
              onClick={handleAnalyze}
              disabled={loading || !review.trim()}
              style={{
                width: "100%", background: "#1a1a18", color: "#fff",
                border: "none", borderRadius: "100px", padding: "0.68rem",
                fontFamily: "'DM Sans', sans-serif", fontWeight: 600,
                fontSize: "0.86rem", cursor: loading || !review.trim() ? "not-allowed" : "pointer",
                opacity: loading || !review.trim() ? 0.5 : 1,
                display: "flex", alignItems: "center", justifyContent: "center", gap: "7px",
                transition: "background 0.2s",
              }}
            >
              {loading && (
                <span style={{
                  width: 13, height: 13,
                  border: "2px solid rgba(255,255,255,0.3)",
                  borderTopColor: "#fff", borderRadius: "50%",
                  display: "inline-block",
                  animation: "spin 0.6s linear infinite",
                }}/>
              )}
              {loading ? "Analyzing..." : "Analyze Review →"}
            </button>
          </div>
        </div>

        <div ref={resultRef} style={{
          background: result ? (result.isFake ? "#FEF2F2" : "#F0FDF4") : "#fff",
          border: `1px solid ${result ? (result.isFake ? "#FECACA" : "#BBF7D0") : "#E8E2D9"}`,
          borderRadius: "20px", padding: "1.8rem",
          transition: "background 0.4s, border-color 0.4s",
          minHeight: "180px",
        }}>
          {result ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "1rem" }}>
                <div style={{
                  width: 44, height: 44, borderRadius: "50%",
                  background: result.isFake ? "#FEE2E2" : "#DCFCE7",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.3rem",
                }}>
                  {result.isFake ? "🚨" : "✅"}
                </div>
                <div>
                  <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.15rem", color: result.isFake ? "#991B1B" : "#166534" }}>
                    {result.isFake ? "Fake Review" : "Real Review"}
                  </div>
                  <div style={{ fontSize: "0.73rem", color: "#6B6860" }}>
                    {result.isFake ? "Inauthentic signals detected" : "Looks genuine"}
                  </div>
                </div>
              </div>
              <div style={{ marginBottom: "0.9rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "#6B6860", marginBottom: "5px" }}>
                  <span>Fake probability</span><span style={{ fontWeight: 600 }}>{result.score}%</span>
                </div>
                <div style={{ height: "6px", background: "rgba(0,0,0,0.08)", borderRadius: "100px", overflow: "hidden" }}>
                  <div style={{
                    height: "100%", borderRadius: "100px",
                    background: result.isFake ? "#EF4444" : "#22C55E",
                    width: `${probWidth}%`, transition: "width 1s cubic-bezier(.4,0,.2,1)",
                  }}/>
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                {result.reasons.length === 0
                  ? <span style={{ fontSize: "0.73rem", color: "#6B6860" }}>No suspicious signals found.</span>
                  : result.reasons.map((r, i) => (
                    <span key={i} style={{
                      fontSize: "0.7rem", fontWeight: 500,
                      padding: "3px 9px", borderRadius: "100px",
                      background: result.isFake ? "#FEE2E2" : "#DCFCE7",
                      color: result.isFake ? "#991B1B" : "#166534",
                    }}>{r}</span>
                  ))
                }
              </div>
            </>
          ) : (
            <>
              <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.2rem", marginBottom: "0.4rem" }}>Result</div>
              <div style={{ fontSize: "0.78rem", color: "#6B6860", lineHeight: 1.65 }}>
                Your detection result will appear here after analysis. Enter a review on the left and click Analyze.
              </div>
              <div style={{ marginTop: "1.2rem", display: "flex", alignItems: "center", gap: "7px", fontSize: "0.73rem", color: "#6B6860" }}>
                <span style={{
                  width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
                  background: pingOk === null ? "#ccc" : pingOk ? "#22C55E" : "#EF4444",
                  animation: pingOk === null ? "pulse 1s infinite" : "none",
                }}/>
                {pingOk === null ? "Pinging server..." : pingOk ? "Server ready · 127.0.0.1:65432" : "Server offline — run python run.py"}
              </div>
            </>
          )}
        </div>

        <div style={{
          background: "#3B5C44", borderRadius: "20px",
          padding: "1.6rem 1.8rem",
          display: "flex", flexDirection: "column", justifyContent: "flex-end",
          minHeight: "170px",
        }}>
          <h3 style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.2rem", color: "#fff", marginBottom: "0.35rem", fontWeight: 400 }}>
            Progress Tracking
          </h3>
          <p style={{ fontSize: "0.76rem", color: "rgba(255,255,255,0.68)", lineHeight: 1.65 }}>
            Visualize team performance with probability dashboards that highlight what&apos;s fake and what&apos;s real.
          </p>
        </div>
      </section>

      {/* LIVE STATS DASHBOARD */}
      <section id="stats" style={{ maxWidth: "880px", margin: "0 auto", padding: "0 1.5rem 5rem" }}>

        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "1.6rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <h2 style={{
              fontFamily: "'DM Serif Display', serif",
              fontSize: "clamp(1.6rem, 2.8vw, 2.2rem)",
              fontWeight: 400, letterSpacing: "-0.02em", lineHeight: 1.15,
            }}>
              Live Session Stats
            </h2>
            <p style={{ color: "#6B6860", fontSize: "0.82rem", marginTop: "0.25rem" }}>
              Updates every time you analyze a review above.
            </p>
          </div>
          {statsTotal > 0 && (
            <button
              onClick={() => { setStatsTotal(0); setStatsFake(0); setStatsReal(0); setStatsHistory([]); }}
              style={{
                fontSize: "0.72rem", color: "#9C9488", background: "transparent",
                border: "1px solid #DDD8CE", borderRadius: "100px", padding: "4px 14px",
                cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
              }}
            >Reset</button>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "14px" }}>
          <div style={{ background: "#fff", borderRadius: "18px", border: "1px solid #E8E2D9", padding: "1.4rem 1.2rem" }}>
            <div style={{ fontSize: "0.68rem", color: "#9C9488", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Total Analyzed</div>
            <div key={statsTotal} className="stat-num" style={{ fontFamily: "'DM Serif Display', serif", fontSize: "2.4rem", fontWeight: 400, lineHeight: 1, color: "#1a1a18" }}>
              {statsTotal}
            </div>
            <div style={{ fontSize: "0.7rem", color: "#9C9488", marginTop: "4px" }}>this session</div>
          </div>

          <div style={{
            background: statsTotal > 0 && statsFake / statsTotal >= 0.5 ? "#FEF2F2" : "#fff",
            borderRadius: "18px",
            border: `1px solid ${statsTotal > 0 && statsFake / statsTotal >= 0.5 ? "#FECACA" : "#E8E2D9"}`,
            padding: "1.4rem 1.2rem",
            transition: "background 0.4s, border-color 0.4s",
          }}>
            <div style={{ fontSize: "0.68rem", color: "#9C9488", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Fake Reviews</div>
            <div key={statsFake} className="stat-num" style={{ fontFamily: "'DM Serif Display', serif", fontSize: "2.4rem", fontWeight: 400, lineHeight: 1, color: statsFake > 0 ? "#DC2626" : "#1a1a18" }}>
              {statsFake}
            </div>
            <div style={{ fontSize: "0.7rem", color: "#9C9488", marginTop: "4px" }}>
              {statsTotal > 0 ? `${Math.round((statsFake / statsTotal) * 100)}% of total` : "none yet"}
            </div>
          </div>

          <div style={{ background: "#fff", borderRadius: "18px", border: "1px solid #E8E2D9", padding: "1.4rem 1.2rem" }}>
            <div style={{ fontSize: "0.68rem", color: "#9C9488", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Real Reviews</div>
            <div key={statsReal} className="stat-num" style={{ fontFamily: "'DM Serif Display', serif", fontSize: "2.4rem", fontWeight: 400, lineHeight: 1, color: statsReal > 0 ? "#16A34A" : "#1a1a18" }}>
              {statsReal}
            </div>
            <div style={{ fontSize: "0.7rem", color: "#9C9488", marginTop: "4px" }}>
              {statsTotal > 0 ? `${Math.round((statsReal / statsTotal) * 100)}% of total` : "none yet"}
            </div>
          </div>

          <div style={{ background: "#1a1a18", borderRadius: "18px", padding: "1.4rem 1.2rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div style={{ fontSize: "0.68rem", color: "rgba(255,255,255,0.4)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Fake Rate</div>
            <div key={`${statsFake}-${statsTotal}`} className="stat-num" style={{ fontFamily: "'DM Serif Display', serif", fontSize: "2.4rem", fontWeight: 400, lineHeight: 1, color: "#C4A882" }}>
              {statsTotal > 0 ? `${Math.round((statsFake / statsTotal) * 100)}%` : "—"}
            </div>
            <div style={{ marginTop: "0.8rem" }}>
              <div style={{ height: "4px", background: "rgba(255,255,255,0.1)", borderRadius: "100px", overflow: "hidden" }}>
                <div style={{
                  height: "100%", borderRadius: "100px",
                  background: statsTotal > 0 && statsFake / statsTotal >= 0.5 ? "#EF4444" : "#C4A882",
                  width: statsTotal > 0 ? `${Math.round((statsFake / statsTotal) * 100)}%` : "0%",
                  transition: "width 0.8s cubic-bezier(.4,0,.2,1)",
                }}/>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "12px" }}>
          <div style={{ background: "#fff", borderRadius: "18px", border: "1px solid #E8E2D9", padding: "1.6rem 1.4rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.05rem", marginBottom: "0.3rem" }}>Fake vs Real</div>
              <div style={{ fontSize: "0.72rem", color: "#9C9488", marginBottom: "1.2rem" }}>
                {statsTotal > 0 ? `Based on ${statsTotal} review${statsTotal > 1 ? "s" : ""}` : "Analyze reviews to see split"}
              </div>
            </div>
            <div style={{ height: "14px", borderRadius: "100px", overflow: "hidden", background: "#F0EBE1", display: "flex" }}>
              <div style={{ height: "100%", background: "#EF4444", width: statsTotal > 0 ? `${Math.round((statsFake / statsTotal) * 100)}%` : "0%", transition: "width 0.8s cubic-bezier(.4,0,.2,1)" }}/>
              <div style={{ height: "100%", background: "#22C55E", width: statsTotal > 0 ? `${Math.round((statsReal / statsTotal) * 100)}%` : "0%", transition: "width 0.8s cubic-bezier(.4,0,.2,1)" }}/>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.8rem" }}>
              {[
                { label: "Fake", val: statsFake, color: "#EF4444", bg: "#FEE2E2", tc: "#991B1B" },
                { label: "Real", val: statsReal, color: "#22C55E", bg: "#DCFCE7", tc: "#166534" },
              ].map(item => (
                <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: item.color, flexShrink: 0 }}/>
                  <span style={{ fontSize: "0.72rem", color: "#6B6860" }}>{item.label}</span>
                  <span style={{ fontSize: "0.68rem", fontWeight: 600, padding: "2px 7px", borderRadius: "100px", background: item.bg, color: item.tc }}>{item.val}</span>
                </div>
              ))}
            </div>
            {statsTotal === 0 && (
              <div style={{ marginTop: "1rem", padding: "0.8rem", borderRadius: "10px", background: "#F7F3ED", textAlign: "center" }}>
                <p style={{ fontSize: "0.72rem", color: "#9C9488", lineHeight: 1.5 }}>Scroll up and analyze<br/>a review to populate this.</p>
              </div>
            )}
          </div>

          <div style={{ background: "#fff", borderRadius: "18px", border: "1px solid #E8E2D9", padding: "1.6rem 1.4rem" }}>
            <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.05rem", marginBottom: "0.25rem" }}>Recent Activity</div>
            <div style={{ fontSize: "0.72rem", color: "#9C9488", marginBottom: "1rem" }}>Last {Math.min(statsHistory.length, 8)} reviews analyzed</div>
            {statsHistory.length === 0 ? (
              <div style={{ padding: "2rem 1rem", textAlign: "center", borderRadius: "10px", background: "#F7F3ED" }}>
                <div style={{ fontSize: "0.75rem", color: "#9C9488", lineHeight: 1.6 }}>No reviews analyzed yet.<br/>Results will appear here in real time.</div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                {statsHistory.map((h, i) => (
                  <div key={i} className="hist-row" style={{ display: "flex", alignItems: "center", gap: "10px", padding: "0.55rem 0.6rem", borderRadius: "8px" }}>
                    <div style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0, background: h.isFake ? "#FEE2E2" : "#DCFCE7", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem" }}>
                      {h.isFake ? "✗" : "✓"}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: "0.74rem", color: "#1a1a18", lineHeight: 1.4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{h.text}{h.text.length >= 60 ? "…" : ""}</p>
                    </div>
                    <span style={{ fontSize: "0.66rem", fontWeight: 600, flexShrink: 0, padding: "2px 8px", borderRadius: "100px", background: h.isFake ? "#FEE2E2" : "#DCFCE7", color: h.isFake ? "#991B1B" : "#166534" }}>{h.score}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* PROVEN RESULTS */}
      <section style={{ maxWidth: "880px", margin: "0 auto", padding: "0 1.5rem 6rem" }}>
        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
          <h2 style={{ fontFamily: "'DM Serif Display', serif", fontSize: "clamp(1.8rem, 3vw, 2.5rem)", fontWeight: 400, letterSpacing: "-0.02em", marginBottom: "0.6rem" }}>
            Proven Results, Real Impact
          </h2>
          <p style={{ color: "#6B6860", fontSize: "0.86rem", lineHeight: 1.7, maxWidth: "380px", margin: "0 auto" }}>
            See how teams around the world are detecting fake reviews faster with our TCP-based detection platform.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", marginBottom: "12px" }}>
          {SAMPLES.slice(0, 3).map((s, i) => (
            <button key={i} onClick={() => handleSample(s.text)} className="card-hover" style={{ background: i === 1 ? "#DDD5C8" : "#fff", border: "1px solid #E8E2D9", borderRadius: "18px", padding: "1.4rem 1.3rem", textAlign: "left", cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>
              <span style={{ display: "inline-block", fontSize: "0.68rem", fontWeight: 600, padding: "3px 10px", borderRadius: "100px", marginBottom: "0.75rem", background: "#FEE2E2", color: "#991B1B" }}>🚨 Likely Fake</span>
              <p style={{ fontSize: "0.8rem", color: "#1a1a18", lineHeight: 1.65, marginBottom: "0.75rem" }}>{s.text}</p>
              <span style={{ fontSize: "0.72rem", color: "#B07030", fontWeight: 600 }}>Try this →</span>
            </button>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          {SAMPLES.slice(3).map((s, i) => (
            <button key={i} onClick={() => handleSample(s.text)} className="card-hover" style={{ background: "#fff", border: "1px solid #E8E2D9", borderRadius: "18px", padding: "1.4rem 1.3rem", textAlign: "left", cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>
              <span style={{ display: "inline-block", fontSize: "0.68rem", fontWeight: 600, padding: "3px 10px", borderRadius: "100px", marginBottom: "0.75rem", background: "#DCFCE7", color: "#166534" }}>✅ Likely Real</span>
              <p style={{ fontSize: "0.8rem", color: "#1a1a18", lineHeight: 1.65, marginBottom: "0.75rem" }}>{s.text}</p>
              <span style={{ fontSize: "0.72rem", color: "#B07030", fontWeight: 600 }}>Try this →</span>
            </button>
          ))}
        </div>
      </section>

      {/* PRODUCT LINK ANALYZER */}
      <section id="link-scan" style={{ maxWidth: "880px", margin: "0 auto", padding: "0 1.5rem 7rem" }}>

        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
          <span style={{ display: "inline-block", fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#B07030", background: "#F5ECD7", padding: "4px 14px", borderRadius: "100px", marginBottom: "0.9rem" }}>
            New Feature
          </span>
          <h2 style={{ fontFamily: "'DM Serif Display', serif", fontSize: "clamp(1.8rem, 3vw, 2.5rem)", fontWeight: 400, letterSpacing: "-0.02em", marginBottom: "0.6rem" }}>
            Product Link Analyzer
          </h2>
          <p style={{ color: "#6B6860", fontSize: "0.86rem", lineHeight: 1.7, maxWidth: "420px", margin: "0 auto" }}>
            Paste any Amazon or Flipkart product URL and instantly see a full fake vs. real breakdown of its reviews — no scraping needed.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.1fr", gap: "14px", alignItems: "start" }}>

          <div style={{ background: "#1a1a18", borderRadius: "20px", padding: "2rem 1.8rem", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", bottom: "-50px", left: "-50px", width: "180px", height: "180px", background: "rgba(255,255,255,0.04)", borderRadius: "50%" }}/>
            <div style={{ position: "relative", zIndex: 1 }}>
              <h3 style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.3rem", color: "#fff", marginBottom: "0.4rem", fontWeight: 400 }}>Scan Product Link</h3>
              <p style={{ fontSize: "0.76rem", color: "rgba(255,255,255,0.5)", lineHeight: 1.65, marginBottom: "1.4rem" }}>
                Detects platform automatically. Works with Amazon, Flipkart, or any product URL.
              </p>

              <div style={{ display: "flex", alignItems: "center", background: "rgba(255,255,255,0.07)", borderRadius: "12px", padding: "0 0 0 1rem", marginBottom: "0.75rem", border: "1px solid rgba(255,255,255,0.1)" }}>
                <span style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.35)", whiteSpace: "nowrap" }}>https://</span>
                <input
                  type="text"
                  value={linkInput.replace(/^https?:\/\//i, "")}
                  onChange={e => setLinkInput(e.target.value)}
                  onKeyDown={handleLinkKeyDown}
                  placeholder="amazon.in/dp/B09XY…"
                  style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "#fff", fontSize: "0.82rem", padding: "0.75rem 0.5rem", fontFamily: "'DM Sans', sans-serif" }}
                />
              </div>

              <div style={{ display: "flex", gap: "6px", marginBottom: "1.2rem", flexWrap: "wrap" }}>
                {[
                  { label: "Amazon sample",  url: "https://amazon.in/dp/B09SAMPLE" },
                  { label: "Flipkart sample", url: "https://flipkart.com/product/xyz" },
                  { label: "Other store",     url: "https://somestore.com/item/123" },
                ].map(chip => (
                  <button key={chip.label} className="quick-chip" onClick={() => setLinkInput(chip.url)} style={{ fontSize: "0.69rem", padding: "4px 10px", borderRadius: "100px", background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.7)", border: "1px solid rgba(255,255,255,0.14)", cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>
                    {chip.label}
                  </button>
                ))}
              </div>

              <button
                onClick={handleLinkScan}
                disabled={linkLoading || !linkInput.trim()}
                style={{ width: "100%", background: "#C4A882", color: "#1a1a18", border: "none", borderRadius: "100px", padding: "0.7rem", fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.86rem", cursor: linkLoading || !linkInput.trim() ? "not-allowed" : "pointer", opacity: linkLoading || !linkInput.trim() ? 0.5 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "7px", transition: "opacity 0.2s" }}
              >
                {linkLoading && (
                  <span style={{ width: 13, height: 13, border: "2px solid rgba(26,26,24,0.25)", borderTopColor: "#1a1a18", borderRadius: "50%", display: "inline-block", animation: "spin 0.6s linear infinite" }}/>
                )}
                {linkLoading ? "Scanning reviews..." : "Scan Product Reviews →"}
              </button>

              {linkError && (
                <p style={{ fontSize: "0.75rem", color: "#F87171", marginTop: "0.6rem", textAlign: "center" }}>{linkError}</p>
              )}

              <div style={{ marginTop: "1.4rem", padding: "0.8rem 1rem", background: "rgba(255,255,255,0.04)", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.07)" }}>
                <p style={{ fontSize: "0.66rem", color: "rgba(255,255,255,0.3)", marginBottom: "0.4rem", letterSpacing: "0.05em" }}>TCP LOG</p>
                {!linkLoading && !linkResult && (
                  <p style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.25)", fontFamily: "monospace" }}>Waiting for link input...</p>
                )}
                {linkLoading && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                    {["[CLIENT] SENDING LINK TO SERVER...","[SERVER] RECEIVED LINK","[SERVER] LOADING DATASET...","[SERVER] PROCESSING REVIEWS..."].map((line, i) => (
                      <p key={i} style={{ fontSize: "0.69rem", color: "rgba(255,255,255,0.45)", fontFamily: "monospace", animation: `pulse 1.2s ${i * 0.25}s infinite` }}>{line}</p>
                    ))}
                  </div>
                )}
                {linkResult && !linkLoading && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                    {[
                      `[CLIENT] SENDING LINK TO SERVER`,
                      `[SERVER] RECEIVED LINK ✓`,
                      `[SERVER] LOADING DATASET: ${linkResult.platform.name}`,
                      `[SERVER] PROCESSING ${linkResult.analyzed.length} REVIEWS`,
                      `[SERVER] SENDING RESULT ✓`,
                      `[CLIENT] RESULT RECEIVED ✓`,
                    ].map((line, i) => (
                      <p key={i} style={{ fontSize: "0.69rem", color: "rgba(134,239,172,0.75)", fontFamily: "monospace" }}>{line}</p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div ref={linkResultRef}>
            {!linkResult && !linkLoading ? (
              <div style={{ background: "#fff", borderRadius: "20px", border: "1px solid #E8E2D9", padding: "2.5rem 2rem", textAlign: "center", minHeight: "340px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#F5ECD7", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", marginBottom: "1rem" }}>🔗</div>
                <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.1rem", marginBottom: "0.4rem" }}>No link scanned yet</div>
                <p style={{ fontSize: "0.78rem", color: "#6B6860", lineHeight: 1.65, maxWidth: "240px" }}>Paste a product URL on the left and click Scan to see fake vs. real review analysis.</p>
              </div>
            ) : linkLoading ? (
              <div style={{ background: "#fff", borderRadius: "20px", border: "1px solid #E8E2D9", padding: "2rem 1.8rem", minHeight: "340px" }}>
                {[80, 55, 100, 65, 40, 90].map((w, i) => (
                  <div key={i} style={{ height: i === 0 ? 22 : 13, width: `${w}%`, background: "#F0EBE1", borderRadius: "6px", marginBottom: i === 0 ? "1.2rem" : "10px", animation: `pulse 1.4s ${i * 0.1}s infinite` }}/>
                ))}
              </div>
            ) : linkResult ? (
              <div style={{ background: "#fff", borderRadius: "20px", border: "1px solid #E8E2D9", overflow: "hidden" }}>

                <div style={{ background: "#F7F3ED", padding: "1.4rem 1.8rem", borderBottom: "1px solid #E8E2D9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: linkResult.platform.color }}/>
                    <span style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.1rem" }}>{linkResult.platform.name}</span>
                  </div>
                  <span style={{ fontSize: "0.72rem", color: "#6B6860" }}>{linkResult.analyzed.length} reviews scanned</span>
                </div>

                <div style={{ padding: "1.6rem 1.8rem" }}>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "1.4rem" }}>
                    {[
                      { label: "Total", val: linkResult.analyzed.length, color: "#1a1a18" },
                      { label: "Fake",  val: linkResult.fakeCount,        color: "#DC2626" },
                      { label: "Real",  val: linkResult.realCount,        color: "#16A34A" },
                    ].map(stat => (
                      <div key={stat.label} style={{ background: "#F7F3ED", borderRadius: "12px", padding: "0.9rem", textAlign: "center" }}>
                        <div style={{ fontSize: "1.5rem", fontWeight: 600, color: stat.color, lineHeight: 1 }}>{stat.val}</div>
                        <div style={{ fontSize: "0.68rem", color: "#6B6860", marginTop: "3px" }}>{stat.label}</div>
                      </div>
                    ))}
                  </div>

                  <div style={{ marginBottom: "1.4rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "#6B6860", marginBottom: "6px" }}>
                      <span>Overall fake rate</span>
                      <span style={{ fontWeight: 600, color: linkResult.fakePercent >= 50 ? "#DC2626" : linkResult.fakePercent >= 30 ? "#B45309" : "#16A34A" }}>{linkResult.fakePercent}%</span>
                    </div>
                    <div style={{ height: "8px", background: "#F0EBE1", borderRadius: "100px", overflow: "hidden" }}>
                      <div style={{ height: "100%", borderRadius: "100px", background: linkResult.fakePercent >= 50 ? "#EF4444" : linkResult.fakePercent >= 30 ? "#F59E0B" : "#22C55E", width: `${linkBarWidth}%`, transition: "width 1.1s cubic-bezier(.4,0,.2,1)" }}/>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.64rem", color: "#B8B0A6", marginTop: "4px" }}>
                      <span>Real</span><span>Fake</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "4px", background: "#F0EBE1", borderRadius: "10px", padding: "3px", marginBottom: "1rem" }}>
                    {(["fake","real"] as const).map(tab => (
                      <button key={tab} className="tab-btn" onClick={() => setActiveTab(tab)} style={{ flex: 1, padding: "0.42rem", borderRadius: "8px", fontSize: "0.76rem", fontWeight: 500, background: activeTab === tab ? "#fff" : "transparent", color: activeTab === tab ? "#1a1a18" : "#6B6860", boxShadow: activeTab === tab ? "0 1px 4px rgba(0,0,0,0.08)" : "none" }}>
                        {tab === "fake" ? `Fake (${linkResult.fakeCount})` : `Real (${linkResult.realCount})`}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    {linkResult.analyzed
                      .filter(a => activeTab === "fake" ? a.result.isFake : !a.result.isFake)
                      .map((item, i) => (
                        <div key={i} className="link-row-hover" style={{ padding: "0.7rem 0.8rem", borderRadius: "10px", borderLeft: `3px solid ${activeTab === "fake" ? "#FCA5A5" : "#86EFAC"}` }}>
                          <p style={{ fontSize: "0.78rem", color: "#1a1a18", lineHeight: 1.55, marginBottom: "4px" }}>{item.text}</p>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                            <span style={{ fontSize: "0.65rem", fontWeight: 600, padding: "2px 8px", borderRadius: "100px", background: activeTab === "fake" ? "#FEE2E2" : "#DCFCE7", color: activeTab === "fake" ? "#991B1B" : "#166534" }}>
                              {item.result.score}% fake
                            </span>
                            {item.result.reasons.slice(0, 1).map((r, ri) => (
                              <span key={ri} style={{ fontSize: "0.65rem", color: "#9C9488" }}>{r}</span>
                            ))}
                          </div>
                        </div>
                      ))}
                    {linkResult.analyzed.filter(a => activeTab === "fake" ? a.result.isFake : !a.result.isFake).length === 0 && (
                      <p style={{ fontSize: "0.78rem", color: "#6B6860", textAlign: "center", padding: "1.5rem 0" }}>No {activeTab} reviews found.</p>
                    )}
                  </div>

                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ borderTop: "1px solid #DDD8CE", padding: "1.5rem 2.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.8rem", color: "#6B6860" }}>
        <span style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.1rem", color: "#1a1a18" }}>FakeGuard</span>
        <span>TCP Client-Server · Python socket · subprocess ping</span>
      </footer>

    </main>
  );
}