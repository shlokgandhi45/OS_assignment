import { motion } from "framer-motion";

export default function StepLog({ displayedSteps, currentIndex }) {
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-base font-semibold text-zinc-200">Step-by-Step Log</h3>
        <span className="text-xs text-zinc-400">Visible steps: {displayedSteps.length}</span>
      </div>

      <div className="max-h-64 space-y-2 overflow-auto pr-1">
        {displayedSteps.length === 0 && (
          <p className="text-sm text-zinc-500">Press Start Simulation to begin.</p>
        )}

        {displayedSteps.map((item, idx) => (
          <motion.div
            key={`${item.step}-${idx}`}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className={`rounded-lg border p-3 text-sm ${
              idx === currentIndex
                ? "border-blue-400 bg-blue-500/10 text-blue-200"
                : "border-zinc-800 bg-zinc-900/60 text-zinc-300"
            }`}
          >
            <div className="font-medium">{idx + 1}. {item.step}</div>
            {"result" in item && <div className="mt-1 text-zinc-300">Result: {item.result}</div>}
            {"value" in item && <div className="mt-1 text-zinc-300">Value: {item.value}</div>}
            {"frameNumber" in item && <div className="mt-1 text-zinc-300">Frame: {item.frameNumber}</div>}
            {"triggered" in item && <div className="mt-1 text-zinc-300">Triggered: {String(item.triggered)}</div>}
          </motion.div>
        ))}
      </div>
    </section>
  );
}

