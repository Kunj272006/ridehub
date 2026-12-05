import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Compass, Home } from "lucide-react";

export const NotFoundPage: React.FC = () => {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center mx-auto border border-blue-100">
        <Compass size={32} />
      </div>
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">Error 404</p>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#0F172A]">
          Route Not Found
        </h1>
        <p className="text-sm text-[#64748B] max-w-md mx-auto leading-relaxed">
          The RideHub page or fleet record you requested does not exist or has moved to a verified route.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          to="/"
          className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold rounded-xl transition-colors inline-flex items-center gap-2"
        >
          <Home size={16} /> Go to Homepage
        </Link>
        <Link
          to="/explore"
          className="px-5 py-2.5 bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A] text-sm font-bold rounded-xl transition-colors inline-flex items-center gap-2"
        >
          <ArrowLeft size={16} /> Explore Vehicles
        </Link>
      </div>
    </div>
  );
};
