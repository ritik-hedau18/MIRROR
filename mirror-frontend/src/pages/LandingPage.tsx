import { Link } from 'react-router-dom';

export default function LandingPage() {
  const features = [
    {
      icon: '🧠',
      title: 'Evidence-Based Self-Reflection',
      description: 'Understand how digital activity impacts your internal state using standard statistical methods (Pearson Correlation).',
    },
    {
      icon: '🔒',
      title: 'Client-Side Privacy First',
      description: 'Your text exports are parsed entirely locally in your browser. Only raw metrics and encrypted journal entries reach the database.',
    },
    {
      icon: '📊',
      title: 'Passive & Active Correlates',
      description: 'Connect Spotify streaming, WhatsApp activity, Screen Time, and GitHub commits to your journaled emotional baseline.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col justify-between selection:bg-indigo-500 selection:text-white">
      {/* Background Radial Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.12),transparent_40%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(244,63,94,0.06),transparent_40%)] pointer-events-none" />

      {/* Header */}
      <header className="container mx-auto px-6 py-6 flex justify-between items-center border-b border-white/5 relative z-10">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🔮</span>
          <span className="font-display font-bold text-2xl tracking-wider text-white">MIRROR</span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            to="/login"
            className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition"
          >
            Log In
          </Link>
          <Link
            to="/register"
            className="px-5 py-2.5 text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-600/20 transition-all hover:scale-102"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-6 py-16 flex-1 flex flex-col items-center justify-center text-center relative z-10">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-2">
            ✨ Introducing MIRROR 2.0
          </div>
          <h1 className="text-4xl md:text-6xl font-display font-extrabold tracking-tight text-white leading-tight">
            Reflect Your Digital Footprint. <br />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Quantify Your Mind.
            </span>
          </h1>
          <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
            MIRROR correlates your passive digital telemetry—commits, listening habits, messaging latency—with active emotional baselines to uncover evidence-based insights.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
            <Link
              to="/register"
              className="px-8 py-4 text-base font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl shadow-xl shadow-indigo-600/25 transition-all hover:scale-102 flex items-center justify-center gap-2"
            >
              Start Your Analytics Journey <span>→</span>
            </Link>
            <Link
              to="/login"
              className="px-8 py-4 text-base font-semibold bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white rounded-2xl border border-white/10 transition-all flex items-center justify-center"
            >
              Demo Access
            </Link>
          </div>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl w-full mt-24">
          {features.map((feat, i) => (
            <div
              key={i}
              className="glass-card p-8 rounded-2xl border border-white/5 bg-[#0f172a]/40 text-left hover:border-indigo-500/30 transition-all duration-300 hover:translate-y-[-4px]"
            >
              <div className="text-3xl mb-4">{feat.icon}</div>
              <h3 className="text-lg font-bold text-slate-100 mb-2">{feat.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{feat.description}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer / Disclaimer Banner */}
      <footer className="bg-slate-950/80 backdrop-blur-md border-t border-white/5 py-8 relative z-10">
        <div className="container mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-amber-500 uppercase tracking-widest flex items-center gap-1.5 justify-center md:justify-start">
              ⚠️ Medical & Clinical Disclaimer
            </p>
            <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
              MIRROR is a behavioral self-reflection and exploratory data analysis tool, not a clinical diagnostic or medical instrument. 
              The platform identifies mathematical correlations between self-reported moods and passive activity signals for self-awareness. 
              It does not diagnose, treat, or prevent psychiatric or physical health conditions. Your data remains secure, encrypted, and is parsed locally on your device.
            </p>
          </div>
          <div className="text-xs text-slate-500 shrink-0">
            &copy; 2026 MIRROR. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
