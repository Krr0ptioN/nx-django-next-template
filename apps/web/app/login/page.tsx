'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ApiError, request } from '@outcometrik/api';
import {
  Alert,
  AlertDescription,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  FieldGroup,
  PasswordField,
  UsernameField,
} from '@outcometrik/ui';

interface AuthSessionResponse {
  user: { id: number; username: string; email: string } | null;
}

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await request<AuthSessionResponse>('/api/auth/session/');
      await request<AuthSessionResponse>('/api/auth/login/', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      router.push('/');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError('Invalid username or password.');
      } else {
        setError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Sign in</CardTitle>
          <CardDescription>
            Sign in with your account to access the workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FieldGroup>
              <UsernameField
                id="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
              <PasswordField
                id="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </FieldGroup>

            {error && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="text-muted-foreground flex items-center justify-between text-sm">
          <Link href="/register" className="underline underline-offset-4">
            Create an account
          </Link>
          <Link href="/" className="underline underline-offset-4">
            Back home
          </Link>
        </CardFooter>
      </Card>
    </main>
  );
}
