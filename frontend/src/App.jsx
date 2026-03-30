import { useMemo, useState } from "react";
import InputPanel from "./components/InputPanel";
import MemoryFlow from "./components/MemoryFlow";
import StepLog from "./components/StepLog";

const BACKEND_URL = "http://localhost:4000";

export default function App() {
  const [form, setForm] = useState({
    logicalAddress: 245,
    pageSize: 64,
    frames: 4,
  });
  const [steps, setSteps] = useState([]);
  const [displayedSteps, setDisplayedSteps] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [activeComponent, setActiveComponent] = useState("CPU");
  const [finalState, setFinalState] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ requests: 0, tlbHits: 0 });

  const currentStep = currentIndex >= 0 ? displayedSteps[currentIndex] : null;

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

      setSteps(data.steps ?? []);
      setDisplayedSteps([]);
      setCurrentIndex(-1);
      setActiveComponent("CPU");
      setFinalState(data.final ?? null);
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

  const handleNext = () => {
    if (currentIndex + 1 >= steps.length) return;
    const nextStep = steps[currentIndex + 1];
    setDisplayedSteps((prev) => [...prev, nextStep]);
    setCurrentIndex((prev) => prev + 1);
    setActiveComponent(nextStep.component || "CPU");
  };

  const handleReset = () => {
    setSteps([]);
    setDisplayedSteps([]);
    setCurrentIndex(-1);
    setActiveComponent("CPU");
    setFinalState(null);
    setError("");
  };

  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 py-6 text-zinc-200 md:px-8">
      <header className="mb-6">
        <h1 className="text-center text-3xl font-bold tracking-tight text-cyan-300 md:text-4xl">
          Virtual Memory &amp; TLB Simulator
        </h1>
      </header>

      <section className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <MemoryFlow activeComponent={activeComponent} currentStep={currentStep} />

          <section className="grid gap-4 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 md:grid-cols-2 xl:grid-cols-3">
            <Stat label="Page Number" value={finalState?.pageNumber ?? "-"} />
            <Stat label="Offset" value={finalState?.offset ?? "-"} />
            <Stat label="TLB Hit/Miss" value={finalState ? (finalState.tlbHit ? "Hit" : "Miss") : "-"} />
            <Stat label="Frame Number" value={finalState?.frameNumber ?? "-"} />
            <Stat label="Physical Address" value={finalState?.physicalAddress ?? "-"} />
            <Stat label="Page Fault" value={finalState ? String(finalState.pageFault) : "-"} />
            <Stat label="Hit Ratio" value={`${hitRatio.toFixed(1)}%`} />
          </section>

          <section className="grid gap-4 md:grid-cols-3">
            <DataBox
              title="TLB Contents"
              rows={finalState?.tlb?.map((entry) => `P${entry.page} -> F${entry.frame}`) ?? []}
              emptyLabel="TLB is empty"
              color="text-emerald-300"
            />
            <DataBox
              title="Page Table"
              rows={
                finalState?.pageTable
                  ? Object.entries(finalState.pageTable).map(([page, frame]) => `P${page} -> F${frame}`)
                  : []
              }
              emptyLabel="No mapped pages"
              color="text-cyan-300"
            />
            <DataBox
              title="RAM Frames"
              rows={finalState?.frames?.map((page, idx) => `Frame ${idx}: ${page === null ? "Empty" : `Page ${page}`}`) ?? []}
              emptyLabel="No frame data"
              color="text-purple-300"
            />
          </section>

          <StepLog displayedSteps={displayedSteps} currentIndex={currentIndex} />
          {error && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        </div>

        <InputPanel
          form={form}
          onChange={handleChange}
          onStart={handleStart}
          onNext={handleNext}
          onReset={handleReset}
          disabledNext={currentIndex + 1 >= steps.length}
          loading={loading}
        />
      </section>
    </main>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/80 p-3">
      <div className="text-xs uppercase tracking-wide text-zinc-400">{label}</div>
      <div className="mt-1 text-lg font-semibold text-zinc-100">{value}</div>
    </div>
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
