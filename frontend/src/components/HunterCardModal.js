import React, { useRef, useState, useEffect } from 'react';

const RANK_BADGE_COLORS = {
  E: { bg: 'bg-neutral-100', border: 'border-neutral-300', text: 'text-neutral-600' },
  D: { bg: 'bg-stone-100', border: 'border-stone-300', text: 'text-stone-700' },
  C: { bg: 'bg-emerald-50', border: 'border-emerald-300', text: 'text-emerald-700' },
  B: { bg: 'bg-blue-50', border: 'border-blue-300', text: 'text-blue-700' },
  A: { bg: 'bg-purple-50', border: 'border-purple-300', text: 'text-purple-700' },
  S: { bg: 'bg-amber-50', border: 'border-amber-400', text: 'text-amber-800' },
};

export default function HunterCardModal({ hunter, onClose }) {
  const cardRef = useRef(null);
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = origOverflow;
    };
  }, [onClose]);

  if (!hunter) return null;

  const rank = hunter.rank || 'E';
  const rankStyle = RANK_BADGE_COLORS[rank] || RANK_BADGE_COLORS['E'];

  // Draw card onto HTML5 canvas for clean export
  const renderCardToCanvas = () => {
    const canvas = document.createElement('canvas');
    const width = 640;
    const height = 860;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // 1. Background gradient (deep premium sports slate)
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#0F172A');
    bgGrad.addColorStop(0.5, '#1E293B');
    bgGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Forest green border
    ctx.strokeStyle = '#1B4D3E';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 16, width - 32, height - 32);

    ctx.strokeStyle = 'rgba(27, 77, 62, 0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(24, 24, width - 48, height - 48);

    // 3. Header
    ctx.font = 'bold 15px monospace';
    ctx.fillStyle = '#34D399';
    ctx.fillText('ASCEND ATHLETICS // OFFICIAL ATHLETE PROFILE', 40, 65);

    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(`SYS-ID: #ASC-${String(hunter.id || 999).padStart(6, '0')}`, width - 220, 65);

    // Divider
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.moveTo(40, 80);
    ctx.lineTo(width - 40, 80);
    ctx.stroke();

    // 4. Hunter Name & Rank Badge
    ctx.font = 'bold 36px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText((hunter.username || 'ATHLETE').toUpperCase(), 40, 140);

    ctx.font = '16px monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(`TIER ${rank} ATHLETE  •  LEVEL ${hunter.level || 1}`, 40, 175);

    // Rank Badge Box
    ctx.fillStyle = 'rgba(27, 77, 62, 0.25)';
    ctx.strokeStyle = rank === 'S' ? '#F59E0B' : '#34D399';
    ctx.lineWidth = 2;
    ctx.strokeRect(width - 150, 105, 100, 75);
    ctx.fillRect(width - 150, 105, 100, 75);

    ctx.font = 'bold 38px sans-serif';
    ctx.fillStyle = rank === 'S' ? '#F59E0B' : '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText(`${rank}`, width - 100, 155);
    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('RANK', width - 100, 172);
    ctx.textAlign = 'left';

    // 5. Stats Section Header
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#34D399';
    ctx.fillText('CORE FITNESS ATTRIBUTES', 40, 240);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.moveTo(40, 255);
    ctx.lineTo(width - 40, 255);
    ctx.stroke();

    // Stats Grid
    const stats = [
      { name: 'STR (Strength)', val: hunter.stat_str || 0 },
      { name: 'VIT (Vitality)', val: hunter.stat_vit || 0 },
      { name: 'AGI (Agility)', val: hunter.stat_agi || 0 },
      { name: 'END (Endurance)', val: hunter.stat_end || 0 },
      { name: 'FLX (Flexibility)', val: hunter.stat_flx || 0 },
      { name: 'PER (Perception)', val: hunter.stat_per || 0 },
    ];

    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 40 + col * 280;
      const y = 290 + row * 90;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.fillRect(x, y, 260, 70);
      ctx.strokeRect(x, y, 260, 70);

      ctx.font = 'bold 13px monospace';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(st.name, x + 15, y + 28);

      ctx.font = 'bold 26px monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(String(st.val), x + 15, y + 58);
    });

    // 6. Summary metrics (Streak & XP)
    const metricsY = 600;
    ctx.fillStyle = 'rgba(27, 77, 62, 0.2)';
    ctx.fillRect(40, metricsY, width - 80, 110);
    ctx.strokeStyle = '#1B4D3E';
    ctx.strokeRect(40, metricsY, width - 80, 110);

    ctx.font = '12px monospace';
    ctx.fillStyle = '#34D399';
    ctx.fillText('CURRENT STREAK', 60, metricsY + 35);
    ctx.font = 'bold 34px monospace';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${hunter.current_streak || 0} DAYS`, 60, metricsY + 80);

    ctx.font = '12px monospace';
    ctx.fillStyle = '#34D399';
    ctx.fillText('TOTAL EXPERIENCE', 340, metricsY + 35);
    ctx.font = 'bold 34px monospace';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${(hunter.xp || 0).toLocaleString()} XP`, 340, metricsY + 80);

    // 7. Footer
    ctx.font = '10px monospace';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.fillText('ASCEND ATHLETICS // VERIFIED REGISTRY', 40, height - 45);
    ctx.fillText('TRAIN SMARTER. ASCEND HIGHER.', width - 240, height - 45);

    return canvas;
  };

  const handleDownload = () => {
    setExporting(true);
    try {
      const canvas = renderCardToCanvas();
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `athlete-card-${hunter.username || 'athlete'}.png`;
      a.click();
    } catch (err) {
      console.error('Failed to export canvas:', err);
    } finally {
      setExporting(false);
    }
  };

  const handleCopyImage = async () => {
    try {
      const canvas = renderCardToCanvas();
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        if (navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          setCopied(true);
          setTimeout(() => setCopied(false), 2500);
        } else {
          handleDownload();
        }
      });
    } catch (err) {
      console.error('Failed to copy card image:', err);
      handleDownload();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md bg-white rounded-2xl border border-[#E9ECEF] p-5 shadow-2xl">
        {/* Close button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          type="button"
          aria-label="Close Athlete Card"
          className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400 hover:text-neutral-700 transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>

        {/* Card Preview */}
        <div
          ref={cardRef}
          className="p-4 rounded-xl border border-[#E9ECEF] bg-[#F8F9FA] relative overflow-hidden mt-1"
        >
          <div className="flex justify-between items-center text-[11px] font-mono font-bold text-[#1B4D3E] border-b border-[#E9ECEF] pb-2 mb-3">
            <span>ASCEND ATHLETE PROFILE</span>
            <span className="text-neutral-500 font-normal">
              #ASC-{String(hunter.id || 1).padStart(5, '0')}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-xl font-bold text-neutral-900 tracking-tight">
                {hunter.username}
              </h3>
              <p className="text-xs text-neutral-500 font-medium mt-0.5">
                Level {hunter.level || 1} • Tier {rank} Athlete
              </p>
            </div>
            <div
              className={`w-12 h-12 rounded-xl border flex flex-col items-center justify-center ${rankStyle.bg} ${rankStyle.border}`}
            >
              <span className={`text-xl font-bold ${rankStyle.text}`}>{rank}</span>
              <span className="text-[8px] font-mono text-neutral-400 font-bold">RANK</span>
            </div>
          </div>

          {/* Stats matrix */}
          <div className="grid grid-cols-3 gap-2 my-3 font-mono text-center">
            {[
              { label: 'STR', val: hunter.stat_str || 0 },
              { label: 'VIT', val: hunter.stat_vit || 0 },
              { label: 'AGI', val: hunter.stat_agi || 0 },
              { label: 'END', val: hunter.stat_end || 0 },
              { label: 'FLX', val: hunter.stat_flx || 0 },
              { label: 'PER', val: hunter.stat_per || 0 },
            ].map((st) => (
              <div key={st.label} className="bg-white p-2 rounded-lg border border-[#E9ECEF]">
                <div className="text-[10px] text-neutral-400 font-bold">{st.label}</div>
                <div className="text-sm font-bold text-neutral-900">{st.val}</div>
              </div>
            ))}
          </div>

          {/* Streak & XP footer */}
          <div className="flex justify-between items-center bg-white border border-[#E9ECEF] rounded-lg p-2.5 text-xs font-mono mt-2">
            <div className="flex items-center gap-1.5 text-orange-500 font-bold">
              <span
                className="material-symbols-outlined text-[16px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                local_fire_department
              </span>
              <span>{hunter.current_streak || 0}d Streak</span>
            </div>
            <div className="text-[#1B4D3E] font-bold">
              {(hunter.xp || 0).toLocaleString()} XP
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={handleDownload}
            disabled={exporting}
            className="flex-1 py-2.5 px-3 rounded-xl bg-[#1B4D3E] hover:bg-[#153e32] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[16px]">download</span>
            {exporting ? 'Generating...' : 'Save PNG'}
          </button>

          <button
            onClick={handleCopyImage}
            className="py-2.5 px-4 rounded-xl border border-[#CED4DA] hover:bg-neutral-50 text-neutral-700 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">
              {copied ? 'check' : 'content_copy'}
            </span>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    </div>
  );
}
