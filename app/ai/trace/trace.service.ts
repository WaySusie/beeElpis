import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import type { Step } from '../contracts';
import {
  TRACE_STORE,
  type TraceRun,
  type TraceStore,
} from '../store/store.interface';

@Injectable()
export class TraceService {
  private readonly active = new Map<string, TraceRun>();

  constructor(
    @Inject(TRACE_STORE) private readonly traceStore: TraceStore,
  ) {}

  createRun(meta: {
    agentName?: string;
    input?: unknown;
  } = {}): string {
    const runId = randomUUID();
    const now = new Date().toISOString();
    const run: TraceRun = {
      runId,
      agentName: meta.agentName,
      input: meta.input,
      steps: [],
      createdAt: now,
      updatedAt: now,
    };
    this.active.set(runId, run);
    return runId;
  }

  async addStep(runId: string, step: Step): Promise<void> {
    const run = await this.ensureRun(runId);
    run.steps.push(step);
    run.updatedAt = new Date().toISOString();
    await this.traceStore.save(run);
  }

  async setOutput(runId: string, output: string): Promise<void> {
    const run = await this.ensureRun(runId);
    run.output = output;
    run.updatedAt = new Date().toISOString();
    await this.traceStore.save(run);
  }

  async load(runId: string): Promise<TraceRun | null> {
    const cached = this.active.get(runId);
    if (cached) {
      return cached;
    }
    return this.traceStore.load(runId);
  }

  private async ensureRun(runId: string): Promise<TraceRun> {
    const cached = this.active.get(runId);
    if (cached) {
      return cached;
    }
    const loaded = await this.traceStore.load(runId);
    if (loaded) {
      this.active.set(runId, loaded);
      return loaded;
    }
    const now = new Date().toISOString();
    const run: TraceRun = {
      runId,
      steps: [],
      createdAt: now,
      updatedAt: now,
    };
    this.active.set(runId, run);
    return run;
  }
}