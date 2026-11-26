/**
 * SaarthiAiCrest — Signature Orbital Gyro-Core icon for Agent Hub & AI Assistants.
 * Replaces generic 4-point Gemini diamond Sparkles icons with a refined neural-orbital emblem.
 */
export default function SaarthiAiCrest({ className = "w-4 h-4", size, ...props }) {
  const dim = size ? { width: size, height: size } : undefined;
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      style={dim}
      aria-hidden="true"
      {...props}
    >
      {/* Tilted Gyroscope Orbit Rings */}
      <ellipse
        cx="12"
        cy="12"
        rx="9.5"
        ry="4.2"
        transform="rotate(-32 12 12)"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeOpacity="0.88"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="9.5"
        ry="4.2"
        transform="rotate(32 12 12)"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.58"
      />
      {/* Faceted Octagonal AI Core Node */}
      <circle cx="12" cy="12" r="2.7" fill="currentColor" />
      {/* Orbiting Micro-Satellite Node */}
      <circle cx="19.3" cy="7.5" r="1.2" fill="currentColor" fillOpacity="0.95" />
    </svg>
  );
}

