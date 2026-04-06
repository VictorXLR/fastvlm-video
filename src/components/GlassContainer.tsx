import { useRef, useCallback, type ReactNode } from "react";

interface GlassContainerProps {
  children: ReactNode;
  className?: string;
  bgColor?: string;
  onClick?: (e: React.MouseEvent) => void;
  onMouseDown?: (e: React.MouseEvent) => void;
  role?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  style?: React.CSSProperties;
}

export default function GlassContainer({
  children,
  className = "",
  bgColor = "rgba(0, 0, 0, 0.25)",
  onClick,
  onMouseDown,
  role,
  style,
  ...ariaProps
}: GlassContainerProps) {
  const specularRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!specularRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    specularRef.current.style.background = `radial-gradient(
      circle at ${x}px ${y}px,
      rgba(255,255,255,0.12) 0%,
      rgba(255,255,255,0.04) 40%,
      transparent 70%
    )`;
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (specularRef.current) {
      specularRef.current.style.background = "none";
    }
  }, []);

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      onMouseDown={onMouseDown}
      role={role}
      style={style}
      {...ariaProps}
    >
      {/* Backdrop blur */}
      <div
        className="absolute inset-0 backdrop-blur-md"
        style={{ borderRadius: "inherit" }}
      />
      {/* Tinted overlay */}
      <div
        className="absolute inset-0"
        style={{
          background: bgColor,
          borderRadius: "inherit",
          border: "1px solid rgba(255, 255, 255, 0.08)",
        }}
      />
      {/* Specular highlight (follows mouse) */}
      <div
        ref={specularRef}
        className="absolute inset-0 pointer-events-none"
        style={{ borderRadius: "inherit" }}
      />
      {/* Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
