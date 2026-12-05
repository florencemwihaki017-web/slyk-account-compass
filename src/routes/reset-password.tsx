import { createFileRoute } from '@tanstack/react-router';
import { AuthForm } from '@/components/slyk/auth-form';
import { pageHead } from '@/lib/slyk/meta';
export const Route=createFileRoute('/reset-password')({head:()=>pageHead('Reset password','Securely recover your SLYK account with a new password.'),component:()=> <AuthForm reset/>});
