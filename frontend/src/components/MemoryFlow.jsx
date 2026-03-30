import { motion } from "framer-motion";

const NODES = ["CPU", "TLB", "PageTable", "RAM", "Disk"];

const labels = {
  CPU: "CPU",
  TLB: "TLB",
  PageTable: "Page Table",
  RAM: "RAM",
  Disk: "Disk",
};

function getNodeStyle(name, activeComponent, currentStep) {
  const active = activeComponent === name;
  if (!active) return "border-zinc-700 bg-zinc-900 text-zinc-300";

  if (currentStep?.step === "TLB Lookup" && currentStep?.result === "HIT") {
    return "border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-[0_0_25px_rgba(16,185,129,0.35)]";
  }
  if (currentStep?.step === "Page Fault") {
    return "border-red-400 bg-red-500/20 text-red-200 shadow-[0_0_25px_rgba(239,68,68,0.4)]";
  }
  return "border-blue-400 bg-blue-500/20 text-blue-200 shadow-[0_0_25px_rgba(59,130,246,0.35)]";
}

export default function MemoryFlow({ activeComponent, currentStep }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
        {NODES.map((node, idx) => (
          <div key={node} className="flex items-center justify-center gap-3">
            <motion.div
              animate={{ scale: activeComponent === node ? 1.06 : 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 16 }}
              className={`w-full rounded-xl border px-4 py-5 text-center font-semibold ${getNodeStyle(
                node,
                activeComponent,
                currentStep,
              )}`}
            >
              {labels[node]}
            </motion.div>

            {idx < NODES.length - 1 && (
              <motion.span
                animate={{
                  opacity: activeComponent === node || activeComponent === NODES[idx + 1] ? 1 : 0.35,
                  x: activeComponent === NODES[idx + 1] ? [0, 6, 0] : 0,
                }}
                transition={{ duration: 0.5 }}
                className="hidden text-cyan-300 md:inline"
              >
                →
              </motion.span>
            )}
          </div>
        ))}
      </div>

      {currentStep?.step === "Page Fault" && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200"
        >
          Page Fault triggered: moving page from Disk to RAM.
        </motion.div>
      )}
    </div>
  );
}

