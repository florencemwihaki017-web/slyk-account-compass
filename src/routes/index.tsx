import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Dashboard } from '@/components/slyk/dashboard';
import { useAuth } from '@/components/slyk/auth-provider';
import { workspaceQuery } from '@/lib/slyk/queries';
import { pageHead } from '@/lib/slyk/meta';
export const Route = createFileRoute('/')({head:()=>pageHead('Trading overview','Your SLYK account workspace for verified MT5 balances, XAUUSD analysis and controlled trading.'),component:Index});
function Index(){const {user}=useAuth();const {data}=useQuery({...workspaceQuery,enabled:!!user});return data?<Dashboard data={data}/>:<Dashboard/>;}
