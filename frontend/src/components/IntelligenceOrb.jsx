import { motion, useReducedMotion } from "framer-motion";

export default function IntelligenceOrb({ active = false }) {
  const reducedMotion = useReducedMotion();

  return (
    <div className={`orb-container ${active ? "orb-active" : ""}`}>
      <div className="orb-glow" />

      <motion.svg
        viewBox="0 0 220 220"
        className="intelligence-orb"
        animate={{ rotate: reducedMotion ? 0 : 360 }}
        transition={{
          duration: active ? 8 : 45,
          repeat: reducedMotion ? 0 : Infinity,
          ease: "linear",
        }}
        aria-hidden="true"
      >
        <circle
          cx="110"
          cy="110"
          r="91"
          fill="none"
          stroke="currentColor"
          strokeWidth=".5"
          opacity=".25"
        />

        {Array.from({ length: 24 }, (_, i) => (
          <ellipse
            key={i}
            cx="110"
            cy="110"
            rx="90"
            ry="35"
            transform={`rotate(${i * 7.5} 110 110)`}
            fill="none"
            stroke="currentColor"
            strokeWidth=".65"
            opacity={0.15 + i * 0.025}
          />
        ))}

        <circle cx="110" cy="110" r="3" fill="currentColor" />
      </motion.svg>
    </div>
  );
}
