import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import InputPanel from "./components/InputPanel";
import MemoryFlow from "./components/MemoryFlow";
import StepLog from "./components/StepLog";
const MotionDiv = motion.div;

const BACKEND_URL = "http://localhost:4000";
const INITIAL_SIMULATION_STATE = {
  pageNumber: null,
  offset: null,
  frameNumber: null,
  physicalAddress: null,
  tlbHit: null,
  pageFault: null,
};

function applyStepToSimulationState(prev, step) {
  if (!step) return prev;
  const next = { ...prev };

  if (step.title === "Split Logical Address" && step.data) {
    next.pageNumber = step.data.pageNumber ?? next.pageNumber;
    next.offset = step.data.offset ?? next.offset;
  }

  if (step.title === "TLB Lookup" && "result" in step) {
    next.tlbHit = step.result === "HIT";
  }

  if (step.title === "Page Table Lookup" && step.result?.startsWith("FOUND")) {
    const pageKey = String(next.pageNumber);
    const mappedFrame = step.state?.pageTable?.[pageKey];
    if (mappedFrame !== undefined) next.frameNumber = mappedFrame;
  }

  if (step.title === "Page Fault" && "triggered" in step) {
    next.pageFault = Boolean(step.triggered);
  }

  if (step.title === "Frame Allocation" && "frameNumber" in step) {
    next.frameNumber = step.frameNumber;
  }

  if (step.title === "Physical Address Calculation" && "physicalAddress" in step) {
    next.physicalAddress = step.physicalAddress;
  }

  return next;
}

export default function App() {
  const [form, setForm] = useState({
    logicalAddress: 245,
    pageSize: 64,
    frames: 4,
  });
  const [steps, setSteps] = useState([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [currentStep, setCurrentStep] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [, setFinalState] = useState(null);
  const [simulationState, setSimulationState] = useState(INITIAL_SIMULATION_STATE);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ requests: 0, tlbHits: 0 });
  const visibleSteps = currentStepIndex >= 0 ? steps.slice(0, currentStepIndex + 1) : [];

  const hitRatio = useMemo(() => {
    if (stats.requests === 0) return 0;
    return (stats.tlbHits / stats.requests) * 100;
  }, [stats]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: Number(value) }));
  };

  const handleStart = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${BACKEND_URL}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logicalAddress: form.logicalAddress,
          pageSize: form.pageSize,
          frames: form.frames,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Simulation failed");

      const incomingSteps = data.steps ?? [];
      setSteps(incomingSteps);
      setCurrentStepIndex(incomingSteps.length > 0 ? 0 : -1);
      setCurrentStep(incomingSteps.length > 0 ? incomingSteps[0] : null);
      setFinalState(data.final ?? null);
      setSimulationState(
        incomingSteps.length > 0
          ? applyStepToSimulationState(INITIAL_SIMULATION_STATE, incomingSteps[0])
          : INITIAL_SIMULATION_STATE,
      );
      setStats((prev) => ({
        requests: prev.requests + 1,
        tlbHits: prev.tlbHits + (data.final?.tlbHit ? 1 : 0),
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = async () => {
    if (isRunning || currentStepIndex + 1 >= steps.length) return;
    setIsRunning(true);
    await new Promise((resolve) => setTimeout(resolve, 380));
    const nextIndex = currentStepIndex + 1;
    const nextStep = steps[nextIndex];
    setCurrentStepIndex(nextIndex);
    setCurrentStep(nextStep ?? null);
    setSimulationState((prev) => applyStepToSimulationState(prev, nextStep));
    setIsRunning(false);
  };

  const handleReset = () => {
    setSteps([]);
    setCurrentStepIndex(-1);
    setCurrentStep(null);
    setIsRunning(false);
    setFinalState(null);
    setSimulationState(INITIAL_SIMULATION_STATE);
    setError("");
  };
  const liveState = currentStep?.state;

  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 py-6 text-zinc-200 md:px-8">
      <header className="mb-6">
        <h1 className="text-center text-3xl font-bold tracking-tight text-cyan-300 md:text-4xl">
          Virtual Memory &amp; TLB Simulator
        </h1>
      </header>

      <section className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <MemoryFlow currentStep={currentStep} isRunning={isRunning} tlbHit={simulationState.tlbHit} />

          <section className="grid gap-4 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 md:grid-cols-2 xl:grid-cols-3">
            <Stat label="Page Number" value={simulationState.pageNumber} />
            <Stat label="Offset" value={simulationState.offset} />
            <Stat
              label="TLB Hit/Miss"
              value={simulationState.tlbHit === null ? null : simulationState.tlbHit ? "Hit" : "Miss"}
            />
            <Stat label="Frame Number" value={simulationState.frameNumber} />
            <Stat label="Physical Address" value={simulationState.physicalAddress} />
            <Stat
              label="Page Fault"
              value={simulationState.pageFault === null ? null : String(simulationState.pageFault)}
            />
            <Stat label="Hit Ratio" value={`${hitRatio.toFixed(1)}%`} />
          </section>

          <section className="grid gap-4 md:grid-cols-3">
            <DataBox
              title="TLB Contents"
              rows={liveState?.tlb?.map((entry) => `P${entry.page} -> F${entry.frame}`) ?? []}
              emptyLabel="TLB is empty"
              color="text-emerald-300"
            />
            <DataBox
              title="Page Table"
              rows={
                liveState?.pageTable
                  ? Object.entries(liveState.pageTable).map(([page, frame]) => `P${page} -> F${frame}`)
                  : []
              }
              emptyLabel="No mapped pages"
              color="text-cyan-300"
            />
            <DataBox
              title="RAM Frames"
              rows={
                liveState?.frames?.map((frame, idx) => `Frame ${idx}: ${frame === null ? "Empty" : `Page ${frame.page}`}`) ?? []
              }
              emptyLabel="No frame data"
              color="text-purple-300"
            />
          </section>

          <StepLog displayedSteps={visibleSteps} currentStepIndex={currentStepIndex} />
          {error && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        </div>

        <InputPanel
          form={form}
          onChange={handleChange}
          onStart={handleStart}
          onNext={handleNext}
          onReset={handleReset}
          disabledNext={isRunning || currentStepIndex + 1 >= steps.length}
          loading={loading}
        />
      </section>
    </main>
  );
}

function Stat({ label, value }) {
  const printable = value ?? "-";
  return (
    <MotionDiv
      whileHover={{ scale: 1.01 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
      className="rounded-lg border border-zinc-800 bg-zinc-900/80 p-3"
    >
      <div className="text-xs uppercase tracking-wide text-zinc-400">{label}</div>
      <AnimatePresence mode="wait">
        <MotionDiv
          key={`${label}-${String(printable)}`}
          initial={{ opacity: 0, scale: 0.96, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: -2 }}
          transition={{ duration: 0.28, ease: "easeInOut" }}
          className="mt-1 text-lg font-semibold text-zinc-100"
        >
          {printable}
        </MotionDiv>
      </AnimatePresence>
    </MotionDiv>
  );
}

function DataBox({ title, rows, emptyLabel, color }) {
  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
      <h3 className={`mb-2 text-sm font-semibold ${color}`}>{title}</h3>
      <div className="max-h-36 space-y-1 overflow-auto text-sm">
        {rows.length === 0 ? (
          <div className="text-zinc-500">{emptyLabel}</div>
        ) : (
          rows.map((row) => (
            <div key={row} className="rounded bg-zinc-950 px-2 py-1 text-zinc-300">
              {row}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
