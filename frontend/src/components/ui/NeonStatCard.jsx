import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { TrendingUp } from "lucide-react";

const LIGHT_PALETTES = [
  {
    card: "bg-gradient-to-br from-[#E3E9FF] to-[#D5DFFE] border-2 border-[#818CF8] border-b-[4px] border-b-[#4338CA] hover:border-[#6366F1]",
    iconBox: "bg-[#312E81] text-white border-[#4338CA] shadow-xs",
    title: "text-[#334155]",
    value: "text-[#1E1B4B]",
    stroke: "#4338CA",
    delta: "text-[#065F46] bg-[#D1FAE5] border-[#34D399]",
  },
  {
    card: "bg-gradient-to-br from-[#DCF7EB] to-[#C8F0DD] border-2 border-[#34D399] border-b-[4px] border-b-[#047857] hover:border-[#10B981]",
    iconBox: "bg-[#065F46] text-white border-[#047857] shadow-xs",
    title: "text-[#1E293B]",
    value: "text-[#064E3B]",
    stroke: "#047857",
    delta: "text-[#065F46] bg-white/90 border-[#34D399]",
  },
  {
    card: "bg-gradient-to-br from-[#DCF0FF] to-[#C6E6FE] border-2 border-[#38BDF8] border-b-[4px] border-b-[#0369A1] hover:border-[#0EA5E9]",
    iconBox: "bg-[#0C4A6E] text-white border-[#0369A1] shadow-xs",
    title: "text-[#1E293B]",
    value: "text-[#0C4A6E]",
    stroke: "#0369A1",
    delta: "text-[#0369A1] bg-white/90 border-[#7DD3FC]",
  },
  {
    card: "bg-gradient-to-br from-[#FBE0EC] to-[#F5C6DB] border-2 border-[#F43F5E] border-b-[4px] border-b-[#BE123C] hover:border-[#E11D48]",
    iconBox: "bg-[#9F1239] text-white border-[#BE123C] shadow-xs",
    title: "text-[#4C0519]",
    value: "text-[#881337]",
    stroke: "#BE123C",
    delta: "text-[#9F1239] bg-white/95 border-[#FB7185]",
  },
];

const NeonStatCard = ({
  title,
  value,
  delta,
  spark = [],
  color = "#a78bfa",
  icon: Icon,
  index = 0,
  isLight = false,
  onClick,
  hint,
}) => {
  const gid = `ng${title.replace(/\W/g, "")}${isLight ? "L" : "D"}`;
  const data = spark.map((v, i) => ({ i, v }));
  const isInteractive = typeof onClick === "function";
  const interactiveProps = isInteractive
    ? {
        onClick,
        role: "button",
        tabIndex: 0,
        onKeyDown: (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick();
          }
        },
      }
    : {};

  if (isLight) {
    const pal = LIGHT_PALETTES[index % LIGHT_PALETTES.length];
    return (
      <div
        {...interactiveProps}
        className={`rounded-2xl p-4 flex items-center gap-3.5 shadow-[0_8px_22px_-10px_rgba(15,23,42,0.16)] transition-all hover:-translate-y-0.5 ${
          isInteractive ? "cursor-pointer hover:shadow-lg" : ""
        } ${pal.card}`}
      >
        <div
          className={`w-12 h-12 shrink-0 rounded-xl border flex items-center justify-center ${pal.iconBox}`}
        >
          <Icon size={22} />
        </div>

        <div className="flex-1 min-w-0">
          <p className={`text-[11px] font-bold uppercase tracking-wider truncate ${pal.title}`}>
            {title}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <h2 className={`text-2xl sm:text-3xl font-black tabular-nums leading-none ${pal.value}`}>
              {value}
            </h2>
            {delta != null && (
              <span
                className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded-full border inline-flex items-center gap-0.5 ${pal.delta}`}
              >
                <TrendingUp size={11} />
                {delta}
              </span>
            )}
          </div>
          {hint && (
            <p className="text-[10px] font-semibold text-[#475569] mt-1 truncate">
              {hint}
            </p>
          )}
        </div>

        <div className="w-20 h-10 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={pal.stroke} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={pal.stroke} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={pal.stroke}
                strokeWidth={2}
                fill={`url(#${gid})`}
                dot={{ r: 2, fill: pal.stroke, strokeWidth: 0 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  return (
    <div
      {...interactiveProps}
      className={`admin-kpi-glow p-4 flex items-center gap-4 ${
        isInteractive ? "cursor-pointer transition-transform hover:-translate-y-0.5" : ""
      }`}
      style={{
        animationDelay: `${index * 0.9}s`,
        "--kpi-glow": color,
        "--kpi-border-dim": `${color}dd`,
        "--kpi-shadow": `${color}aa`,
        "--kpi-inset": `${color}44`,
      }}
    >
      {/* Metallic Icon Container with Specular Highlight Overlay */}
      <div
        className="neon-icon relative overflow-hidden w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center text-white"
        style={{
          background: `linear-gradient(140deg, ${color}, ${color}55)`,
          "--glow": `${color}88`,
          boxShadow: `0 0 22px ${color}88, 0 0 0 1px rgba(255, 255, 255, 0.18) inset, 0 -3px 8px rgba(0, 0, 0, 0.5) inset, 0 8px 16px rgba(0, 0, 0, 0.45)`,
        }}
      >
        {/* Diagonal specular highlight overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "linear-gradient(135deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.10) 25%, transparent 45%)",
          }}
        />
        <Icon size={24} className="relative z-10" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-[11px] text-purple-200/70 truncate">{title}</p>
        <div className="flex items-end gap-2 mt-0.5">
          <h2
            className="text-3xl font-black text-white tabular-nums leading-none"
            style={{ textShadow: "0 0 20px rgba(255,255,255,0.15)" }}
          >
            {value}
          </h2>
          {delta != null && (
            <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-0.5 mb-1">
              <TrendingUp size={12} />
              {delta}
            </span>
          )}
        </div>
        {hint && (
          <p className="text-[10px] text-purple-200/65 mt-0.5 truncate">
            {hint}
          </p>
        )}
      </div>

      <div className="w-24 h-10 shrink-0 opacity-95">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.7} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="v"
              stroke={color}
              strokeWidth={2.5}
              fill={`url(#${gid})`}
              dot={{ r: 2.5, fill: color, strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default NeonStatCard;
