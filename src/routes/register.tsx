import { createFileRoute } from '@tanstack/react-router';
import { AuthForm } from '@/components/slyk/auth-form';
import { pageHead } from '@/lib/slyk/meta';
export const Route=createFileRoute('/register')({head:()=>pageHead('Create account','Create your SLYK account and request owner approval for demo trading.'),component:()=> <AuthForm register/>});
