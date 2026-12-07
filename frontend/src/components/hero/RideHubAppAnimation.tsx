import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Player } from "@remotion/player";

const RideHubAppComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoSpring = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 110 },
  });

  const pillSpring = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 15, stiffness: 120 },
  });

  // Gentle breathing wave motion so the static screen feels quietly alive
  const waveShift = Math.sin((frame / 180) * Math.PI * 2) * 8;
  const pillOpacity = interpolate(frame, [0, 15], [0.85, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #FFFFFF 0%, #F8FBFF 100%)",
        fontFamily: "'Inter', system-ui, sans-serif",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        color: "#172B45",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* iOS Status Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 16px 4px",
          fontSize: "10px",
          fontWeight: 700,
          color: "#0F172A",
          zIndex: 2,
        }}
      >
        <span>9:41</span>
        <span
          style={{
            width: "56px",
            height: "14px",
            borderRadius: "999px",
            backgroundColor: "#090D16",
            display: "inline-block",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <svg width="12" height="9" viewBox="0 0 12 9" fill="#0F172A" aria-hidden="true">
            <rect x="0" y="6" width="2" height="3" rx="0.6" />
            <rect x="3" y="4.5" width="2" height="4.5" rx="0.6" />
            <rect x="6" y="2.5" width="2" height="6.5" rx="0.6" />
            <rect x="9" y="0.5" width="2" height="8.5" rx="0.6" />
          </svg>
          <svg width="16" height="9" viewBox="0 0 16 9" fill="none" aria-hidden="true">
            <rect x="0.6" y="0.8" width="12.5" height="7.4" rx="1.8" stroke="#0F172A" strokeWidth="1" />
            <rect x="1.8" y="2" width="9.5" height="5" rx="0.9" fill="#0F172A" />
            <path d="M14.2 3.1v2.8" stroke="#0F172A" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* Centered Brand Splash + Coming Soon Pill */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "0 20px",
          gap: "14px",
          zIndex: 2,
          marginTop: "-14px",
        }}
      >
        <img
          src="/logo-ridehub-dark.png"
          alt="RideHub"
          style={{
            width: "136px",
            height: "auto",
            objectFit: "contain",
            transform: `scale(${0.94 + logoSpring * 0.06}) translateY(${(1 - logoSpring) * 6}px)`,
            opacity: 0.7 + logoSpring * 0.3,
          }}
        />

        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "6px 18px",
            borderRadius: "999px",
            backgroundColor: "#DBEAFE",
            color: "#2563EB",
            fontSize: "12px",
            fontWeight: 700,
            letterSpacing: "-0.01em",
            boxShadow: "0 4px 12px rgba(37, 99, 235, 0.12)",
            transform: `scale(${0.92 + pillSpring * 0.08})`,
            opacity: pillOpacity,
          }}
        >
          Coming Soon
        </span>
      </div>

      {/* Soft Ice-Blue Wave Footer */}
      <div style={{ position: "relative", height: "86px", width: "100%", pointerEvents: "none" }}>
        <svg
          viewBox="0 0 240 90"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            inset: 0,
            width: "108%",
            height: "100%",
            transform: `translateX(${waveShift}px)`,
          }}
          aria-hidden="true"
        >
          <path
            d="M-10 38 C55 12, 130 62, 250 28 L250 95 L-10 95 Z"
            fill="#EAF2FC"
          />
          <path
            d="M-10 58 C75 34, 155 76, 250 48 L250 95 L-10 95 Z"
            fill="#DBEAFE"
            opacity="0.7"
          />
        </svg>
        <div
          style={{
            position: "absolute",
            bottom: "8px",
            left: "50%",
            transform: "translateX(-50%)",
            width: "66px",
            height: "4px",
            borderRadius: "999px",
            backgroundColor: "#CBD5E1",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export const RideHubAppPlayer: React.FC = () => {
  return (
    <Player
      component={RideHubAppComposition}
      durationInFrames={180}
      compositionWidth={230}
      compositionHeight={430}
      fps={30}
      loop
      autoPlay
      controls={false}
      style={{ width: "100%", height: "100%" }}
    />
  );
};
