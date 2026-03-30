const MAX_TLB_SIZE = 6;

function parsePositiveInt(value, name) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return num;
}

function cloneState(tlb, pageTable, frames) {
  return {
    tlb: tlb.map((entry) => ({ page: entry.page, frame: entry.frame })),
    pageTable: { ...pageTable },
    frames: frames.map((frame) => (frame ? { ...frame } : null)),
  };
}

function updateTlbLru(tlb, page, frame, now) {
  const existing = tlb.find((entry) => entry.page === page);
  if (existing) {
    existing.frame = frame;
    existing.lastUsed = now;
    return;
  }

  if (tlb.length < MAX_TLB_SIZE) {
    tlb.push({ page, frame, lastUsed: now });
    return;
  }

  let lruIndex = 0;
  for (let i = 1; i < tlb.length; i += 1) {
    if (tlb[i].lastUsed < tlb[lruIndex].lastUsed) lruIndex = i;
  }
  tlb[lruIndex] = { page, frame, lastUsed: now };
}

function removePageFromTlb(tlb, page) {
  const idx = tlb.findIndex((entry) => entry.page === page);
  if (idx !== -1) tlb.splice(idx, 1);
}

function buildSimulator(initialFramesCount) {
  const framesCount = parsePositiveInt(initialFramesCount, "frames");
  return {
    tlb: [],
    pageTable: {},
    frames: Array.from({ length: framesCount }, () => null),
    disk: new Set(),
    frameQueue: [],
    now: 0,
  };
}

function simulateTranslation(state, payload) {
  const logicalAddress = parsePositiveInt(payload.logicalAddress, "logicalAddress");
  const pageSize = parsePositiveInt(payload.pageSize, "pageSize");
  const framesCount = parsePositiveInt(payload.frames, "frames");

  // Keep simulator state coherent if frames count changes between runs.
  if (state.frames.length !== framesCount) {
    const reset = buildSimulator(framesCount);
    state.tlb = reset.tlb;
    state.pageTable = reset.pageTable;
    state.frames = reset.frames;
    state.disk = reset.disk;
    state.frameQueue = reset.frameQueue;
    state.now = reset.now;
  }

  const steps = [];
  const pageNumber = Math.floor(logicalAddress / pageSize);
  const offset = logicalAddress % pageSize;
  state.now += 1;

  steps.push({
    step: "Split Address",
    data: { pageNumber, offset },
    component: "CPU",
    state: cloneState(state.tlb, state.pageTable, state.frames),
  });

  let tlbHit = false;
  let pageFault = false;
  let frameNumber = -1;
  let pageTableFound = false;
  const tlbEntry = state.tlb.find((entry) => entry.page === pageNumber);

  steps.push({
    step: "TLB Lookup",
    result: tlbEntry ? "HIT" : "MISS",
    component: "TLB",
    state: cloneState(state.tlb, state.pageTable, state.frames),
  });

  if (tlbEntry) {
    tlbHit = true;
    frameNumber = tlbEntry.frame;
    state.now += 1;
    tlbEntry.lastUsed = state.now;
  } else {
    pageTableFound = Object.prototype.hasOwnProperty.call(state.pageTable, pageNumber);
    steps.push({
      step: "Page Table Lookup",
      result: pageTableFound ? "FOUND" : "NOT FOUND",
      component: "PageTable",
      state: cloneState(state.tlb, state.pageTable, state.frames),
    });

    if (pageTableFound) {
      frameNumber = state.pageTable[pageNumber];
      state.now += 1;
      updateTlbLru(state.tlb, pageNumber, frameNumber, state.now);
    } else {
      pageFault = true;
      state.disk.add(pageNumber);
      steps.push({
        step: "Page Fault",
        triggered: true,
        component: "Disk",
        state: cloneState(state.tlb, state.pageTable, state.frames),
      });

      let freeFrame = state.frames.findIndex((slot) => slot === null);
      if (freeFrame !== -1) {
        frameNumber = freeFrame;
        state.frames[frameNumber] = { page: pageNumber };
        state.pageTable[pageNumber] = frameNumber;
        state.frameQueue.push(frameNumber);
      } else {
        const victimFrame = state.frameQueue.shift();
        const victimPage = state.frames[victimFrame]?.page;
        if (victimPage !== undefined) {
          delete state.pageTable[victimPage];
          removePageFromTlb(state.tlb, victimPage);
          state.disk.add(victimPage);
        }
        frameNumber = victimFrame;
        state.frames[frameNumber] = { page: pageNumber };
        state.pageTable[pageNumber] = frameNumber;
        state.frameQueue.push(frameNumber);
      }

      state.disk.delete(pageNumber);
      steps.push({
        step: "Frame Allocation",
        frameNumber,
        component: "RAM",
        state: cloneState(state.tlb, state.pageTable, state.frames),
      });

      state.now += 1;
      updateTlbLru(state.tlb, pageNumber, frameNumber, state.now);
    }

    steps.push({
      step: "Update TLB",
      result: `PAGE ${pageNumber} -> FRAME ${frameNumber}`,
      component: "TLB",
      state: cloneState(state.tlb, state.pageTable, state.frames),
    });
  }

  const physicalAddress = frameNumber * pageSize + offset;
  steps.push({
    step: "Physical Address",
    value: physicalAddress,
    component: "RAM",
    state: cloneState(state.tlb, state.pageTable, state.frames),
  });

  return {
    steps,
    final: {
      pageNumber,
      offset,
      tlbHit,
      pageFault,
      frameNumber,
      physicalAddress,
      tlb: cloneState(state.tlb, state.pageTable, state.frames).tlb,
      pageTable: { ...state.pageTable },
      frames: state.frames.map((frame) => (frame ? frame.page : null)),
      disk: Array.from(state.disk),
    },
  };
}

module.exports = { buildSimulator, simulateTranslation };

