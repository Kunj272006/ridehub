import React from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "tertiary" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  children: React.ReactNode;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] text-white shadow-[0_6px_16px_rgba(37,99,235,0.22)] hover:shadow-[0_10px_22px_rgba(29,78,216,0.28)] border border-transparent",
  secondary:
    "bg-white hover:bg-[#F0F6FF] active:bg-[#EAF2FC] text-[#172B45] border border-[#D4E1F0] hover:border-[#2563EB]/40 shadow-[0_1px_3px_rgba(15,23,42,0.04)]",
  tertiary:
    "bg-transparent hover:bg-[#EAF2FC] active:bg-[#DBEAFE] text-[#172B45] border border-transparent",
  destructive:
    "bg-[#DC2626] hover:bg-[#B91C1C] active:bg-[#991B1B] text-white border border-transparent shadow-sm",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs rounded-[10px] gap-1.5",
  md: "h-11 px-5 text-sm rounded-[11px] gap-2",
  lg: "h-12 px-6 text-[15px] rounded-[12px] gap-2",
};

/** Standard RideHub Button implementing Part 3.4 variants & states. */
export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  disabled,
  className = "",
  type = "button",
  children,
  ...rest
}) => {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center font-semibold tracking-[-0.01em] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#2563EB] focus-visible:outline-offset-2 disabled:bg-[#E2E8F0] disabled:text-[#94A3B8] disabled:border-[#E2E8F0] disabled:shadow-none disabled:cursor-not-allowed ${
        BUTTON_VARIANTS[variant]
      } ${BUTTON_SIZES[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
};

export interface SurfaceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: "white" | "soft" | "breeze";
  interactive?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  children: React.ReactNode;
}

const SURFACE_TONES: Record<NonNullable<SurfaceCardProps["tone"]>, string> = {
  white: "bg-white border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)]",
  soft: "bg-[#F0F6FF] border border-[#D4E1F0] shadow-[0_2px_10px_rgba(15,23,42,0.03)]",
  breeze: "bg-[#F8FBFF] border border-[#D4E1F0] shadow-[0_8px_24px_rgba(15,23,42,0.06)]",
};

const SURFACE_PADDING: Record<NonNullable<SurfaceCardProps["padding"]>, string> = {
  none: "",
  sm: "p-4 sm:p-5",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

/** Standard restrained-radius container card (14-16px radius, fine border). */
export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  tone = "white",
  interactive = false,
  padding = "md",
  className = "",
  children,
  ...rest
}) => (
  <div
    className={`rounded-2xl ${SURFACE_TONES[tone]} ${SURFACE_PADDING[padding]} ${
      interactive ? "transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)]" : ""
    } ${className}`}
    {...rest}
  >
    {children}
  </div>
);

export type StatusTone = "info" | "success" | "warning" | "error" | "neutral";

const BADGE_TONES: Record<StatusTone, string> = {
  info: "bg-[#DBEAFE] text-[#1D4ED8] border-[#BFDBFE]",
  success: "bg-emerald-50 text-[#16A34A] border-emerald-200",
  warning: "bg-amber-50 text-[#D97706] border-amber-200",
  error: "bg-red-50 text-[#DC2626] border-red-200",
  neutral: "bg-[#F8FAFC] text-[#334155] border-[#E2E8F0]",
};

export interface StatusBadgeProps {
  tone?: StatusTone;
  children: React.ReactNode;
  className?: string;
}

/** Semantic pill badge strictly for real status/communication states. */
export const StatusBadge: React.FC<StatusBadgeProps> = ({
  tone = "neutral",
  children,
  className = "",
}) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${BADGE_TONES[tone]} ${className}`}
  >
    {children}
  </span>
);

export interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}

/** Consistent page/section header hierarchy using Satoshi headings + slate subtitles. */
export const SectionHeader: React.FC<SectionHeaderProps> = ({
  eyebrow,
  title,
  subtitle,
  action,
  className = "",
}) => (
  <div className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 ${className}`}>
    <div className="space-y-1.5">
      {eyebrow && (
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#2563EB]">
          {eyebrow}
        </p>
      )}
      <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#172B45] tracking-[-0.025em]">
        {title}
      </h2>
      {subtitle && <p className="text-sm sm:text-base text-[#64748B] max-w-2xl">{subtitle}</p>}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);
