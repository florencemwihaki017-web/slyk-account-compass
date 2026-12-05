import {createFileRoute} from '@tanstack/react-router';
import source from '../../../../../services/mt5/SLYK_Executor.mq5?raw';
export const Route=createFileRoute('/api/public/mt5/ea')({server:{handlers:{GET:()=>new Response(source,{headers:{'Content-Type':'text/plain; charset=utf-8','Content-Disposition':'attachment; filename="SLYK_Executor.mq5"'}})}}});
