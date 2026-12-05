import { queryOptions } from '@tanstack/react-query';
import { getWorkspace, getOwnerWorkspace } from './workspace.functions';
export const workspaceQuery = queryOptions({ queryKey: ['workspace'], queryFn: () => getWorkspace(), staleTime: 15000, refetchInterval: 30000 });
export const ownerQuery = queryOptions({ queryKey: ['owner'], queryFn: () => getOwnerWorkspace(), staleTime: 15000 });
export type Workspace = Awaited<ReturnType<typeof getWorkspace>>;
