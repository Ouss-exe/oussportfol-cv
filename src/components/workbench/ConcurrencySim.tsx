import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';

type ScenarioMode = 'synchronized' | 'unsynchronized' | 'deadlock_swap';
type SpeedSetting = 'slow' | 'normal';
type ProcessRole = 'producer' | 'consumer';
type ProcessState = 'RUNNING' | 'READY' | 'BLOCKED';
type SemaphoreName = 'empty' | 'full' | 'mutex';
type ThreadId = 'P1' | 'P2' | 'C1' | 'C2';
type EventSeverity = 'info' | 'warning' | 'critical';

interface PseudocodeLine {
  pc: number;
  code: string;
  note: string;
}

interface BufferItem {
  id: number;
  label: string;
  producerId: ThreadId;
}

interface SemaphoreSnapshot {
  name: SemaphoreName;
  value: number;
  maxValue: number;
  waitingQueue: ThreadId[];
  holderId: ThreadId | null;
  disabled: boolean;
}

interface WorkerSnapshot {
  pid: ThreadId;
  role: ProcessRole;
  state: ProcessState;
  pc: number;
  pcLabel: string;
  inCriticalSection: boolean;
  holdingMutex: boolean;
  blockedOn: SemaphoreName | null;
  deadlocked: boolean;
  conflict: boolean;
  currentItem: BufferItem | null;
  cachedSlot: number | null;
  itemsProcessed: number;
}

interface SimEvent {
  step: number;
  actor: ThreadId | 'SYS';
  message: string;
  severity: EventSeverity;
}

interface SimSnapshot {
  step: number;
  scenario: ScenarioMode;
  buffer: Array<BufferItem | null>;
  inPtr: number;
  outPtr: number;
  lastTouchedSlot: number | null;
  lastSlotConflict: boolean;
  semaphores: Record<SemaphoreName, SemaphoreSnapshot>;
  workers: Record<ThreadId, WorkerSnapshot>;
  readyQueue: ThreadId[];
  activePid: ThreadId | null;
  totalProduced: number;
  totalConsumed: number;
  races: number;
  overwrites: number;
  underflows: number;
  deadlockDetected: boolean;
  alertMessage: string | null;
  events: SimEvent[];
}

interface MutableSem {
  name: SemaphoreName;
  value: number;
  maxValue: number;
  queue: ThreadId[];
  holderId: ThreadId | null;
  disabled: boolean;
}

interface MutableWorker {
  pid: ThreadId;
  role: ProcessRole;
  state: ProcessState;
  pc: number;
  inCriticalSection: boolean;
  holdingMutex: boolean;
  blockedOn: SemaphoreName | null;
  deadlocked: boolean;
  conflict: boolean;
  currentItem: BufferItem | null;
  cachedSlot: number | null;
  itemsProcessed: number;
  weight: number;
  currentWeight: number;
}

interface EngineState {
  step: number;
  scenario: ScenarioMode;
  buffer: Array<BufferItem | null>;
  inPtr: number;
  outPtr: number;
  lastTouchedSlot: number | null;
  lastSlotConflict: boolean;
  nextItemId: number;
  semaphores: Record<SemaphoreName, MutableSem>;
  workers: Record<ThreadId, MutableWorker>;
  readyQueue: ThreadId[];
  activePid: ThreadId | null;
  totalProduced: number;
  totalConsumed: number;
  races: number;
  overwrites: number;
  underflows: number;
  deadlockDetected: boolean;
  alertMessage: string | null;
  events: SimEvent[];
}

const BUFFER_CAPACITY = 4;
const MAX_STEPS = 72;
const WORKER_IDS: ThreadId[] = ['P1', 'P2', 'C1', 'C2'];

const SAFE_PRODUCER_CODE: PseudocodeLine[] = [
  { pc: 0, code: 'item = produce_item()', note: 'Generate a new item outside the critical section.' },
  { pc: 1, code: 'wait(empty)', note: 'Reserve an empty slot; block if empty == 0.' },
  { pc: 2, code: 'wait(mutex)', note: 'Acquire binary mutex; block if another thread holds it.' },
  { pc: 3, code: 'buffer[in] = item; in = (in+1)%4', note: 'CRITICAL SECTION: write item and advance `in`.' },
  { pc: 4, code: 'signal(mutex)', note: 'Release mutex and hand off to next FIFO waiter -> READY.' },
  { pc: 5, code: 'signal(full)', note: 'Increment `full` or wake a blocked consumer -> READY.' },
];

const SAFE_CONSUMER_CODE: PseudocodeLine[] = [
  { pc: 0, code: 'wait(full)', note: 'Reserve a filled slot; block if full == 0.' },
  { pc: 1, code: 'wait(mutex)', note: 'Acquire binary mutex; block if another thread holds it.' },
  { pc: 2, code: 'item = buffer[out]; out = (out+1)%4', note: 'CRITICAL SECTION: read item and advance `out`.' },
  { pc: 3, code: 'signal(mutex)', note: 'Release mutex and hand off to next FIFO waiter -> READY.' },
  { pc: 4, code: 'signal(empty)', note: 'Increment `empty` or wake a blocked producer -> READY.' },
  { pc: 5, code: 'consume_item(item)', note: 'Process retrieved item outside the critical section.' },
];

const UNSYNC_PRODUCER_CODE: PseudocodeLine[] = [
  { pc: 0, code: 'item = produce_item()', note: 'Generate a new data item locally.' },
  { pc: 1, code: '// wait(empty)  NO LOCK — UNSAFE!', note: 'Skipped: does not check whether the buffer is full.' },
  { pc: 2, code: 'slot = in   // NO wait(mutex)!', note: 'UNSAFE: enters CS unlocked and caches `in` pointer (race risk!).' },
  { pc: 3, code: 'buffer[slot] = item; in = (slot+1)%4', note: 'UNPROTECTED WRITE: stale `slot` overwrites unread items!' },
  { pc: 4, code: '// signal(mutex) NO LOCK', note: 'Skipped: no mutex lock was acquired.' },
  { pc: 5, code: '// signal(full)  NO LOCK', note: 'Skipped: consumers are not safely signaled.' },
];

const UNSYNC_CONSUMER_CODE: PseudocodeLine[] = [
  { pc: 0, code: '// wait(full)   NO LOCK — UNSAFE!', note: 'Skipped: does not check if buffer holds an item.' },
  { pc: 1, code: 'slot = out  // NO wait(mutex)!', note: 'UNSAFE: enters CS unlocked and caches `out` pointer (race risk!).' },
  { pc: 2, code: 'item = buffer[slot]; out = (slot+1)%4', note: 'UNPROTECTED READ: stale `slot` reads empty slot (underflow)!' },
  { pc: 3, code: '// signal(mutex) NO LOCK', note: 'Skipped: no mutex lock was acquired.' },
  { pc: 4, code: '// signal(empty) NO LOCK', note: 'Skipped: producers are not safely signaled.' },
  { pc: 5, code: 'consume_item(item)', note: 'Process retrieved item (or handle empty/corrupt read).' },
];

const DEADLOCK_PRODUCER_CODE: PseudocodeLine[] = [
  { pc: 0, code: 'item = produce_item()', note: 'Generate a new data item outside the critical section.' },
  { pc: 1, code: 'wait(mutex)   // SWAPPED — BUG!', note: 'BUG: acquires mutex BEFORE checking `empty`!' },
  { pc: 2, code: 'wait(empty)   // DEADLOCK TRAP!', note: 'Blocks on full buffer while STILL holding `mutex` -> circular wait!' },
  { pc: 3, code: 'buffer[in] = item; in = (in+1)%4', note: 'CRITICAL SECTION: write item and advance `in`.' },
  { pc: 4, code: 'signal(mutex)', note: 'Release mutex lock (unreachable once deadlocked).' },
  { pc: 5, code: 'signal(full)', note: 'Signal consumers that an item is ready.' },
];

const DEADLOCK_CONSUMER_CODE: PseudocodeLine[] = [
  { pc: 0, code: 'wait(full)', note: 'Reserve a filled slot; block if buffer is empty.' },
  { pc: 1, code: 'wait(mutex)', note: 'Blocks forever if a producer holds mutex while waiting on `empty`!' },
  { pc: 2, code: 'item = buffer[out]; out = (out+1)%4', note: 'CRITICAL SECTION: read item and advance `out`.' },
  { pc: 3, code: 'signal(mutex)', note: 'Release mutex lock.' },
  { pc: 4, code: 'signal(empty)', note: 'Free buffer slot — unreachable while blocked on mutex.' },
  { pc: 5, code: 'consume_item(item)', note: 'Process retrieved item outside the critical section.' },
];

function getPseudocode(role: ProcessRole, scenario: ScenarioMode): PseudocodeLine[] {
  if (scenario === 'unsynchronized') {
    return role === 'producer' ? UNSYNC_PRODUCER_CODE : UNSYNC_CONSUMER_CODE;
  }
  if (scenario === 'deadlock_swap') {
    return role === 'producer' ? DEADLOCK_PRODUCER_CODE : DEADLOCK_CONSUMER_CODE;
  }
  return role === 'producer' ? SAFE_PRODUCER_CODE : SAFE_CONSUMER_CODE;
}

function createInitialEngine(scenario: ScenarioMode): EngineState {
  const disabled = scenario === 'unsynchronized';
  const prodWeight = scenario === 'deadlock_swap' ? 8 : 1;
  const consWeight = 1;

  const makeWorker = (pid: ThreadId, role: ProcessRole): MutableWorker => ({
    pid,
    role,
    state: 'READY',
    pc: 0,
    inCriticalSection: false,
    holdingMutex: false,
    blockedOn: null,
    deadlocked: false,
    conflict: false,
    currentItem: null,
    cachedSlot: null,
    itemsProcessed: 0,
    weight: role === 'producer' ? prodWeight : consWeight,
    currentWeight: 0,
  });

  return {
    step: 0,
    scenario,
    buffer: Array<BufferItem | null>(BUFFER_CAPACITY).fill(null),
    inPtr: 0,
    outPtr: 0,
    lastTouchedSlot: null,
    lastSlotConflict: false,
    nextItemId: 1,
    semaphores: {
      empty: {
        name: 'empty',
        value: BUFFER_CAPACITY,
        maxValue: BUFFER_CAPACITY,
        queue: [],
        holderId: null,
        disabled,
      },
      full: {
        name: 'full',
        value: 0,
        maxValue: BUFFER_CAPACITY,
        queue: [],
        holderId: null,
        disabled,
      },
      mutex: {
        name: 'mutex',
        value: 1,
        maxValue: 1,
        queue: [],
        holderId: null,
        disabled,
      },
    },
    workers: {
      P1: makeWorker('P1', 'producer'),
      P2: makeWorker('P2', 'producer'),
      C1: makeWorker('C1', 'consumer'),
      C2: makeWorker('C2', 'consumer'),
    },
    readyQueue: ['P1', 'P2', 'C1', 'C2'],
    activePid: null,
    totalProduced: 0,
    totalConsumed: 0,
    races: 0,
    overwrites: 0,
    underflows: 0,
    deadlockDetected: false,
    alertMessage: null,
    events: [],
  };
}

function freezeSnapshot(eng: EngineState): SimSnapshot {
  const workersSnap = {} as Record<ThreadId, WorkerSnapshot>;
  for (const pid of WORKER_IDS) {
    const w = eng.workers[pid];
    const lines = getPseudocode(w.role, eng.scenario);
    const pcLabel = lines[Math.max(0, Math.min(w.pc, lines.length - 1))].code;
    workersSnap[pid] = {
      pid: w.pid,
      role: w.role,
      state: w.state,
      pc: w.pc,
      pcLabel,
      inCriticalSection: w.inCriticalSection,
      holdingMutex: w.holdingMutex,
      blockedOn: w.blockedOn,
      deadlocked: w.deadlocked,
      conflict: w.conflict,
      currentItem: w.currentItem ? { ...w.currentItem } : null,
      cachedSlot: w.cachedSlot,
      itemsProcessed: w.itemsProcessed,
    };
  }

  const semSnap = {} as Record<SemaphoreName, SemaphoreSnapshot>;
  for (const name of ['empty', 'full', 'mutex'] as const) {
    const s = eng.semaphores[name];
    semSnap[name] = {
      name: s.name,
      value: s.value,
      maxValue: s.maxValue,
      waitingQueue: [...s.queue],
      holderId: s.holderId,
      disabled: s.disabled,
    };
  }

  return {
    step: eng.step,
    scenario: eng.scenario,
    buffer: eng.buffer.map((slot) => (slot ? { ...slot } : null)),
    inPtr: eng.inPtr,
    outPtr: eng.outPtr,
    lastTouchedSlot: eng.lastTouchedSlot,
    lastSlotConflict: eng.lastSlotConflict,
    semaphores: semSnap,
    workers: workersSnap,
    readyQueue: [...eng.readyQueue],
    activePid: eng.activePid,
    totalProduced: eng.totalProduced,
    totalConsumed: eng.totalConsumed,
    races: eng.races,
    overwrites: eng.overwrites,
    underflows: eng.underflows,
    deadlockDetected: eng.deadlockDetected,
    alertMessage: eng.alertMessage,
    events: [...eng.events],
  };
}

function pushEvent(
  eng: EngineState,
  actor: ThreadId | 'SYS',
  message: string,
  severity: EventSeverity = 'info'
): void {
  eng.events.push({ step: eng.step, actor, message, severity });
}

function wakeWaiter(eng: EngineState, semName: SemaphoreName, wokenPid: ThreadId): void {
  const woken = eng.workers[wokenPid];
  woken.state = 'READY';
  woken.blockedOn = null;
  woken.pc = (woken.pc + 1) % 6;
  if (semName === 'mutex') {
    woken.holdingMutex = true;
    woken.inCriticalSection = true;
  }
  if (!eng.readyQueue.includes(wokenPid)) {
    eng.readyQueue.push(wokenPid);
  }
}

function semWait(eng: EngineState, semName: SemaphoreName, pid: ThreadId): boolean {
  const sem = eng.semaphores[semName];
  if (sem.value > 0) {
    sem.value -= 1;
    if (semName === 'mutex') {
      sem.holderId = pid;
    }
    return true;
  }
  if (!sem.queue.includes(pid)) {
    sem.queue.push(pid);
  }
  return false;
}

function semSignal(eng: EngineState, semName: SemaphoreName): ThreadId | null {
  const sem = eng.semaphores[semName];
  if (sem.queue.length > 0) {
    const wokenPid = sem.queue.shift() ?? null;
    if (semName === 'mutex') {
      sem.value = 0;
      sem.holderId = wokenPid;
    }
    if (wokenPid) {
      wakeWaiter(eng, semName, wokenPid);
    }
    return wokenPid;
  }
  if (sem.value < sem.maxValue) {
    sem.value += 1;
  }
  if (semName === 'mutex') {
    sem.holderId = null;
  }
  return null;
}

function pickNextThread(eng: EngineState): ThreadId | null {
  if (eng.readyQueue.length === 0) return null;

  // Smooth Weighted Round-Robin (SWRR) in deadlock_swap so buffer reliably fills,
  // strict FIFO round-robin in synchronized & unsynchronized scenarios.
  if (eng.scenario === 'deadlock_swap') {
    let totalWeight = 0;
    let bestPid: ThreadId = eng.readyQueue[0];
    let bestScore = -Infinity;

    for (const pid of eng.readyQueue) {
      const w = eng.workers[pid];
      w.currentWeight += w.weight;
      totalWeight += w.weight;
      if (w.currentWeight > bestScore) {
        bestScore = w.currentWeight;
        bestPid = pid;
      }
    }
    eng.workers[bestPid].currentWeight -= totalWeight;
    eng.readyQueue = eng.readyQueue.filter((id) => id !== bestPid);
    return bestPid;
  }

  return eng.readyQueue.shift() ?? null;
}

function checkDeadlock(eng: EngineState): void {
  if (eng.scenario === 'unsynchronized' || eng.deadlockDetected) return;
  const anyRunnable = WORKER_IDS.some((pid) => eng.workers[pid].state !== 'BLOCKED');
  if (anyRunnable) return;

  const holder = eng.semaphores.mutex.holderId;
  const holderWorker = holder ? eng.workers[holder] : null;
  if (holderWorker && holderWorker.blockedOn === 'empty') {
    eng.deadlockDetected = true;
    for (const pid of WORKER_IDS) {
      eng.workers[pid].deadlocked = true;
    }
    const mutexWaiters = eng.semaphores.mutex.queue.join(', ');
    eng.alertMessage =
      `Coffman Circular Wait Deadlock: ${holder} holds mutex while blocked on empty=0; ` +
      `[${mutexWaiters}] wait on mutex and can never execute signal(empty).`;
    pushEvent(eng, 'SYS', eng.alertMessage, 'critical');
  }
}

function stepEngineOnce(eng: EngineState): boolean {
  if (eng.deadlockDetected || eng.step >= MAX_STEPS) {
    return false;
  }

  // Demote previous RUNNING worker back to READY if not blocked
  for (const pid of WORKER_IDS) {
    if (eng.workers[pid].state === 'RUNNING') {
      eng.workers[pid].state = 'READY';
    }
    eng.workers[pid].conflict = false;
  }

  eng.lastTouchedSlot = null;
  eng.lastSlotConflict = false;

  const nextPid = pickNextThread(eng);
  if (!nextPid) {
    checkDeadlock(eng);
    return false;
  }

  eng.step += 1;
  eng.activePid = nextPid;
  const w = eng.workers[nextPid];
  w.state = 'RUNNING';

  let blockedNow = false;

  if (eng.scenario === 'unsynchronized') {
    // Unsynchronized Producer / Consumer with split slot caching
    if (w.role === 'producer') {
      switch (w.pc) {
        case 0: {
          const item: BufferItem = {
            id: eng.nextItemId,
            label: `I${String(eng.nextItemId).padStart(2, '0')}`,
            producerId: w.pid,
          };
          eng.nextItemId += 1;
          w.currentItem = item;
          pushEvent(eng, w.pid, `produce_item() -> ${item.label}`);
          w.pc = 1;
          break;
        }
        case 1: {
          pushEvent(eng, w.pid, 'skipped wait(empty) — NO LOCK (overflow risk)', 'warning');
          w.pc = 2;
          break;
        }
        case 2: {
          w.cachedSlot = eng.inPtr;
          w.inCriticalSection = true;
          const othersInCs = WORKER_IDS.filter(
            (id) => id !== w.pid && eng.workers[id].inCriticalSection
          );
          if (othersInCs.length > 0) {
            eng.races += 1;
            w.conflict = true;
            othersInCs.forEach((id) => {
              eng.workers[id].conflict = true;
            });
            eng.alertMessage = `Unsynchronized CS collision: ${w.pid} cached slot=${w.cachedSlot} while ${othersInCs.join(', ')} already inside CS!`;
            pushEvent(eng, w.pid, `slot = in (${w.cachedSlot}) [RACE: concurrent CS with ${othersInCs.join(', ')}]`, 'critical');
          } else {
            pushEvent(eng, w.pid, `slot = in (${w.cachedSlot}) — entered CS without mutex`, 'warning');
          }
          w.pc = 3;
          break;
        }
        case 3: {
          const slot = w.cachedSlot ?? eng.inPtr;
          const item = w.currentItem ?? {
            id: eng.nextItemId++,
            label: `I${String(eng.nextItemId).padStart(2, '0')}`,
            producerId: w.pid,
          };
          const existing = eng.buffer[slot];
          eng.lastTouchedSlot = slot;
          if (existing !== null) {
            eng.overwrites += 1;
            eng.races += 1;
            eng.lastSlotConflict = true;
            w.conflict = true;
            eng.alertMessage = `Lost-Update Overwrite: ${w.pid} wrote ${item.label} -> buffer[${slot}], clobbering unread ${existing.label}!`;
            pushEvent(
              eng,
              w.pid,
              `buffer[${slot}] = ${item.label} [OVERWROTE ${existing.label} · LOST UPDATE]`,
              'critical'
            );
          } else {
            pushEvent(eng, w.pid, `buffer[${slot}] = ${item.label}; in = ${(slot + 1) % BUFFER_CAPACITY}`);
          }
          eng.buffer[slot] = item;
          eng.inPtr = (slot + 1) % BUFFER_CAPACITY;
          eng.totalProduced += 1;
          w.itemsProcessed += 1;
          w.currentItem = null;
          w.cachedSlot = null;
          w.inCriticalSection = false;
          w.pc = 4;
          break;
        }
        case 4: {
          pushEvent(eng, w.pid, 'skipped signal(mutex) — no lock held');
          w.pc = 5;
          break;
        }
        case 5: {
          pushEvent(eng, w.pid, 'skipped signal(full) — consumers unsignaled');
          w.pc = 0;
          break;
        }
      }
    } else {
      switch (w.pc) {
        case 0: {
          pushEvent(eng, w.pid, 'skipped wait(full) — NO LOCK (underflow risk)', 'warning');
          w.pc = 1;
          break;
        }
        case 1: {
          w.cachedSlot = eng.outPtr;
          w.inCriticalSection = true;
          const othersInCs = WORKER_IDS.filter(
            (id) => id !== w.pid && eng.workers[id].inCriticalSection
          );
          if (othersInCs.length > 0) {
            eng.races += 1;
            w.conflict = true;
            othersInCs.forEach((id) => {
              eng.workers[id].conflict = true;
            });
            eng.alertMessage = `Unsynchronized CS collision: ${w.pid} cached slot=${w.cachedSlot} while ${othersInCs.join(', ')} already inside CS!`;
            pushEvent(eng, w.pid, `slot = out (${w.cachedSlot}) [RACE: concurrent CS with ${othersInCs.join(', ')}]`, 'critical');
          } else {
            pushEvent(eng, w.pid, `slot = out (${w.cachedSlot}) — entered CS without mutex`, 'warning');
          }
          w.pc = 2;
          break;
        }
        case 2: {
          const slot = w.cachedSlot ?? eng.outPtr;
          const item = eng.buffer[slot];
          eng.lastTouchedSlot = slot;
          if (item === null) {
            eng.underflows += 1;
            eng.lastSlotConflict = true;
            w.conflict = true;
            eng.alertMessage = `Buffer Underflow: ${w.pid} read empty buffer[${slot}] without wait(full)!`;
            pushEvent(eng, w.pid, `read buffer[${slot}] -> NULL [UNDERFLOW]`, 'critical');
            w.currentItem = null;
          } else {
            eng.buffer[slot] = null;
            w.currentItem = item;
            eng.totalConsumed += 1;
            w.itemsProcessed += 1;
            pushEvent(eng, w.pid, `item = buffer[${slot}] (${item.label}); out = ${(slot + 1) % BUFFER_CAPACITY}`);
          }
          eng.outPtr = (slot + 1) % BUFFER_CAPACITY;
          w.cachedSlot = null;
          w.inCriticalSection = false;
          w.pc = 3;
          break;
        }
        case 3: {
          pushEvent(eng, w.pid, 'skipped signal(mutex) — no lock held');
          w.pc = 4;
          break;
        }
        case 4: {
          pushEvent(eng, w.pid, 'skipped signal(empty) — producers unsignaled');
          w.pc = 5;
          break;
        }
        case 5: {
          const label = w.currentItem ? w.currentItem.label : 'NULL';
          pushEvent(eng, w.pid, `consume_item(${label})`);
          w.currentItem = null;
          w.pc = 0;
          break;
        }
      }
    }
  } else if (eng.scenario === 'deadlock_swap') {
    // Swapped wait(mutex) before wait(empty) on Producers
    if (w.role === 'producer') {
      switch (w.pc) {
        case 0: {
          const item: BufferItem = {
            id: eng.nextItemId,
            label: `I${String(eng.nextItemId).padStart(2, '0')}`,
            producerId: w.pid,
          };
          eng.nextItemId += 1;
          w.currentItem = item;
          pushEvent(eng, w.pid, `produce_item() -> ${item.label}`);
          w.pc = 1;
          break;
        }
        case 1: {
          if (semWait(eng, 'mutex', w.pid)) {
            w.holdingMutex = true;
            w.inCriticalSection = true;
            pushEvent(eng, w.pid, 'wait(mutex) ACQUIRED BEFORE wait(empty) [SWAPPED ORDER]', 'warning');
            w.pc = 2;
          } else {
            w.state = 'BLOCKED';
            w.blockedOn = 'mutex';
            blockedNow = true;
            pushEvent(eng, w.pid, `wait(mutex) -> BLOCKED (held by ${eng.semaphores.mutex.holderId})`, 'warning');
          }
          break;
        }
        case 2: {
          if (semWait(eng, 'empty', w.pid)) {
            pushEvent(eng, w.pid, `wait(empty) -> acquired (empty=${eng.semaphores.empty.value})`);
            w.pc = 3;
          } else {
            w.state = 'BLOCKED';
            w.blockedOn = 'empty';
            blockedNow = true;
            pushEvent(eng, w.pid, 'wait(empty) -> BLOCKED on empty=0 WHILE HOLDING MUTEX!', 'critical');
          }
          break;
        }
        case 3: {
          const slot = eng.inPtr;
          const item = w.currentItem!;
          eng.buffer[slot] = item;
          eng.lastTouchedSlot = slot;
          eng.inPtr = (slot + 1) % BUFFER_CAPACITY;
          eng.totalProduced += 1;
          w.itemsProcessed += 1;
          w.currentItem = null;
          pushEvent(eng, w.pid, `CS: buffer[${slot}] = ${item.label}; in = ${eng.inPtr}`);
          w.pc = 4;
          break;
        }
        case 4: {
          w.holdingMutex = false;
          w.inCriticalSection = false;
          const woken = semSignal(eng, 'mutex');
          pushEvent(
            eng,
            w.pid,
            woken ? `signal(mutex) -> handed lock to ${woken} (READY)` : 'signal(mutex) -> mutex=1'
          );
          w.pc = 5;
          break;
        }
        case 5: {
          const woken = semSignal(eng, 'full');
          pushEvent(
            eng,
            w.pid,
            woken ? `signal(full) -> woke ${woken} (READY)` : `signal(full) -> full=${eng.semaphores.full.value}`
          );
          w.pc = 0;
          break;
        }
      }
    } else {
      switch (w.pc) {
        case 0: {
          if (semWait(eng, 'full', w.pid)) {
            pushEvent(eng, w.pid, `wait(full) -> acquired (full=${eng.semaphores.full.value})`);
            w.pc = 1;
          } else {
            w.state = 'BLOCKED';
            w.blockedOn = 'full';
            blockedNow = true;
            pushEvent(eng, w.pid, 'wait(full) -> BLOCKED (buffer empty)', 'warning');
          }
          break;
        }
        case 1: {
          if (semWait(eng, 'mutex', w.pid)) {
            w.holdingMutex = true;
            w.inCriticalSection = true;
            pushEvent(eng, w.pid, 'wait(mutex) -> LOCK acquired');
            w.pc = 2;
          } else {
            w.state = 'BLOCKED';
            w.blockedOn = 'mutex';
            blockedNow = true;
            pushEvent(eng, w.pid, `wait(mutex) -> BLOCKED (held by ${eng.semaphores.mutex.holderId})`, 'warning');
          }
          break;
        }
        case 2: {
          const slot = eng.outPtr;
          const item = eng.buffer[slot];
          eng.buffer[slot] = null;
          eng.lastTouchedSlot = slot;
          eng.outPtr = (slot + 1) % BUFFER_CAPACITY;
          w.currentItem = item;
          eng.totalConsumed += 1;
          w.itemsProcessed += 1;
          pushEvent(eng, w.pid, `CS: item = buffer[${slot}] (${item?.label ?? '?'}); out = ${eng.outPtr}`);
          w.pc = 3;
          break;
        }
        case 3: {
          w.holdingMutex = false;
          w.inCriticalSection = false;
          const woken = semSignal(eng, 'mutex');
          pushEvent(
            eng,
            w.pid,
            woken ? `signal(mutex) -> handed lock to ${woken} (READY)` : 'signal(mutex) -> mutex=1'
          );
          w.pc = 4;
          break;
        }
        case 4: {
          const woken = semSignal(eng, 'empty');
          pushEvent(
            eng,
            w.pid,
            woken ? `signal(empty) -> woke ${woken} (READY)` : `signal(empty) -> empty=${eng.semaphores.empty.value}`
          );
          w.pc = 5;
          break;
        }
        case 5: {
          pushEvent(eng, w.pid, `consume_item(${w.currentItem?.label ?? '?'})`);
          w.currentItem = null;
          w.pc = 0;
          break;
        }
      }
    }
  } else {
    // Synchronized textbook Producer–Consumer
    if (w.role === 'producer') {
      switch (w.pc) {
        case 0: {
          const item: BufferItem = {
            id: eng.nextItemId,
            label: `I${String(eng.nextItemId).padStart(2, '0')}`,
            producerId: w.pid,
          };
          eng.nextItemId += 1;
          w.currentItem = item;
          pushEvent(eng, w.pid, `produce_item() -> ${item.label}`);
          w.pc = 1;
          break;
        }
        case 1: {
          if (semWait(eng, 'empty', w.pid)) {
            pushEvent(eng, w.pid, `wait(empty) -> acquired (empty=${eng.semaphores.empty.value})`);
            w.pc = 2;
          } else {
            w.state = 'BLOCKED';
            w.blockedOn = 'empty';
            blockedNow = true;
            pushEvent(eng, w.pid, 'wait(empty) -> BLOCKED (buffer full)', 'warning');
          }
          break;
        }
        case 2: {
          if (semWait(eng, 'mutex', w.pid)) {
            w.holdingMutex = true;
            w.inCriticalSection = true;
            pushEvent(eng, w.pid, 'wait(mutex) -> LOCK acquired (IN CS)');
            w.pc = 3;
          } else {
            w.state = 'BLOCKED';
            w.blockedOn = 'mutex';
            blockedNow = true;
            pushEvent(eng, w.pid, `wait(mutex) -> BLOCKED (held by ${eng.semaphores.mutex.holderId})`, 'warning');
          }
          break;
        }
        case 3: {
          const slot = eng.inPtr;
          const item = w.currentItem!;
          eng.buffer[slot] = item;
          eng.lastTouchedSlot = slot;
          eng.inPtr = (slot + 1) % BUFFER_CAPACITY;
          eng.totalProduced += 1;
          w.itemsProcessed += 1;
          w.currentItem = null;
          pushEvent(eng, w.pid, `CS: buffer[${slot}] = ${item.label}; in = ${eng.inPtr}`);
          w.pc = 4;
          break;
        }
        case 4: {
          w.holdingMutex = false;
          w.inCriticalSection = false;
          const woken = semSignal(eng, 'mutex');
          pushEvent(
            eng,
            w.pid,
            woken ? `signal(mutex) -> handed lock to ${woken} (READY)` : 'signal(mutex) -> mutex=1'
          );
          w.pc = 5;
          break;
        }
        case 5: {
          const woken = semSignal(eng, 'full');
          pushEvent(
            eng,
            w.pid,
            woken ? `signal(full) -> woke ${woken} (READY)` : `signal(full) -> full=${eng.semaphores.full.value}`
          );
          w.pc = 0;
          break;
        }
      }
    } else {
      switch (w.pc) {
        case 0: {
          if (semWait(eng, 'full', w.pid)) {
            pushEvent(eng, w.pid, `wait(full) -> acquired (full=${eng.semaphores.full.value})`);
            w.pc = 1;
          } else {
            w.state = 'BLOCKED';
            w.blockedOn = 'full';
            blockedNow = true;
            pushEvent(eng, w.pid, 'wait(full) -> BLOCKED (buffer empty)', 'warning');
          }
          break;
        }
        case 1: {
          if (semWait(eng, 'mutex', w.pid)) {
            w.holdingMutex = true;
            w.inCriticalSection = true;
            pushEvent(eng, w.pid, 'wait(mutex) -> LOCK acquired (IN CS)');
            w.pc = 2;
          } else {
            w.state = 'BLOCKED';
            w.blockedOn = 'mutex';
            blockedNow = true;
            pushEvent(eng, w.pid, `wait(mutex) -> BLOCKED (held by ${eng.semaphores.mutex.holderId})`, 'warning');
          }
          break;
        }
        case 2: {
          const slot = eng.outPtr;
          const item = eng.buffer[slot];
          eng.buffer[slot] = null;
          eng.lastTouchedSlot = slot;
          eng.outPtr = (slot + 1) % BUFFER_CAPACITY;
          w.currentItem = item;
          eng.totalConsumed += 1;
          w.itemsProcessed += 1;
          pushEvent(eng, w.pid, `CS: item = buffer[${slot}] (${item?.label ?? '?'}); out = ${eng.outPtr}`);
          w.pc = 3;
          break;
        }
        case 3: {
          w.holdingMutex = false;
          w.inCriticalSection = false;
          const woken = semSignal(eng, 'mutex');
          pushEvent(
            eng,
            w.pid,
            woken ? `signal(mutex) -> handed lock to ${woken} (READY)` : 'signal(mutex) -> mutex=1'
          );
          w.pc = 4;
          break;
        }
        case 4: {
          const woken = semSignal(eng, 'empty');
          pushEvent(
            eng,
            w.pid,
            woken ? `signal(empty) -> woke ${woken} (READY)` : `signal(empty) -> empty=${eng.semaphores.empty.value}`
          );
          w.pc = 5;
          break;
        }
        case 5: {
          pushEvent(eng, w.pid, `consume_item(${w.currentItem?.label ?? '?'})`);
          w.currentItem = null;
          w.pc = 0;
          break;
        }
      }
    }
  }

  if (!blockedNow) {
    eng.readyQueue.push(w.pid);
  }

  checkDeadlock(eng);
  return true;
}

function buildScenarioTimeline(scenario: ScenarioMode): SimSnapshot[] {
  const eng = createInitialEngine(scenario);
  const snapshots: SimSnapshot[] = [freezeSnapshot(eng)];
  while (eng.step < MAX_STEPS && !eng.deadlockDetected) {
    const progressed = stepEngineOnce(eng);
    if (!progressed) break;
    snapshots.push(freezeSnapshot(eng));
  }
  return snapshots;
}

export function ConcurrencySim(): JSX.Element {
  const [scenario, setScenario] = useState<ScenarioMode>('synchronized');
  const [cursor, setCursor] = useState<number>(0);
  const [maxExplored, setMaxExplored] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<SpeedSetting>('normal');
  const [inspectedPid, setInspectedPid] = useState<ThreadId | null>(null);
  const traceListRef = useRef<HTMLOListElement | null>(null);

  // Precompute deterministic frozen SimSnapshot timeline for O(1) seek/rewind
  const timeline = useMemo(() => buildScenarioTimeline(scenario), [scenario]);
  const maxStep = timeline.length - 1;
  const snap = timeline[Math.min(cursor, maxStep)];

  const occupancy = snap.buffer.filter((item) => item !== null).length;
  const csHolders = WORKER_IDS.filter((pid) => snap.workers[pid].inCriticalSection);
  const occValid = occupancy >= 0 && occupancy <= BUFFER_CAPACITY;
  const csValid = csHolders.length <= 1;
  const balanceValid = snap.totalProduced - snap.totalConsumed === occupancy;
  const isAtEnd = cursor >= maxStep;

  useEffect(() => {
    if (!isPlaying) return;
    if (cursor >= maxStep) {
      setIsPlaying(false);
      return;
    }
    const intervalMs = speed === 'slow' ? 880 : 380;
    const timer = window.setTimeout(() => {
      setCursor((prev) => {
        const next = Math.min(prev + 1, maxStep);
        setMaxExplored((hi) => Math.max(hi, next));
        if (next >= maxStep) {
          setIsPlaying(false);
        }
        return next;
      });
    }, intervalMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, cursor, maxStep, speed]);

  useEffect(() => {
    const el = traceListRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [snap.events.length]);

  const handleScenarioChange = (next: ScenarioMode): void => {
    setScenario(next);
    setCursor(0);
    setMaxExplored(0);
    setIsPlaying(false);
    setInspectedPid(null);
  };

  const handlePlayToggle = (): void => {
    if (isAtEnd) {
      setCursor(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  const handleStepForward = (): void => {
    setIsPlaying(false);
    setCursor((prev) => {
      const next = Math.min(prev + 1, maxStep);
      setMaxExplored((hi) => Math.max(hi, next));
      return next;
    });
  };

  const handleStepBack = (): void => {
    setIsPlaying(false);
    setCursor((prev) => Math.max(0, prev - 1));
  };

  const handleReset = (): void => {
    setIsPlaying(false);
    setCursor(0);
    setMaxExplored(0);
  };

  const handleSeek = (targetStep: number): void => {
    setIsPlaying(false);
    const clamped = Math.max(0, Math.min(targetStep, maxStep));
    setCursor(clamped);
    setMaxExplored((hi) => Math.max(hi, clamped));
  };

  const activeInspectorPid: ThreadId = inspectedPid ?? snap.activePid ?? 'P1';
  const inspectedWorker = snap.workers[activeInspectorPid];
  const inspectedCode = getPseudocode(inspectedWorker.role, scenario);
  const currentCodeLine = inspectedCode[inspectedWorker.pc] ?? inspectedCode[0];

  const isRewound = cursor < maxExplored;

  return (
    <div>
      <div className="wb-honesty-banner" role="note">
        <span className="wb-honesty-badge">osconcurrency Aligned</span>
        <span>
          Interactive browser simulation aligned with the verified Bounded-Buffer
          Producer&ndash;Consumer model in <code>osconcurrency</code> (Python + PySide6
          desktop studio).
        </span>
      </div>

      {/* Toolbar: 3 Scenarios + Time-Travel Controls */}
      <div className="wb-conc-toolbar">
        <div className="wb-segmented" role="group" aria-label="Concurrency scenario">
          <button
            type="button"
            className="wb-seg-btn wb-seg-btn--teal"
            aria-pressed={scenario === 'synchronized'}
            onClick={() => handleScenarioChange('synchronized')}
          >
            Synchronized
          </button>
          <button
            type="button"
            className="wb-seg-btn wb-seg-btn--orange"
            aria-pressed={scenario === 'unsynchronized'}
            onClick={() => handleScenarioChange('unsynchronized')}
          >
            Unsynchronized
          </button>
          <button
            type="button"
            className="wb-seg-btn wb-seg-btn--orange"
            aria-pressed={scenario === 'deadlock_swap'}
            onClick={() => handleScenarioChange('deadlock_swap')}
          >
            Deadlock Demo
          </button>
        </div>

        <div className="wb-conc-controls">
          <button
            type="button"
            className="wb-btn wb-btn--primary"
            onClick={handlePlayToggle}
          >
            {isPlaying ? 'Pause' : isAtEnd ? 'Replay' : 'Play'}
          </button>
          <button
            type="button"
            className="wb-btn"
            onClick={handleStepBack}
            disabled={cursor === 0}
            title="Time-travel rewind one snapshot"
          >
            &larr; Step Back
          </button>
          <button
            type="button"
            className="wb-btn"
            onClick={handleStepForward}
            disabled={isAtEnd}
          >
            Step Forward &rarr;
          </button>
          <button type="button" className="wb-btn" onClick={handleReset}>
            Reset
          </button>
          <div className="wb-segmented" role="group" aria-label="Playback speed">
            <button
              type="button"
              className="wb-seg-btn wb-seg-btn--blue"
              aria-pressed={speed === 'slow'}
              onClick={() => setSpeed('slow')}
            >
              Slow
            </button>
            <button
              type="button"
              className="wb-seg-btn wb-seg-btn--blue"
              aria-pressed={speed === 'normal'}
              onClick={() => setSpeed('normal')}
            >
              Normal
            </button>
          </div>
        </div>
      </div>

      {/* Time-Travel History Scrubber */}
      <div className="wb-pc-scrubber">
        <div className="wb-pc-scrubber-top">
          <label htmlFor="wb-history-scrubber" className="wb-mono-label">
            Time-Travel Snapshot History
          </label>
          <div className="wb-pc-scrubber-meta">
            {isRewound && <span className="wb-pc-rewind-pill">REWIND VIEW</span>}
            <span className="wb-mono-label">
              STEP {cursor} / {maxStep}
            </span>
          </div>
        </div>
        <input
          id="wb-history-scrubber"
          type="range"
          className="wb-range"
          min={0}
          max={maxStep}
          value={cursor}
          aria-label="Time-travel history step scrubber"
          onChange={(e) => handleSeek(Number(e.target.value))}
        />
      </div>

      {/* Main Two-Column Instrumentation Stage */}
      <div className="wb-pc-grid">
        <div className="wb-conc-stage">
          {/* Circular Ring Buffer */}
          <div className="wb-mem-panel" aria-live="polite">
            <div className="wb-mem-top">
              <div>
                <div className="wb-mono-label">
                  Circular Ring Buffer &middot; N = {BUFFER_CAPACITY}
                </div>
                <div className="wb-pc-ptr-summary">
                  <span>
                    in = <strong>{snap.inPtr}</strong>
                  </span>
                  <span>
                    out = <strong>{snap.outPtr}</strong>
                  </span>
                  <span>
                    occ = <strong>{occupancy}/{BUFFER_CAPACITY}</strong>
                  </span>
                </div>
              </div>
              <div className="wb-pc-ready-line">
                <span className="wb-mono-label">Ready Queue:</span>
                <span className="wb-pc-ready-val">
                  {snap.readyQueue.length > 0 ? snap.readyQueue.join(' → ') : 'empty'}
                </span>
              </div>
            </div>

            <div className="wb-pc-ring" role="list" aria-label="Circular buffer slots">
              {snap.buffer.map((item, idx) => {
                const hasIn = snap.inPtr === idx;
                const hasOut = snap.outPtr === idx;
                const isConflict = snap.lastTouchedSlot === idx && snap.lastSlotConflict;
                const isTouched = snap.lastTouchedSlot === idx && !snap.lastSlotConflict;
                return (
                  <div
                    key={idx}
                    role="listitem"
                    className={`wb-pc-slot ${item ? 'wb-pc-slot--filled' : ''} ${
                      isConflict
                        ? 'wb-pc-slot--conflict'
                        : isTouched
                          ? 'wb-pc-slot--touched'
                          : ''
                    }`}
                  >
                    <div className="wb-pc-slot-head">
                      <span className="wb-pc-slot-idx">[{idx}]</span>
                      <div className="wb-pc-slot-ptrs">
                        {hasIn && <span className="wb-pc-ptr wb-pc-ptr--in">in</span>}
                        {hasOut && <span className="wb-pc-ptr wb-pc-ptr--out">out</span>}
                      </div>
                    </div>
                    <div className="wb-pc-slot-body">
                      {item ? (
                        <>
                          <span className="wb-pc-item-chip">{item.label}</span>
                          <span className="wb-pc-item-src">by {item.producerId}</span>
                        </>
                      ) : (
                        <span className="wb-pc-slot-empty">EMPTY</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Invariant Verification Strip */}
            <div className="wb-pc-invariants" aria-label="Live OS safety invariants">
              <span
                className={`wb-pc-inv ${
                  occValid ? 'wb-pc-inv--ok' : 'wb-pc-inv--bad'
                }`}
              >
                0 &le; occ ({occupancy}) &le; {BUFFER_CAPACITY}
              </span>
              <span
                className={`wb-pc-inv ${
                  csValid ? 'wb-pc-inv--ok' : 'wb-pc-inv--bad'
                }`}
              >
                |CS| = {csHolders.length} {csValid ? '≤ 1' : '> 1 RACE'}
              </span>
              <span
                className={`wb-pc-inv ${
                  balanceValid ? 'wb-pc-inv--ok' : 'wb-pc-inv--bad'
                }`}
              >
                prod({snap.totalProduced}) &minus; cons({snap.totalConsumed}) {balanceValid ? '==' : '!='} occ({occupancy})
              </span>
            </div>
          </div>

          {/* Semaphores & FIFO Wait Queues */}
          <div className="wb-pc-sems" aria-label="Semaphores and FIFO wait queues">
            {(['empty', 'full', 'mutex'] as const).map((semName) => {
              const s = snap.semaphores[semName];
              const isHeld = semName === 'mutex' && s.holderId !== null;
              return (
                <div
                  key={semName}
                  className={`wb-pc-sem-card ${
                    s.disabled
                      ? 'wb-pc-sem-card--off'
                      : isHeld
                        ? 'wb-pc-sem-card--held'
                        : ''
                  }`}
                >
                  <div className="wb-pc-sem-top">
                    <span className="wb-pc-sem-name">{semName}</span>
                    <span className="wb-pc-sem-val">
                      {s.disabled ? '-- / OFF' : `${s.value} / ${s.maxValue}`}
                    </span>
                  </div>
                  {semName === 'mutex' && (
                    <div className="wb-pc-sem-meta">
                      holder:{' '}
                      <strong>
                        {s.disabled ? 'DISABLED' : s.holderId ?? 'FREE'}
                      </strong>
                    </div>
                  )}
                  <div className="wb-pc-sem-queue">
                    FIFO:{' '}
                    {s.disabled
                      ? 'bypassed'
                      : s.waitingQueue.length > 0
                        ? `[${s.waitingQueue.join(', ')}]`
                        : '[]'}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 4 Worker Threads (P1, P2, C1, C2) */}
          <div className="wb-workers-grid" aria-label="Producer and consumer threads">
            {WORKER_IDS.map((pid) => {
              const w = snap.workers[pid];
              const isSelected = activeInspectorPid === pid;
              const stateClass = w.deadlocked
                ? 'wb-pc-state--deadlock'
                : w.state === 'RUNNING'
                  ? 'wb-pc-state--running'
                  : w.state === 'BLOCKED'
                    ? 'wb-pc-state--blocked'
                    : 'wb-pc-state--ready';

              return (
                <button
                  key={pid}
                  type="button"
                  className={`wb-worker-card wb-pc-worker-btn ${
                    w.state === 'RUNNING' ? 'wb-worker-card--active' : ''
                  } ${
                    w.deadlocked || w.conflict || w.state === 'BLOCKED'
                      ? 'wb-worker-card--blocked'
                      : ''
                  } ${isSelected ? 'wb-pc-worker-btn--inspected' : ''}`}
                  onClick={() => setInspectedPid(pid)}
                  aria-pressed={isSelected}
                >
                  <div className="wb-worker-header">
                    <span className="wb-worker-name">
                      {w.pid}{' '}
                      <span className="wb-pc-role-tag">
                        {w.role === 'producer' ? 'PROD' : 'CONS'}
                      </span>
                    </span>
                    <span className={`wb-worker-state ${stateClass}`}>
                      {w.deadlocked ? 'DEADLOCK' : w.state}
                    </span>
                  </div>

                  <div className="wb-pc-worker-badges">
                    {w.inCriticalSection && (
                      <span
                        className={`wb-pc-cs-pill ${
                          w.holdingMutex ? 'wb-pc-cs-pill--lock' : 'wb-pc-cs-pill--unsafe'
                        }`}
                      >
                        {w.holdingMutex ? 'IN CS • LOCK' : 'IN CS • UNSAFE'}
                      </span>
                    )}
                    {w.blockedOn && (
                      <span className="wb-pc-wait-pill">wait({w.blockedOn})</span>
                    )}
                    {!w.inCriticalSection && !w.blockedOn && (
                      <span className="wb-pc-items-count">
                        done: {w.itemsProcessed}
                        {w.currentItem ? ` · ${w.currentItem.label}` : ''}
                      </span>
                    )}
                  </div>

                  <div className="wb-pc-pc-line" title={w.pcLabel}>
                    <span className="wb-pc-pc-num">pc {w.pc}</span>
                    <span className="wb-pc-pc-text">{w.pcLabel}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Live Pseudocode + Alert + Click-to-Rewind Event Trace */}
        <div className="wb-pc-side">
          {/* 6-Line Pseudocode Inspector */}
          <div className="wb-pc-code-panel">
            <div className="wb-trace-header">
              <span className="wb-mono-label">
                Live Pseudocode &middot; {inspectedWorker.pid} (pc {inspectedWorker.pc})
              </span>
              <div className="wb-pc-pid-tabs" role="group" aria-label="Select thread pseudocode">
                {WORKER_IDS.map((pid) => (
                  <button
                    key={pid}
                    type="button"
                    className={`wb-pc-pid-chip ${
                      activeInspectorPid === pid ? 'wb-pc-pid-chip--on' : ''
                    }`}
                    onClick={() => setInspectedPid(pid)}
                  >
                    {pid}
                  </button>
                ))}
              </div>
            </div>
            <ol className="wb-pc-code-list">
              {inspectedCode.map((line) => {
                const isCurrent = line.pc === inspectedWorker.pc;
                const isTrap =
                  isCurrent &&
                  (scenario === 'unsynchronized' ||
                    (scenario === 'deadlock_swap' &&
                      inspectedWorker.role === 'producer' &&
                      (line.pc === 1 || line.pc === 2)));
                return (
                  <li
                    key={line.pc}
                    className={`wb-pc-code-row ${
                      isTrap
                        ? 'wb-pc-code-row--danger'
                        : isCurrent
                          ? 'wb-pc-code-row--active'
                          : ''
                    }`}
                  >
                    <span className="wb-pc-line-no">{line.pc}</span>
                    <span className="wb-pc-line-code">{line.code}</span>
                  </li>
                );
              })}
            </ol>
            <div className="wb-pc-code-note">{currentCodeLine.note}</div>
          </div>

          {/* Diagnostic Verdict / Alert Banner */}
          {snap.deadlockDetected ? (
            <div className="wb-verdict wb-verdict--race" role="alert">
              <div className="wb-verdict-title">
                Coffman Circular Wait Deadlock &middot; Step {snap.step}
              </div>
              <div>
                {snap.alertMessage} Drag the Time-Travel Scrubber left or press Step Back
                to inspect the exact swapped <code>wait(mutex)</code> call.
              </div>
            </div>
          ) : snap.races > 0 || snap.overwrites > 0 || snap.underflows > 0 ? (
            <div className="wb-verdict wb-verdict--race" role="status">
              <div className="wb-verdict-title">
                Safety Violations &middot; {snap.races} Races &middot; {snap.overwrites} Overwrites &middot; {snap.underflows} Underflows
              </div>
              <div>{snap.alertMessage}</div>
            </div>
          ) : (
            <div className="wb-verdict wb-verdict--safe" role="status">
              <div className="wb-verdict-title">
                Invariants Holding &middot; {snap.totalProduced} Produced &middot; {snap.totalConsumed} Consumed
              </div>
              <div>
                {scenario === 'deadlock_swap'
                  ? 'Swapped wait(mutex)/wait(empty) active — advance until the buffer fills (occ=4) to observe Coffman circular wait.'
                  : scenario === 'unsynchronized'
                    ? 'Semaphores disabled (-- / OFF) — step forward to observe concurrent CS entry, stale slot caching, and overwrites.'
                    : 'Counting semaphores (empty/full) + ownership-enforced mutex preserve 0 <= occ <= 4 and |CS| <= 1 across every tick.'}
              </div>
            </div>
          )}

          {/* Click-to-Rewind Deterministic Event Trace */}
          <div className="wb-trace-panel">
            <div className="wb-trace-header">
              <span className="wb-mono-label">Event Trace (Click Row to Rewind)</span>
              <span className="wb-mono-label">{snap.events.length} events</span>
            </div>
            <ol
              ref={traceListRef}
              className="wb-trace-list wb-pc-trace-list"
              aria-label="Simulation event log"
            >
              {snap.events.length === 0 ? (
                <li className="wb-trace-empty">
                  Press Play or Step Forward to trace Producer&ndash;Consumer
                  synchronization. Use Step Back or the scrubber at any time to rewind.
                </li>
              ) : (
                snap.events.map((ev, idx) => {
                  const isLatest = idx === snap.events.length - 1;
                  const sevClass =
                    ev.severity === 'critical'
                      ? 'wb-trace-row--clobber'
                      : ev.severity === 'warning'
                        ? 'wb-trace-row--wait'
                        : '';
                  return (
                    <li key={`${ev.step}-${idx}`} className="wb-pc-trace-item">
                      <button
                        type="button"
                        className={`wb-pc-trace-btn ${sevClass} ${
                          isLatest && ev.severity !== 'critical'
                            ? 'wb-trace-row--latest'
                            : ''
                        }`}
                        onClick={() => handleSeek(ev.step)}
                        title={`Rewind to step ${ev.step}`}
                      >
                        <span className="wb-trace-seq">
                          #{String(ev.step).padStart(2, '0')}
                        </span>
                        <span
                          className={`wb-trace-thread ${
                            ev.actor.startsWith('C') ? 'wb-trace-thread--b' : ''
                          }`}
                        >
                          {ev.actor}
                        </span>
                        <span className="wb-pc-trace-msg">{ev.message}</span>
                      </button>
                    </li>
                  );
                })
              )}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
