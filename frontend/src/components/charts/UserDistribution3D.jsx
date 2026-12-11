import { useEffect, useMemo, useRef, useState } from "react";

const COLORS = [
  "#fbbf24", // warm gold
  "#a855f7", // vivid violet
  "#2dd4bf", // bright teal
  "#38bdf8", // electric sky
  "#ec4899", // luminous pink
  "#34d399", // emerald jade
  "#f43f5e", // rose coral
];

function shadeHex(hex, factor = 0.6) {
  const h = (hex || "#8b5cf6").replace("#", "");
  const r = Math.min(255, Math.max(0, Math.round(parseInt(h.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(h.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(h.slice(4, 6), 16) * factor)));
  const to2 = (n) => n.toString(16).padStart(2, "0");
  return `#${to2(r)}${to2(g)}${to2(b)}`;
}

function projectPoint(cx, cy, r, deg, tiltY) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad) * tiltY,
  };
}

/**
 * Generates an SVG ring sector (top or bottom cap of the 3D donut slice).
 */
function buildCapPath(cx, cy, outerR, innerR, startDeg, endDeg, tiltY) {
  const span = endDeg - startDeg;
  if (span <= 0.1) return "";
  // Clamp near-360deg single slice slightly so SVG elliptical arcs never collapse
  const safeEnd = span >= 359.8 ? startDeg + 359.7 : endDeg;
  const p1 = projectPoint(cx, cy, outerR, startDeg, tiltY);
  const p2 = projectPoint(cx, cy, outerR, safeEnd, tiltY);
  const p3 = projectPoint(cx, cy, innerR, safeEnd, tiltY);
  const p4 = projectPoint(cx, cy, innerR, startDeg, tiltY);
  const large = safeEnd - startDeg > 180 ? 1 : 0;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${(outerR * tiltY).toFixed(2)} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${(innerR * tiltY).toFixed(2)} 0 ${large} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

/**
 * Builds an extruded curved cylindrical wall between two angles along radius `r`.
 */
function buildArcWallPath(cx, cy, r, startDeg, endDeg, topYOffset, depth, tiltY) {
  const span = endDeg - startDeg;
  if (span <= 0.1) return "";
  const safeEnd = span >= 359.8 ? startDeg + 359.7 : endDeg;
  const t1 = projectPoint(cx, cy + topYOffset, r, startDeg, tiltY);
  const t2 = projectPoint(cx, cy + topYOffset, r, safeEnd, tiltY);
  const b2 = projectPoint(cx, cy + topYOffset + depth, r, safeEnd, tiltY);
  const b1 = projectPoint(cx, cy + topYOffset + depth, r, startDeg, tiltY);
  const large = safeEnd - startDeg > 180 ? 1 : 0;

  return [
    `M ${t1.x.toFixed(2)} ${t1.y.toFixed(2)}`,
    `A ${r} ${(r * tiltY).toFixed(2)} 0 ${large} 1 ${t2.x.toFixed(2)} ${t2.y.toFixed(2)}`,
    `L ${b2.x.toFixed(2)} ${b2.y.toFixed(2)}`,
    `A ${r} ${(r * tiltY).toFixed(2)} 0 ${large} 0 ${b1.x.toFixed(2)} ${b1.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

/**
 * Splits an angle interval [startDeg, endDeg] whenever it crosses screen-space
 * horizontal/vertical seams (0, 90, 180, 270) so outer vs inner front/back
 * cylindrical walls always sort cleanly back-to-front without z-fighting.
 */
function splitArcAtSeams(startDeg, endDeg) {
  const seams = [-360, -270, -180, -90, 0, 90, 180, 270, 360, 450, 540, 630, 720];
  const cuts = [startDeg];
  seams.forEach((s) => {
    if (s > startDeg + 0.1 && s < endDeg - 0.1) cuts.push(s);
  });
  cuts.push(endDeg);
  const parts = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    parts.push([cuts[i], cuts[i + 1]]);
  }
  return parts;
}

const LIGHT_COLORS = [
  "#4F46E5", // indigo
  "#059669", // emerald
  "#D97706", // amber
  "#0284C7", // cerulean
  "#DB2777", // rosewood
  "#7C3AED", // violet
  "#0D9488", // teal
];

export default function UserDistribution3D({ data = [], isLight = false }) {
  const palette = isLight ? LIGHT_COLORS : COLORS;
  const rows = useMemo(() => {
    const map = new Map();
    (data || []).forEach((d) => {
      const rawName =
        d.display_name ||
        d.role_name ||
        (d.role_id ? `Role ${d.role_id}` : "") ||
        "User";
      const name =
        Number(d.role_id) === 5 || String(rawName).trim().toLowerCase() === "franchise employee"
          ? "Learner"
          : rawName;
      const val = Number(d.count ?? d.value ?? 0);
      if (val > 0) {
        if (map.has(name)) {
          map.get(name).value += val;
        } else {
          map.set(name, { name, value: val });
        }
      }
    });
    return Array.from(map.values()).map((r, i) => ({
      ...r,
      color: palette[i % palette.length],
    }));
  }, [data, palette]);

  const total = useMemo(() => rows.reduce((s, r) => s + r.value, 0), [rows]);
  const learnerCount = useMemo(
    () =>
      rows
        .filter((r) => {
          const n = String(r.name || "").trim().toLowerCase();
          return n !== "master admin" && n !== "master admins" && n !== "admin" && n !== "admins";
        })
        .reduce((s, r) => s + r.value, 0),
    [rows]
  );

  // Continuous silky orbital rotation in both dark & light themes (pauses on hover)
  const [spinDeg, setSpinDeg] = useState(18);
  const [hoveredName, setHoveredName] = useState(null);
  const isPausedRef = useRef(false);

  useEffect(() => {
    isPausedRef.current = hoveredName !== null;
  }, [hoveredName]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (prefersReduced) return undefined;

    let rafId;
    let lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!isPausedRef.current) {
        setSpinDeg((prev) => (prev + dt * 20) % 360);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Subtle 3D breathing tilt angle coupled to orbital rotation
  const tiltY = 0.56 + Math.sin((spinDeg * Math.PI) / 180) * 0.03;
  const cx = 130;
  const cy = 84;
  const outerR = 96;
  const innerR = 54;
  const baseDepth = 20;

  const baseSlices = useMemo(() => {
    let acc = 0;
    return rows.map((r) => {
      const angle = total > 0 ? (r.value / total) * 360 : 0;
      const start = acc;
      acc += angle;
      return { ...r, start, end: acc };
    });
  }, [rows, total]);

  // Painter-sorted 3D geometry primitives
  const { walls, topCaps } = useMemo(() => {
    const wallList = [];
    const capList = [];

    baseSlices.forEach((s) => {
      const startDeg = s.start + spinDeg;
      const endDeg = s.end + spinDeg;
      const midDeg = (startDeg + endDeg) / 2;
      const isHovered = hoveredName === s.name;
      const liftY = isHovered ? -8 : 0;
      const depth = isHovered ? baseDepth + 4 : baseDepth;
      const popOffset = isHovered ? 4 : 0;
      const midRad = ((midDeg - 90) * Math.PI) / 180;
      const ox = cx + Math.cos(midRad) * popOffset;
      const oy = cy + Math.sin(midRad) * popOffset * tiltY;

      splitArcAtSeams(startDeg, endDeg).forEach(([a0, a1]) => {
        const m = (a0 + a1) / 2;
        const mRad = ((m - 90) * Math.PI) / 180;
        const sinVal = Math.sin(mRad); // > 0 means lower (front) half of screen

        // Front half sees outer curved wall; back half sees inner hole wall
        if (sinVal >= -0.02) {
          wallList.push({
            key: `out-${s.name}-${a0.toFixed(1)}`,
            zOrder: sinVal,
            d: buildArcWallPath(ox, oy, outerR, a0, a1, liftY, depth, tiltY),
            fill: shadeHex(s.color, isHovered ? 0.72 : 0.56),
            stroke: shadeHex(s.color, 0.35),
            name: s.name,
          });
        } else {
          wallList.push({
            key: `in-${s.name}-${a0.toFixed(1)}`,
            zOrder: sinVal - 1.5, // inner back wall stays behind top foreground caps
            d: buildArcWallPath(ox, oy, innerR, a0, a1, liftY, depth, tiltY),
            fill: shadeHex(s.color, 0.42),
            stroke: shadeHex(s.color, 0.28),
            name: s.name,
          });
        }
      });

      capList.push({
        key: `cap-${s.name}`,
        zOrder: Math.sin(((midDeg - 90) * Math.PI) / 180) + (isHovered ? 2 : 0),
        d: buildCapPath(ox, oy + liftY, outerR, innerR, startDeg, endDeg, tiltY),
        fill: isHovered ? shadeHex(s.color, 1.12) : s.color,
        stroke: "rgba(15, 23, 42, 0.75)",
        color: s.color,
        isHovered,
        name: s.name,
      });
    });

    wallList.sort((a, b) => a.zOrder - b.zOrder);
    capList.sort((a, b) => a.zOrder - b.zOrder);
    return { walls: wallList, topCaps: capList };
  }, [baseSlices, spinDeg, hoveredName, tiltY]);

  const activeSlice = useMemo(
    () => rows.find((r) => r.name === hoveredName) || null,
    [rows, hoveredName]
  );

  return (
    <div
      className={
        isLight
          ? "rounded-[22px] p-5 bg-gradient-to-br from-[#DEE7FF] via-[#E8EEFF] to-[#CCD9FD] border-2 border-[#6366F1] border-l-[5px] border-l-[#3730A3] shadow-[0_12px_28px_-10px_rgba(55,48,163,0.28)] h-full flex flex-col justify-between"
          : "rounded-[22px] p-5 admin-panel-border h-full flex flex-col justify-between"
      }
      style={
        isLight
          ? { minHeight: 330 }
          : {
              background: "linear-gradient(155deg, rgba(19, 21, 38, 0.92) 0%, rgba(12, 13, 24, 0.94) 100%)",
              minHeight: 330,
            }
      }
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div>
          <h3 className={`text-sm font-bold flex items-center gap-2 ${isLight ? "text-[#0F172A]" : "text-white"}`}>
            <span
              className={`inline-block w-2 h-2 rounded-full ${isLight ? "bg-indigo-600" : "bg-violet-400 animate-pulse"}`}
              style={isLight ? undefined : { boxShadow: "0 0 10px #a78bfa" }}
            />
            <span>User Distribution</span>
          </h3>
          <p className={`text-[11px] mt-0.5 ${isLight ? "text-[#475569]" : "text-purple-200/70"}`}>
            {isLight ? "Live 3D breakdown across all roles" : "Live dynamic 3D breakdown across all roles"}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`text-[10.5px] font-bold rounded-full px-2.5 py-0.5 ${
              isLight
                ? "bg-[#065F46] text-white border border-[#047857] shadow-2xs"
                : "text-emerald-200 bg-emerald-500/20 border border-emerald-400/45"
            }`}
          >
            {learnerCount} Learners
          </span>
          <span
            className={`text-[10.5px] font-bold rounded-full px-2.5 py-0.5 shrink-0 ${
              isLight
                ? "bg-[#312E81] text-white border border-[#4338CA] shadow-2xs"
                : "text-purple-100"
            }`}
            style={
              isLight
                ? undefined
                : {
                    background: "rgba(139, 92, 246, 0.18)",
                    border: "1px solid rgba(167, 139, 250, 0.45)",
                  }
            }
          >
            {total} Users
          </span>
        </div>
      </div>

      {/* Dynamic 3D Circular Donut + Responsive Legend */}
      <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4 flex-1">
        {/* True Projected 3D Spinning Donut Viewport */}
        <div className="relative w-full max-w-[250px] flex flex-col items-center justify-center shrink-0">
          {/* Ambient neon floor glow under the 3D cylinder (dark mode only) */}
          {!isLight && (
            <div
              style={{
                position: "absolute",
                left: "50%",
                bottom: 10,
                transform: "translateX(-50%)",
                width: 175,
                height: 30,
                background:
                  "radial-gradient(ellipse at center, rgba(168,85,247,0.58) 0%, rgba(56,189,248,0.24) 48%, transparent 76%)",
                filter: "blur(12px)",
                pointerEvents: "none",
              }}
            />
          )}

          <svg
            viewBox="0 0 260 190"
            className="w-full h-auto max-h-[185px] overflow-visible select-none"
            style={{
              filter: isLight
                ? "drop-shadow(0 8px 14px rgba(15, 23, 42, 0.12))"
                : "drop-shadow(0 12px 24px rgba(10, 6, 28, 0.85))",
            }}
          >
            <defs>
              <radialGradient id="donutCoreGlow" cx="50%" cy="45%" r="55%">
                <stop offset="0%" stopColor={isLight ? "#EEF2FF" : "rgba(167,139,250,0.34)"} />
                <stop offset="65%" stopColor={isLight ? "#F8FAFC" : "rgba(15,18,36,0.92)"} />
                <stop offset="100%" stopColor={isLight ? "#FFFFFF" : "rgba(9,11,22,0.98)"} />
              </radialGradient>
              <linearGradient id="rimHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
                <stop offset="50%" stopColor="rgba(167,139,250,0.16)" />
                <stop offset="100%" stopColor="rgba(56,189,248,0.35)" />
              </linearGradient>
            </defs>

            {/* Grounded shadow ellipse */}
            <ellipse
              cx={cx}
              cy={cy + baseDepth + 6}
              rx={outerR * 0.96}
              ry={outerR * tiltY * 0.96}
              fill={isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(4, 6, 16, 0.72)"}
            />

            {total > 0 ? (
              <>
                {/* 1. 3D Extruded Side Walls */}
                {walls.map((w) => (
                  <path
                    key={w.key}
                    d={w.d}
                    fill={w.fill}
                    stroke={w.fill}
                    strokeWidth="0.6"
                    onMouseEnter={() => setHoveredName(w.name)}
                    onMouseLeave={() => setHoveredName(null)}
                    className="cursor-pointer"
                  />
                ))}

                {/* 2. Glowing Recessed Core Disc inside Donut Hole */}
                <ellipse
                  cx={cx}
                  cy={cy + 3}
                  rx={innerR - 2}
                  ry={(innerR - 2) * tiltY}
                  fill="url(#donutCoreGlow)"
                  stroke={isLight ? "#CBD5E1" : "rgba(167,139,250,0.38)"}
                  strokeWidth="1"
                />

                {/* 3. Sculpted Top Caps */}
                {topCaps.map((c) => (
                  <path
                    key={c.key}
                    d={c.d}
                    fill={c.fill}
                    stroke={c.isHovered ? (isLight ? "#1E1B4B" : "#FFFFFF") : isLight ? "#FFFFFF" : c.stroke}
                    strokeWidth={c.isHovered ? "1.6" : "0.9"}
                    onMouseEnter={() => setHoveredName(c.name)}
                    onMouseLeave={() => setHoveredName(null)}
                    className="cursor-pointer transition-opacity"
                  />
                ))}

                {/* 4. Subtle Specular Rim Overlay for Glassy 3D Polish */}
                <ellipse
                  cx={cx}
                  cy={cy}
                  rx={outerR}
                  ry={outerR * tiltY}
                  fill="none"
                  stroke="url(#rimHighlight)"
                  strokeWidth="1.2"
                  pointerEvents="none"
                />
              </>
            ) : (
              <>
                <ellipse
                  cx={cx}
                  cy={cy + 8}
                  rx={outerR}
                  ry={outerR * tiltY}
                  fill="none"
                  stroke={isLight ? "#E2E8F0" : "rgba(139, 92, 246, 0.35)"}
                  strokeWidth="18"
                />
                <ellipse
                  cx={cx}
                  cy={cy}
                  rx={outerR}
                  ry={outerR * tiltY}
                  fill="none"
                  stroke={isLight ? "#C7D2FE" : "rgba(167, 139, 250, 0.65)"}
                  strokeWidth="18"
                  strokeDasharray="18 10"
                />
              </>
            )}

            {/* Center Telemetry Badge directly centered over the donut */}
            <g pointerEvents="none">
              <text
                x={cx}
                y={cy - 1}
                textAnchor="middle"
                fill={isLight ? "#0F172A" : "#FFFFFF"}
                fontSize="24"
                fontWeight="800"
                style={
                  isLight
                    ? undefined
                    : { filter: "drop-shadow(0 0 10px rgba(167,139,250,0.9))" }
                }
              >
                {activeSlice ? activeSlice.value : total}
              </text>
              <text
                x={cx}
                y={cy + 14}
                textAnchor="middle"
                fill={isLight ? "#4F46E5" : "#DDD6FE"}
                fontSize="8.5"
                fontWeight="700"
                letterSpacing="1.3"
              >
                {activeSlice
                  ? `${Math.round((activeSlice.value / (total || 1)) * 100)}% ROLE`
                  : "TOTAL USERS"}
              </text>
            </g>
          </svg>
        </div>

        {/* Role Breakdown Legend (Interactive hover syncs with 3D slices!) */}
        <div className="flex-1 w-full space-y-1.5 min-w-0">
          {rows.map((r) => {
            const pct = total ? Math.round((r.value / total) * 100) : 0;
            const isHovered = hoveredName === r.name;
            return (
              <div
                key={r.name}
                onMouseEnter={() => setHoveredName(r.name)}
                onMouseLeave={() => setHoveredName(null)}
                className={`flex items-center gap-2 px-2 py-1 rounded-lg text-[11px] cursor-pointer transition ${
                  isLight
                    ? isHovered
                      ? "bg-[#C7D2FE]/90 border border-[#4F46E5]"
                      : "bg-white/85 border border-[#A5B4FC]/85 hover:bg-[#E0E7FF]"
                    : isHovered
                    ? "bg-white/10 border border-purple-300/45"
                    : "border border-transparent hover:bg-white/5"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    background: r.color,
                    boxShadow: isLight ? undefined : `0 0 8px ${r.color}`,
                  }}
                />
                <span className={`truncate flex-1 font-medium ${isLight ? "text-[#334155]" : "text-purple-100/95"}`}>
                  {r.name}
                </span>
                <span className={`font-bold tabular-nums ${isLight ? "text-[#0F172A]" : "text-white"}`}>
                  {r.value}
                </span>
                <span className={`w-8 text-right tabular-nums text-[10.5px] ${isLight ? "text-[#64748B]" : "text-purple-300/75"}`}>
                  {pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
