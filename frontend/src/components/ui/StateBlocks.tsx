import React from "react";
import { AlertCircle, ArrowRight, Database, RefreshCw, SearchX } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: "default" | "scenic";
  scenicImage?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  variant = "default",
  scenicImage = "/images/empty-road-scenic.jpg",
}) => {
  if (variant === "scenic") {
    return (
      <div className="relative overflow-hidden rounded-3xl bg-[#0B192E] text-white p-7 sm:p-10 min-h-[290px] sm:min-h-[305px] flex flex-col justify-center shadow-[0_18px_44px_rgba(15,23,42,0.16)] border border-[#1E293B]">
        <img
          src={scenicImage}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-[center_58%] opacity-95 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(95deg, rgba(8,22,44,0.92) 0%, rgba(12,30,58,0.68) 45%, rgba(15,23,42,0.12) 100%)",
          }}
        />
        <div className="relative z-10 max-w-md space-y-3.5">
          <div className="w-11 h-11 rounded-xl bg-white/12 border border-white/20 backdrop-blur-sm text-white flex items-center justify-center">
            {icon || <SearchX size={21} />}
          </div>
          <h3 className="font-heading font-extrabold text-2xl sm:text-[28px] leading-tight text-white">
            {title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{description}</p>
          {actionLabel && onAction && (
            <div className="pt-1.5">
              <button
                type="button"
                onClick={onAction}
                className="px-6 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-bold rounded-full transition-colors cursor-pointer inline-flex items-center gap-2 shadow-[0_10px_24px_rgba(37,99,235,0.35)]"
              >
                <span>{actionLabel}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-[#D4E1F0] p-10 text-center space-y-3 shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
      <div className="w-12 h-12 rounded-xl bg-[#F0F6FF] border border-[#D4E1F0] text-[#2563EB] flex items-center justify-center mx-auto">
        {icon || <SearchX size={24} />}
      </div>
      <h3 className="font-heading font-bold text-lg text-[#172B45]">{title}</h3>
      <p className="text-sm text-[#52677F] max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onAction}
            className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-full transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-[0_6px_16px_rgba(37,99,235,0.22)]"
          >
            <span>{actionLabel}</span>
            <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

interface ErrorStateProps {
  title?: string;
  message: string;
  isDbError?: boolean;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Service Unavailable",
  message,
  isDbError = false,
  onRetry,
}) => (
  <div
    role="alert"
    className="bg-white rounded-2xl border border-red-200 p-6 sm:p-8 text-center space-y-3 shadow-xs"
  >
    <div className="w-12 h-12 rounded-xl bg-red-50 text-[#DC2626] border border-red-100 flex items-center justify-center mx-auto">
      {isDbError ? <Database size={22} /> : <AlertCircle size={22} />}
    </div>
    <h3 className="font-heading font-bold text-lg text-[#0F172A]">{title}</h3>
    <p className="text-sm text-[#64748B] max-w-lg mx-auto">{message}</p>
    {onRetry && (
      <div className="pt-1">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
        >
          <RefreshCw size={14} />
          <span>Retry Connection</span>
        </button>
      </div>
    )}
  </div>
);

export const LoadingSkeletonGrid: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" aria-busy="true" aria-label="Loading vehicles">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden animate-pulse">
        <div className="aspect-16/10 bg-slate-200" />
        <div className="p-4 space-y-3">
          <div className="h-3 w-1/2 bg-slate-200 rounded" />
          <div className="h-5 w-3/4 bg-slate-200 rounded" />
          <div className="flex gap-2">
            <div className="h-5 w-14 bg-slate-100 rounded" />
            <div className="h-5 w-16 bg-slate-100 rounded" />
          </div>
          <div className="pt-3 border-t border-[#E2E8F0] flex justify-between items-center">
            <div className="h-6 w-20 bg-slate-200 rounded" />
            <div className="h-8 w-24 bg-slate-200 rounded-lg" />
          </div>
        </div>
      </div>
    ))}
  </div>
);
