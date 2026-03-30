import { motion } from "framer-motion";
import { useEffect, useRef } from "react";
const MotionDiv = motion.div;

export default function StepLog({ displayedSteps, currentStepIndex }) {
  const logRef = useRef(null);

  useEffect(() => {
    if (!logRef.current) return;
    logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [displayedSteps]);

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-base font-semibold text-zinc-200">Step-by-Step Log</h3>
        <span className="text-xs text-zinc-400">Visible steps: {displayedSteps.length}</span>
      </div>

      <div ref={logRef} className="max-h-64 space-y-2 overflow-auto pr-1">
        {displayedSteps.length === 0 && (
          <p className="text-sm text-zinc-500">Press Start Simulation to begin.</p>
        )}

        {displayedSteps.map((item, idx) => (
          <MotionDiv
            key={`${item.id}-${item.title}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: "easeInOut" }}
            className={`rounded-lg border p-3 text-sm ${
              idx === currentStepIndex
                ? "border-blue-400 bg-blue-500/10 text-blue-200"
                : "border-zinc-800 bg-zinc-900/60 text-zinc-300"
            }`}
          >
            <div className="font-medium">
              Step {item.id}: {item.title}
            </div>
            <div className="mt-1 text-zinc-400">{item.description}</div>
            {item.data && (
              <div className="mt-1 text-zinc-300">
                Page Number: {item.data.pageNumber}, Offset: {item.data.offset}
              </div>
            )}
            {"result" in item && <div className="mt-1 text-zinc-300">Result: {item.result}</div>}
            {"frameNumber" in item && <div className="mt-1 text-zinc-300">Frame Number: {item.frameNumber}</div>}
            {"physicalAddress" in item && <div className="mt-1 text-zinc-300">Physical Address: {item.physicalAddress}</div>}
            {"triggered" in item && <div className="mt-1 text-zinc-300">Triggered: {String(item.triggered)}</div>}
          </MotionDiv>
        ))}
      </div>
    </section>
  );
}

