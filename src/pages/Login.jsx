import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/lib/supabaseClient';
import { createPageUrl } from '@/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Mail, Lock, Eye, EyeOff, ShieldCheck, FlaskConical, Package, FileText } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [error, setError] = useState('');

  const fromUrl = searchParams.get('from_url');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        throw signInError;
      }

      setIsRedirecting(true);
      await new Promise((resolve) => setTimeout(resolve, 900));

      if (fromUrl) {
        window.location.href = decodeURIComponent(fromUrl);
        return;
      }

      navigate(createPageUrl('Dashboard'));
    } catch (err) {
      setError(err?.message || 'Failed to sign in');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6">
      {isRedirecting && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center">
          <div className="relative w-28 h-28">
            <div className="absolute inset-0 rounded-full border-4 border-blue-100/40" />
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-sky-400 border-r-blue-500 animate-spin" />
            <div className="absolute inset-3 rounded-full border-4 border-transparent border-b-indigo-500 border-l-cyan-400 animate-spin [animation-direction:reverse] [animation-duration:1.2s]" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-white shadow-[0_0_20px_rgba(255,255,255,0.9)] animate-pulse" />
            </div>
          </div>
        </div>
      )}

      <div className="w-full max-w-5xl rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-2xl shadow-slate-300/60 grid grid-cols-1 lg:grid-cols-2 lg:min-h-[560px]">
        <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 p-8 sm:p-10 lg:p-12 text-white">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-blue-400/20 rounded-full blur-3xl" />
            <div className="absolute -bottom-24 -left-16 w-72 h-72 bg-cyan-300/20 rounded-full blur-3xl" />
          </div>

          <div className="relative z-10 h-full flex flex-col">
            <div className="w-20 h-20 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center ring-1 ring-white/20 mx-auto">
              <img src="/logo.png" alt="System Logo" className="w-14 h-14 object-contain" />
            </div>

            <div className="mt-8">
              <h1 className="text-3xl font-bold tracking-tight">GMBD MBB Lab Inventory</h1>
              <p className="mt-3 text-slate-200 max-w-md">
                Centralized tracking for chemicals, consumables, and usage logs across laboratory workflows.
              </p>
            </div>

            <div className="mt-8 space-y-3">
              <div className="flex items-center gap-3 text-slate-100">
                <FlaskConical className="w-4 h-4 text-cyan-300" />
                <span className="text-sm">Chemical inventory lifecycle tracking</span>
              </div>
              <div className="flex items-center gap-3 text-slate-100">
                <Package className="w-4 h-4 text-cyan-300" />
                <span className="text-sm">Consumable stock monitoring</span>
              </div>
              <div className="flex items-center gap-3 text-slate-100">
                <FileText className="w-4 h-4 text-cyan-300" />
                <span className="text-sm">Complete usage audit history</span>
              </div>
            </div>

            <div className="mt-auto pt-10 flex items-center gap-2 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <span>Restricted administrative access via secure authentication</span>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 lg:p-10 bg-white flex items-center">
          <Card className="w-full border-0 shadow-none">
            <CardHeader className="space-y-2 px-0 pt-0 text-left pb-3">
              <CardTitle className="text-2xl tracking-tight">Welcome Back</CardTitle>
              <CardDescription>Sign in with your admin account</CardDescription>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="pl-10 h-11 rounded-[1.5rem]"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="pl-10 pr-10 h-11 rounded-[1.5rem]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 rounded-[1.5rem] text-sm font-semibold text-white bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:from-sky-400 hover:via-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-700/30 transition-all duration-300"
                  disabled={isLoading || isRedirecting}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 w-4 h-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
