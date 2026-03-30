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
  let stepId = 1;
  const pushStep = (entry) => {
    steps.push({ id: stepId, ...entry });
    stepId += 1;
  };
  const pageNumber = Math.floor(logicalAddress / pageSize);
  const offset = logicalAddress % pageSize;
  state.now += 1;

  pushStep({
    title: "Split Logical Address",
    description: "Dividing logical address into page number and offset",
    data: { pageNumber, offset },
    highlight: "CPU",
    state: cloneState(state.tlb, state.pageTable, state.frames),
  });

  let tlbHit = false;
  let pageFault = false;
  let frameNumber = -1;
  let pageTableFound = false;
  const tlbEntry = state.tlb.find((entry) => entry.page === pageNumber);

  pushStep({
    title: "TLB Lookup",
    description: "Checking if page exists in TLB",
    result: tlbEntry ? "HIT" : "MISS",
    highlight: "TLB",
    state: cloneState(state.tlb, state.pageTable, state.frames),
  });

  pushStep({
    title: "Page Table Lookup",
    description: "Searching page in page table",
    result: tlbEntry ? "FOUND (SKIPPED: TLB HIT)" : "NOT FOUND",
    highlight: "PageTable",
    state: cloneState(state.tlb, state.pageTable, state.frames),
  });

  if (tlbEntry) {
    tlbHit = true;
    frameNumber = tlbEntry.frame;
    state.now += 1;
    tlbEntry.lastUsed = state.now;
    pageTableFound = true;
  } else {
    pageTableFound = Object.prototype.hasOwnProperty.call(state.pageTable, pageNumber);
    if (pageTableFound) {
      steps[2].result = "FOUND";
    }

    if (pageTableFound) {
      frameNumber = state.pageTable[pageNumber];
      state.now += 1;
      updateTlbLru(state.tlb, pageNumber, frameNumber, state.now);
    } else {
      pageFault = true;
      state.disk.add(pageNumber);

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

      state.now += 1;
      updateTlbLru(state.tlb, pageNumber, frameNumber, state.now);
    }
  }

  pushStep({
    title: "Page Fault",
    description: "Page not in memory, loading from disk",
    triggered: pageFault,
    highlight: "Disk",
    state: cloneState(state.tlb, state.pageTable, state.frames),
  });

  pushStep({
    title: "Frame Allocation",
    description: "Assigning frame in RAM",
    frameNumber,
    highlight: "RAM",
    state: cloneState(state.tlb, state.pageTable, state.frames),
  });

  const physicalAddress = frameNumber * pageSize + offset;
  pushStep({
    title: "Physical Address Calculation",
    description: "Combining frame and offset",
    physicalAddress,
    highlight: "CPU",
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

