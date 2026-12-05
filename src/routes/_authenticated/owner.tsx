import { createFileRoute, Link } from '@tanstack/react-router';
import { OwnerView } from '@/components/slyk/owner-view';
import { Shell } from '@/components/slyk/shell';
import { Button } from '@/components/ui/button';
import { ownerQuery,workspaceQuery } from '@/lib/slyk/queries';
import { pageHead } from '@/lib/slyk/meta';
export const Route=createFileRoute('/_authenticated/owner')({head:()=>pageHead('Owner administration','SLYK owner-only account administration, audit history and emergency trading controls.'),loader:async({context})=>{await context.queryClient.ensureQueryData(workspaceQuery);return context.queryClient.ensureQueryData(ownerQuery);},component:OwnerView,errorComponent:()=> <Shell title="Restricted access"><div className="notice mb-6">This area is restricted to SLYK’s verified platform owner.</div><Button asChild variant="outline"><Link to="/">Return to overview</Link></Button></Shell>});
