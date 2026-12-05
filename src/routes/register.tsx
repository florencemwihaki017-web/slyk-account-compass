import { createFileRoute } from '@tanstack/react-router';
import { AuthForm } from '@/components/slyk/auth-form';
import { pageHead } from '@/lib/slyk/meta';
export const Route=createFileRoute('/register')({head:()=>pageHead('Create account','Create your SLYK account and access your personal trading workspace without manual approval.'),component:()=> <AuthForm register/>});
