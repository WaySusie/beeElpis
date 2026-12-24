import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import { BaseController } from '../common/base/base.controller';
import { AgentScannerService } from './agent/agent-scanner.service';
import { LangGraphOrchestratorService } from './lc-lg-runtime/langgraph/langgraph-orchestrator.service';
import { ToolRegistryService } from './tool/tool-registry.service';
import { TraceService } from './trace/trace.service';

type AgentRunBody = {
  agent?: string;
  input?: unknown;
  threadId?: string;
};

@Controller('api/ai')
export class AiController extends BaseController {
  constructor(
    private readonly toolRegistry: ToolRegistryService,
    private readonly agentScanner: AgentScannerService,
    private readonly orchestrator: LangGraphOrchestratorService,
    private readonly traceService: TraceService,
  ) {
    super();
  }

  @Get('tool/list')
  toolList() {
    return { tools: this.toolRegistry.list() };
  }

  @Get('agent/list')
  agentList() {
    return { agents: this.agentScanner.list() };
  }

  @Get('agent/graph')
  agentGraph() {
    const graph = this.orchestrator.describeGraph();
    return { nodes: graph.nodes, edges: graph.edges };
  }

  @Post('agent/run')
  async agentRun(@Body() body: AgentRunBody) {
    const agentName =
      typeof body?.agent === 'string' ? body.agent.trim() : '';
    if (!agentName) {
      throw new HttpException(
        {
          success: false,
          message: 'agent is required',
          code: 40000,
        },
        HttpStatus.OK,
      );
    }
    try {
      const threadId =
        typeof body.threadId === 'string' ? body.threadId : undefined;
      const data = await this.orchestrator.run(
        agentName,
        body.input,
        threadId,
      );
      return this.success(data);
    } catch (err) {
      throw new HttpException(
        {
          success: false,
          message: err instanceof Error ? err.message : String(err),
          code: 50000,
        },
        HttpStatus.OK,
      );
    }
  }

  @Post('agent/run/stream')
  async agentRunStream(
    @Body() body: AgentRunBody,
    @Res() res: {
      setHeader: (name: string, value: string) => void;
      flushHeaders?: () => void;
      write: (chunk: string) => void;
      end: () => void;
    },
  ) {
    const agentName =
      typeof body?.agent === 'string' ? body.agent.trim() : '';
    if (!agentName) {
      throw new HttpException(
        {
          success: false,
          message: 'agent is required',
          code: 40000,
        },
        HttpStatus.OK,
      );
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    try {
      const threadId =
        typeof body.threadId === 'string' ? body.threadId : undefined;
      for await (const event of this.orchestrator.runStream(
        agentName,
        body.input,
        threadId,
      )) {
        if (event.type === 'delta') {
          res.write(`data: ${JSON.stringify({ delta: event.delta })}\n\n`);
        } else if (event.type === 'step') {
          res.write(`data: ${JSON.stringify({ step: event.step })}\n\n`);
        } else if (event.type === 'done') {
          res.write(
            `data: ${JSON.stringify({
              done: {
                runId: event.runId,
                output: event.output,
                steps: event.steps,
                threadId: event.threadId,
              },
            })}\n\n`,
          );
        }
      }
    } catch (err) {
      res.write(
        `data: ${JSON.stringify({
          error: err instanceof Error ? err.message : String(err),
        })}\n\n`,
      );
    } finally {
      res.end();
    }
  }

  @Get('trace/:runId')
  async getTrace(@Param('runId') runId: string) {
    const run = await this.traceService.load(runId);
    if (!run) {
      throw new HttpException(
        {
          success: false,
          message: `trace not found: ${runId}`,
          code: 40401,
        },
        HttpStatus.OK,
      );
    }
    return this.success(run);
  }
}