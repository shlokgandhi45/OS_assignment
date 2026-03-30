import { motion } from "framer-motion";
const MotionDiv = motion.div;
const MotionSpan = motion.span;

const NODES = ["CPU", "TLB", "PageTable", "RAM", "Disk"];

const labels = {
  CPU: "CPU",
  TLB: "TLB",
  PageTable: "Page Table",
  RAM: "RAM",
  Disk: "Disk",
};

const FLOW_BY_HIGHLIGHT = {
  CPU: "CPU-TLB",
  TLB: "CPU-TLB",
  PageTable: "TLB-PageTable",
  RAM: "PageTable-RAM",
  Disk: "Disk-RAM",
};

const FLOW_POINTS = {
  "CPU-TLB": { from: 6, to: 28 },
  "TLB-PageTable": { from: 28, to: 50 },
  "PageTable-RAM": { from: 50, to: 72 },
  "TLB-RAM": { from: 28, to: 72 },
  "RAM-Disk": { from: 72, to: 94 },
  "Disk-RAM": { from: 94, to: 72 },
};

function getNodeStyle(name, currentStep, active) {
  if (!active) return "border-zinc-700 bg-zinc-900 text-zinc-300";

  if (currentStep?.title === "TLB Lookup" && currentStep?.result === "HIT") {
    return "border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-[0_0_25px_rgba(16,185,129,0.35)]";
  }
  if (currentStep?.title === "Page Fault" && currentStep?.triggered) {
    return "border-red-400 bg-red-500/20 text-red-200 shadow-[0_0_25px_rgba(239,68,68,0.4)]";
  }
  return "border-blue-400 bg-blue-500/20 text-blue-200 shadow-[0_0_25px_rgba(59,130,246,0.35)]";
}

function arrowActive(idx, flowKey) {
  if (!flowKey) return false;
  const map = {
    0: "CPU-TLB",
    1: "TLB-PageTable",
    2: "PageTable-RAM",
    3: "RAM-Disk",
  };
  return map[idx] === flowKey;
}

export default function MemoryFlow({ currentStep, isRunning, tlbHit }) {
  const diskActive = currentStep?.highlight === "Disk" && currentStep?.triggered === true;
  const suppressPageTable = tlbHit === true && currentStep?.title === "Page Table Lookup";
  const effectiveHighlight =
    currentStep?.highlight === "Disk" && !diskActive
      ? null
      : suppressPageTable
        ? null
        : currentStep?.highlight;

  const flowKey =
    currentStep?.title === "Page Fault" && diskActive
      ? "Disk-RAM"
      : tlbHit === true && effectiveHighlight === "RAM"
        ? "TLB-RAM"
      : FLOW_BY_HIGHLIGHT[effectiveHighlight];
  const flowPoints = flowKey ? FLOW_POINTS[flowKey] : null;

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
        {NODES.map((node, idx) => {
          const isActive = effectiveHighlight === node;
          return (
          <div key={node} className="flex items-center justify-center gap-3">
            <MotionDiv
              animate={{
                scale: isActive ? 1.05 : 1,
                boxShadow:
                  isActive
                    ? "0 0 30px rgba(56,189,248,0.45)"
                    : "0 0 0 rgba(0,0,0,0)",
                x: diskActive && node === "Disk" ? [0, -4, 4, -4, 0] : 0,
                opacity: node === "Disk" && !diskActive ? 0.6 : 1,
              }}
              transition={{ type: "spring", stiffness: 200, damping: 16, ease: "easeInOut" }}
              className={`w-full rounded-xl border px-4 py-5 text-center font-semibold ${getNodeStyle(
                node,
                currentStep,
                isActive,
              )}`}
            >
              {labels[node]}
              {node === "Disk" && <div className="mt-2 text-xs font-normal text-zinc-400">Used only on Page Fault</div>}
            </MotionDiv>

            {idx < NODES.length - 1 && (
              <MotionSpan
                animate={{
                  opacity: arrowActive(idx, flowKey) ? 1 : 0.35,
                  x: arrowActive(idx, flowKey) ? [0, 8, 0] : 0,
                  color: arrowActive(idx, flowKey) ? "#38bdf8" : "#67e8f9",
                }}
                transition={{ duration: 0.45, ease: "easeInOut" }}
                className="hidden text-cyan-300 md:inline"
              >
                →
              </MotionSpan>
            )}
          </div>
          );
        })}
      </div>

      <div className="relative mt-4 hidden h-3 md:block">
        <div className="absolute left-[6%] right-[6%] top-1/2 h-[1px] -translate-y-1/2 bg-cyan-900/70" />
        {flowPoints && (
          <MotionDiv
            key={`${currentStep?.id ?? "idle"}-${flowKey}`}
            initial={{ left: `${flowPoints.from}%`, opacity: 0.4 }}
            animate={{ left: `${flowPoints.to}%`, opacity: isRunning ? 1 : 0.85 }}
            transition={{ duration: isRunning ? 0.45 : 0.25, ease: "easeInOut" }}
            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.9)]"
          />
        )}
      </div>

      {currentStep?.title === "Page Fault" && diskActive && (
        <MotionDiv
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0, scale: [1, 1.01, 1] }}
          transition={{ duration: 0.4, ease: "easeInOut" }}
          className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200"
        >
          Loading page from Disk...
          <MotionDiv
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: [10, 0, -10, 0] }}
            transition={{ duration: 0.8, ease: "easeInOut" }}
            className="mt-2 font-medium text-red-100"
          >
            Disk → RAM
          </MotionDiv>
        </MotionDiv>
      )}
    </div>
  );
}

