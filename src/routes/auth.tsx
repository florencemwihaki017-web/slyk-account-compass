import { createFileRoute } from '@tanstack/react-router';
import { AuthForm } from '@/components/slyk/auth-form';
import { pageHead } from '@/lib/slyk/meta';
export const Route=createFileRoute('/auth')({head:()=>pageHead('Sign in','Securely sign in to your SLYK trading workspace.'),component:AuthForm});
