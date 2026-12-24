import retrieveTool from './retrieve.tool';
import type { BuiltinToolFactory } from '../tool.interface';

export const builtinTools: BuiltinToolFactory[] = [retrieveTool];