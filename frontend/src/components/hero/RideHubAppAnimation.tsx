import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Player } from "@remotion/player";
import { Car, CheckCircle2, Clock, MapPin, ShieldCheck } from "lucide-react";

const RideHubAppComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerEnter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  const routeProgress = interpolate(frame, [20, 125], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const etaMinutes = Math.max(1, Math.round(interpolate(frame, [20, 125], [12, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })));

  const confirmScale = spring({
    frame: Math.max(0, frame - 115),
    fps,
    config: { damping: 14, stiffness: 140 },
  });

  const showConfirmed = frame >= 115;

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #F8FBFF 0%, #FFFFFF 100%)",
        fontFamily: "'Inter', system-ui, sans-serif",
        padding: "16px 14px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        color: "#172B45",
      }}
    >
      {/* Top Status & Notch */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "10px",
            fontWeight: 700,
            color: "#52677F",
            padding: "0 4px",
          }}
        >
          <span>9:41</span>
          <span
            style={{
              width: "54px",
              height: "12px",
              borderRadius: "999px",
              backgroundColor: "#172B45",
              display: "inline-block",
            }}
          />
          <span style={{ color: "#16A34A" }}>5G</span>
        </div>

        {/* Animated Greeting Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            opacity: headerEnter,
            transform: `translateY(${(1 - headerEnter) * 10}px)`,
          }}
        >
          <div>
            <p style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "#172B45" }}>
              Hi, Traveler
            </p>
            <p style={{ margin: 0, fontSize: "11px", color: "#52677F" }}>
              Verified route ready
            </p>
          </div>
          <span
            style={{
              fontSize: "9px",
              fontWeight: 700,
              padding: "3px 8px",
              borderRadius: "999px",
              backgroundColor: "#DCFCE7",
              color: "#16A34A",
              border: "1px solid #BBF7D0",
            }}
          >
            ● Live
          </span>
        </div>

        {/* Live Animated Route Card */}
        <div
          style={{
            backgroundColor: "#EAF2FC",
            border: "1px solid #D4E1F0",
            borderRadius: "16px",
            padding: "12px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
            <MapPin size={14} color="#2563EB" style={{ marginTop: "2px", flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontSize: "11px", fontWeight: 700, color: "#172B45" }}>
                Panaji Hub
              </p>
              <p style={{ margin: 0, fontSize: "10px", color: "#52677F" }}>
                → Calangute Beach, Goa
              </p>
            </div>
          </div>

          {/* Animated Route Progress Track */}
          <div
            style={{
              height: "6px",
              borderRadius: "999px",
              backgroundColor: "#D4E1F0",
              overflow: "hidden",
              position: "relative",
            }}
          >
            <div
              style={{
                width: `${Math.round(routeProgress * 100)}%`,
                height: "100%",
                borderRadius: "999px",
                backgroundColor: "#2563EB",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "10px",
              borderTop: "1px solid #D4E1F0",
              paddingTop: "8px",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                fontWeight: 700,
                color: "#2563EB",
              }}
            >
              <Clock size={11} />
              {etaMinutes === 1 ? "Arriving now" : `${etaMinutes} mins away`}
            </span>
            <span style={{ fontWeight: 800, color: "#172B45" }}>₹499</span>
          </div>
        </div>

        {/* Spring-Animated Confirmation Toast Card */}
        {showConfirmed ? (
          <div
            style={{
              backgroundColor: "#DCFCE7",
              border: "1px solid #BBF7D0",
              borderRadius: "14px",
              padding: "10px 12px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              transform: `scale(${0.92 + confirmScale * 0.08})`,
              opacity: confirmScale,
            }}
          >
            <CheckCircle2 size={16} color="#16A34A" />
            <div>
              <p style={{ margin: 0, fontSize: "11px", fontWeight: 700, color: "#14532D" }}>
                Ride Confirmed
              </p>
              <p style={{ margin: 0, fontSize: "10px", color: "#15803D" }}>
                Driver assigned at gate
              </p>
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            <div
              style={{
                padding: "10px 8px",
                borderRadius: "12px",
                backgroundColor: "#2563EB",
                color: "#FFFFFF",
                textAlign: "center",
              }}
            >
              <Car size={15} style={{ margin: "0 auto 4px" }} />
              <span style={{ display: "block", fontSize: "10px", fontWeight: 700 }}>
                Book Ride
              </span>
            </div>
            <div
              style={{
                padding: "10px 8px",
                borderRadius: "12px",
                backgroundColor: "#FFFFFF",
                border: "1px solid #D4E1F0",
                color: "#172B45",
                textAlign: "center",
              }}
            >
              <ShieldCheck size={15} color="#2563EB" style={{ margin: "0 auto 4px" }} />
              <span style={{ display: "block", fontSize: "10px", fontWeight: 700 }}>
                Verified KYC
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Home Indicator */}
      <div
        style={{
          margin: "0 auto",
          width: "64px",
          height: "4px",
          borderRadius: "999px",
          backgroundColor: "#D4E1F0",
        }}
      />
    </AbsoluteFill>
  );
};

export const RideHubAppPlayer: React.FC = () => {
  return (
    <Player
      component={RideHubAppComposition}
      durationInFrames={180}
      compositionWidth={230}
      compositionHeight={420}
      fps={30}
      loop
      autoPlay
      controls={false}
      style={{ width: "100%", height: "100%" }}
    />
  );
};
