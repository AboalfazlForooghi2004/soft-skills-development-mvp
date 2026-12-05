import React from "react";

export default function Loading() {
  return (
    <div className="min-h-screen bg-[#FAF8F5] px-4 py-6 sm:px-6" dir="rtl">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header Skeleton */}
        <div className="flex items-center justify-between rounded-2xl border border-[#18221F]/8 bg-white px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-2xl bg-[#146C54]/20" />
            <div className="space-y-2">
              <div className="h-4 w-28 animate-pulse rounded-lg bg-[#E5E0D5]" />
              <div className="h-3 w-40 animate-pulse rounded-lg bg-[#F3EFE6]" />
            </div>
          </div>
          <div className="h-9 w-24 animate-pulse rounded-xl bg-[#FFF7ED]" />
        </div>

        {/* Hero Grid Skeleton */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 h-72 animate-pulse rounded-3xl bg-[#146C54]/15 p-6" />
          <div className="lg:col-span-5 h-72 animate-pulse rounded-3xl bg-[#F3EFE6] p-6" />
        </div>

        {/* Radar & Tracks Skeleton */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 h-80 animate-pulse rounded-3xl bg-white p-6" />
          <div className="lg:col-span-7 space-y-4">
            <div className="h-24 animate-pulse rounded-3xl bg-white" />
            <div className="h-24 animate-pulse rounded-3xl bg-white" />
            <div className="h-24 animate-pulse rounded-3xl bg-white" />
          </div>
        </div>
      </div>
    </div>
  );
}
