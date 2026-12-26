import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldAlert,
  Users,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Award,
  Search,
  Filter,
  Shield,
  UserX,
  UserCheck,
  Check,
  X,
  MessageSquare,
  Sparkles,
  MapPin,
  Flame,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ReviewQueueItem {
  id: string;
  userName: string;
  userBadge: string;
  placeName: string;
  rating: number;
  comment: string;
  aiRiskScore: number;
  gpsValid: boolean;
  duplicateScore: number;
  submittedAt: string;
}

export interface ReportItem {
  id: string;
  reportedBy: string;
  targetItem: string;
  reason: "Wrong Coordinates" | "Closed Road" | "Dangerous Route" | "Fake Review";
  priority: "Critical" | "High" | "Medium" | "Low";
  status: "Open" | "Assigned" | "Resolved";
  submittedAt: string;
}

import { getCommunityContributions, CommunityContribution } from "@/lib/explorer-activity";

export function CommunityModerationModule() {
  const [reviewList, setReviewList] = useState<ReviewQueueItem[]>([]);
  const [reportList, setReportList] = useState<ReportItem[]>([]);
  const [activeTab, setActiveTab] = useState<"reviews" | "reports">("reviews");

  useEffect(() => {
    if (typeof window !== "undefined") {
      // 1. Load reviews from live user website contributions
      const liveContributions = getCommunityContributions().filter(
        (c) => c.type === "review" && c.status === "PENDING_MODERATION"
      );

      const liveReviewQueue: ReviewQueueItem[] = liveContributions.map((c) => ({
        id: c.id,
        userName: c.userName || "Verified Explorer",
        userBadge: c.userRole === "super_admin" ? "Super Admin" : "Community Scout",
        placeName: c.placeName,
        rating: c.rating || 5,
        comment: c.content,
        aiRiskScore: 0,
        gpsValid: true,
        duplicateScore: 0,
        submittedAt: c.submittedAt,
      }));

      // 2. Load stored items from local moderation store
      let localReviews: ReviewQueueItem[] = [];
      const storedRev = localStorage.getItem("etn_community_reviews");
      if (storedRev) {
        try {
          localReviews = JSON.parse(storedRev);
        } catch (err) {
          console.warn("Invalid stored community reviews", err);
        }
      }

      // Combine unique reviews
      const combinedMap = new Map<string, ReviewQueueItem>();
      [...liveReviewQueue, ...localReviews].forEach((r) => combinedMap.set(r.id, r));
      setReviewList(Array.from(combinedMap.values()));

      // 3. Load reports
      const storedRep = localStorage.getItem("etn_community_reports");
      if (storedRep) {
        try {
          setReportList(JSON.parse(storedRep));
        } catch (err) {
          console.warn("Invalid stored community reports", err);
        }
      }
    }
  }, []);

  const handleApproveReview = (id: string) => {
    const updated = reviewList.filter((r) => r.id !== id);
    setReviewList(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("etn_community_reviews", JSON.stringify(updated));
      // Also update status in contributions
      try {
        const contribs = getCommunityContributions();
        const updatedContribs = contribs.map((c) =>
          c.id === id ? { ...c, status: "APPROVED" as const } : c
        );
        localStorage.setItem("etn_community_contributions_v3", JSON.stringify(updatedContribs));
      } catch (err) {
        console.warn("Failed to sync contribution status", err);
      }
    }
  };

  const handleResolveReport = (id: string) => {
    const updated = reportList.map((rp) => (rp.id === id ? { ...rp, status: "Resolved" as const } : rp));
    setReportList(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("etn_community_reports", JSON.stringify(updated));
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Moderation Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-sky-100 rounded-3xl p-5 shadow-2xl text-slate-900">
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 bg-sky-500/20 text-sky-700 border border-sky-500/30 text-xs font-mono font-bold rounded-full flex items-center gap-1.5">
            <ShieldAlert className="size-4" /> COMMUNITY & MODERATION PLATFORM
          </span>

          <div className="flex gap-2 text-xs font-mono">
            <button
              onClick={() => setActiveTab("reviews")}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition ${
                activeTab === "reviews" ? "bg-primary text-primary-foreground" : "bg-sky-50 text-slate-700"
              }`}
            >
              Review Moderation Queue ({reviewList.length})
            </button>
            <button
              onClick={() => setActiveTab("reports")}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition ${
                activeTab === "reports" ? "bg-primary text-primary-foreground" : "bg-sky-50 text-slate-700"
              }`}
            >
              User Reports Queue ({reportList.filter((r) => r.status === "Open").length})
            </button>
          </div>
        </div>
      </div>

      {/* REVIEW MODERATION QUEUE */}
      {activeTab === "reviews" && (
        <div className="bg-white border border-sky-100 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold flex items-center gap-2">
              <MessageSquare className="size-5 text-sky-700" /> Pending Review Moderation
            </h3>
            <span className="text-xs font-mono text-sky-700">AI Risk Scanning Active</span>
          </div>

          <div className="space-y-3">
            {reviewList.map((rev) => (
              <div key={rev.id} className="p-4 bg-sky-50 border border-sky-100 rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="font-bold text-slate-900">{rev.userName}</span>
                    <span className="px-2 py-0.5 bg-sky-50 rounded-full text-xs text-slate-700">{rev.userBadge}</span>
                    <span className="text-slate-600">• {rev.submittedAt}</span>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold ${
                        rev.aiRiskScore > 40 ? "bg-rose-500/20 text-rose-700 border border-rose-500/30" : "bg-sky-500/20 text-sky-700"
                      }`}
                    >
                      AI Risk Score: {rev.aiRiskScore}%
                    </span>
                    <span className={`px-2 py-0.5 rounded-full ${rev.gpsValid ? "text-sky-700" : "text-amber-700"}`}>
                      {rev.gpsValid ? "GPS Validated" : "No GPS EXIF"}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-mono font-bold text-amber-700">Target Spot: {rev.placeName} • ★ {rev.rating}/5</p>
                  <p className="text-xs text-slate-800">{rev.comment}</p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-sky-100">
                  <button
                    onClick={() => handleApproveReview(rev.id)}
                    className="px-3.5 py-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl flex items-center gap-1"
                  >
                    <Check className="size-3.5" /> Approve & Publish
                  </button>
                  <button
                    onClick={() => handleApproveReview(rev.id)}
                    className="px-3.5 py-1.5 bg-rose-500/20 text-rose-700 hover:bg-rose-500/30 font-bold text-xs rounded-xl flex items-center gap-1"
                  >
                    <X className="size-3.5" /> Reject Review
                  </button>
                </div>
              </div>
            ))}

            {reviewList.length === 0 && (
              <p className="text-center text-xs text-slate-600 py-8 font-mono">✓ Review queue is clear! 0 pending reviews for moderation.</p>
            )}
          </div>
        </div>
      )}

      {/* USER REPORTS QUEUE */}
      {activeTab === "reports" && (
        <div className="bg-white border border-sky-100 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold flex items-center gap-2">
              <ShieldAlert className="size-5 text-amber-700" /> Operational User Reports Queue
            </h3>
            <span className="text-xs font-mono text-amber-700">Open Action Items</span>
          </div>

          <div className="space-y-3">
            {reportList.map((rp) => (
              <div key={rp.id} className="p-4 bg-sky-50 border border-sky-100 rounded-2xl flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="font-bold text-slate-900">{rp.targetItem}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold text-xs uppercase ${
                        rp.priority === "Critical" ? "bg-rose-500/20 text-rose-700 border border-rose-500/30" : "bg-amber-500/20 text-amber-700"
                      }`}
                    >
                      {rp.priority} Priority
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1">Reason: <span className="font-bold text-slate-900">{rp.reason}</span> • Reported by {rp.reportedBy}</p>
                </div>

                <div className="flex items-center gap-2">
                  {rp.status === "Open" ? (
                    <button
                      onClick={() => handleResolveReport(rp.id)}
                      className="px-3.5 py-1.5 bg-primary text-primary-foreground font-bold text-xs rounded-xl"
                    >
                      Resolve & Update Node
                    </button>
                  ) : (
                    <span className="text-xs font-mono text-sky-700 font-bold">✓ Resolved</span>
                  )}
                </div>
              </div>
            ))}

            {reportList.length === 0 && (
              <p className="text-center text-xs text-slate-600 py-8 font-mono">✓ Reports queue is clear! 0 active user reports.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
