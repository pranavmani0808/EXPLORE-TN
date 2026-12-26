import { useT } from "@/hooks/use-lang";
import React from "react";
import { Link } from "@tanstack/react-router";
import { Compass, Check, ArrowRight, ArrowLeft, Shield, Sparkles, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface WizardStep {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  isCompleted?: boolean;
}

export interface ExploreModuleWizardProps {
  moduleCategory: string;
  moduleTitle: string;
  moduleSubtitle: string;
  steps: WizardStep[];
  currentStepIndex: number;
  onSelectStep?: (index: number) => void;
  onNextStep?: () => void;
  onPrevStep?: () => void;
  onComplete?: () => void;
  isNextDisabled?: boolean;
  backHref?: string;
  backLabel?: string;
  children: React.ReactNode;
}

export function ExploreModuleWizard({
  moduleCategory = "EXPLORER REGISTRATION",
  moduleTitle = "Create Your Explorer Profile",
  moduleSubtitle = "Use the progress menu on the left to track your trail setup progress",
  steps,
  currentStepIndex,
  onSelectStep,
  onNextStep,
  onPrevStep,
  onComplete,
  isNextDisabled = false,
  backHref = "/",
  backLabel = "Back to home",
  children,
}: ExploreModuleWizardProps) {
  const t = useT();
  const currentStep = steps[currentStepIndex] || steps[0];
  if (!currentStep) return null;
  const progressPercent = Math.round(((currentStepIndex + 1) / steps.length) * 100);
  const isLastStep = currentStepIndex === steps.length - 1;

  return (
    <div className="min-h-screen bg-sky-50 text-slate-800 font-sans selection:bg-sky-500 selection:text-zinc-950">
      {/* 1. TOP HEADER BAR */}
      <header className="sticky top-0 z-50 border-b border-sky-100 bg-sky-50 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-lg font-black tracking-tight text-slate-900 hover:opacity-90">
            <div className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-sky-700 text-white shadow-md">
              <Compass className="size-5" />
            </div>
            <span>Explore<span className="text-sky-700">TN</span></span>
          </Link>

          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link
              to={backHref}
              className="flex items-center gap-1.5 text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>{backLabel}</span>
            </Link>

            <Link
              to="/login"
              className="flex items-center gap-1.5 text-slate-600 hover:text-red-700 transition-colors border-l border-sky-100 pl-4"
            >
              <LogOut className="size-3.5" />
              <span>{t("Exit Wizard")}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* 2. HERO CONTEXT BANNER */}
      <div className="relative overflow-hidden bg-gradient-to-b from-white via-sky-50 to-sky-50 pt-10 pb-8 text-center border-b border-sky-100">
        <div className="absolute inset-0 bg-grid-white/5 [mask-image:linear-gradient(180deg,white,transparent)] pointer-events-none" />
        <div className="relative z-10 mx-auto max-w-3xl px-4 space-y-3">
          <Badge
            variant="outline"
            className="border-sky-500/40 bg-sky-500/10 text-sky-700 uppercase tracking-widest text-xs font-extrabold px-3.5 py-1 backdrop-blur-md"
          >
            <Sparkles className="mr-1.5 size-3.5 text-sky-700 inline" />
            {moduleCategory}
          </Badge>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 tracking-tight font-display">
            {moduleTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
            {moduleSubtitle}
          </p>
        </div>
      </div>

      {/* 3. SPLIT CONTAINER (LEFT STEPPER SIDEBAR + RIGHT WORKSPACE CARD) */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT SIDEBAR: STEP PROGRESS MODULE */}
          <aside className="lg:col-span-4 sticky top-20 space-y-4">
            <div className="rounded-3xl bg-white border border-sky-100 p-5 sm:p-6 shadow-2xl backdrop-blur-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 size-32 bg-sky-500/5 rounded-full blur-3xl pointer-events-none" />

              {/* Progress Header */}
              <div className="space-y-2 pb-5 border-b border-sky-100">
                <span className="text-xs uppercase tracking-widest font-extrabold text-slate-600">
                  {t("Application Progress")}
                </span>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  {moduleCategory}
                </h2>
                
                <div className="pt-2 flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-700">{t("Step")} {currentStepIndex + 1} {t("of")} {steps.length}</span>
                  <span className="text-sky-700 font-bold font-mono">{progressPercent}{t("% complete")}</span>
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full bg-sky-50 rounded-full overflow-hidden mt-1.5 p-0.5 border border-sky-100">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-sky-400 rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Step Menu List */}
              <div className="pt-4 space-y-2">
                {steps.map((step, idx) => {
                  const isActive = idx === currentStepIndex;
                  const isCompleted = step.isCompleted || idx < currentStepIndex;

                  return (
                    <button
                      key={step.id}
                      onClick={() => onSelectStep?.(idx)}
                      disabled={!isCompleted && idx > currentStepIndex}
                      className={cn(
                        "w-full text-left flex items-start gap-3.5 p-3 rounded-2xl transition-all duration-200 border",
                        isActive
                          ? "bg-sky-500/10 border-sky-500/40 text-slate-900 shadow-[0_0_20px_rgba(251,191,36,0.1)]"
                          : isCompleted
                          ? "bg-sky-50 border-sky-100 text-slate-700 hover:bg-sky-50"
                          : "bg-transparent border-transparent text-slate-600 opacity-60 cursor-not-allowed"
                      )}
                    >
                      {/* Circle Number Badge */}
                      <div
                        className={cn(
                          "size-7 shrink-0 rounded-full flex items-center justify-center font-extrabold text-xs transition-colors mt-0.5",
                          isActive
                            ? "bg-primary text-primary-foreground shadow-md shadow-sky-500/20"
                            : isCompleted
                            ? "bg-sky-500/20 text-sky-700 border border-sky-500/40"
                            : "bg-sky-50 text-slate-600"
                        )}
                      >
                        {isCompleted && !isActive ? (
                          <Check className="size-4 stroke-[3]" />
                        ) : (
                          step.number
                        )}
                      </div>

                      {/* Step Labels */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className={cn("text-xs font-bold truncate", isActive ? "text-sky-700" : "text-slate-800")}>
                            {t(step.title)}
                          </p>
                          {isCompleted && !isActive && (
                            <Check className="size-3.5 text-sky-700 shrink-0 ml-1" />
                          )}
                        </div>
                        <p className="text-xs text-slate-600 truncate mt-0.5">
                          {t(step.subtitle)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Bottom Trust Badge */}
              <div className="mt-6 pt-4 border-t border-sky-100 flex items-center gap-2 text-xs text-slate-600">
                <Shield className="size-4 text-sky-700 shrink-0" />
                <span>{t("Your data is encrypted end-to-end")}</span>
              </div>
            </div>
          </aside>

          {/* RIGHT WORKSPACE CARD */}
          <section className="lg:col-span-8">
            <div className="rounded-3xl bg-white border border-sky-100 p-6 sm:p-8 shadow-2xl backdrop-blur-xl space-y-6">
              
              {/* Step Header Block */}
              <div className="flex items-center gap-3.5 pb-4 border-b border-sky-100">
                <div className="size-10 rounded-2xl bg-sky-500/20 border border-sky-500/40 text-sky-700 flex items-center justify-center font-black text-base shadow-lg shadow-sky-500/10">
                  {currentStep.number}
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-display">
                    {t(currentStep.title)}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    {t(currentStep.subtitle)}
                  </p>
                </div>
              </div>

              {/* Active Step Content */}
              <div className="min-h-[340px]">
                {children}
              </div>

              {/* Navigation Action Footer */}
              <div className="pt-6 border-t border-sky-100 flex items-center justify-between gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onPrevStep}
                  disabled={currentStepIndex === 0}
                  className="border-sky-100 bg-white text-slate-700 hover:bg-sky-50 hover:text-slate-900 rounded-xl text-xs px-5"
                >
                  <ArrowLeft className="mr-1.5 size-4" />
                  {t("Previous")}
                </Button>

                {isLastStep ? (
                  <Button
                    type="button"
                    onClick={onComplete}
                    disabled={isNextDisabled}
                    className="bg-gradient-to-r from-sky-600 to-sky-700 text-white font-bold hover:brightness-110 rounded-xl text-xs px-6 shadow-lg shadow-sky-500/20"
                  >
                    <span>{t("Complete Registration")}</span>
                    <Sparkles className="ml-2 size-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={onNextStep}
                    disabled={isNextDisabled}
                    className="bg-primary text-primary-foreground font-bold hover:bg-primary/90 rounded-xl text-xs px-6 shadow-lg shadow-sky-500/20"
                  >
                    <span>{t("Next Step")}</span>
                    <ArrowRight className="ml-1.5 size-4" />
                  </Button>
                )}
              </div>

            </div>
          </section>

        </div>
      </main>
    </div>
  );
}
