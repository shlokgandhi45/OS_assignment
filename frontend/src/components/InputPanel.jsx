export default function InputPanel({
  form,
  onChange,
  onStart,
  onNext,
  onReset,
  disabledNext,
  loading,
}) {
  return (
    <aside className="rounded-2xl border border-cyan-500/30 bg-zinc-950/70 p-5 shadow-[0_0_25px_rgba(34,211,238,0.12)]">
      <h2 className="mb-4 text-lg font-semibold text-cyan-300">Simulation Input</h2>

      <div className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm text-zinc-300">Logical Address</span>
          <input
            name="logicalAddress"
            type="number"
            min="0"
            value={form.logicalAddress}
            onChange={onChange}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm text-zinc-300">Page Size</span>
          <input
            name="pageSize"
            type="number"
            min="1"
            value={form.pageSize}
            onChange={onChange}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm text-zinc-300">Frames</span>
          <input
            name="frames"
            type="number"
            min="1"
            value={form.frames}
            onChange={onChange}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 outline-none focus:border-cyan-400"
          />
        </label>
      </div>

      <div className="mt-6 grid gap-3">
        <button
          type="button"
          onClick={onStart}
          disabled={loading}
          className="rounded-lg bg-cyan-500 px-4 py-2 font-medium text-zinc-900 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Starting..." : "Start Simulation"}
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={disabledNext}
          className="rounded-lg bg-blue-500 px-4 py-2 font-medium text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next Step
        </button>
        <button
          type="button"
          onClick={onReset}
          className="rounded-lg border border-zinc-600 px-4 py-2 font-medium text-zinc-200 transition hover:border-zinc-400 hover:bg-zinc-900"
        >
          Reset
        </button>
      </div>
    </aside>
  );
}

