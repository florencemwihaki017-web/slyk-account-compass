import { createFileRoute } from '@tanstack/react-router';
import { WorkspaceView } from '@/components/slyk/workspace-views';
import { workspaceQuery } from '@/lib/slyk/queries';
import { pageHead } from '@/lib/slyk/meta';
export const Route=createFileRoute('/_authenticated/notifications')({
 head:()=>pageHead('Notifications','SLYK notifications with isolated account records and verified trading data.'),
 loader:({context})=>context.queryClient.ensureQueryData(workspaceQuery),
 component:()=> <WorkspaceView view="notifications"/>,
});
