import React, { useState } from "react";
import { Mail, Lock, Eye, EyeOff, LogIn, Shield, HeartPulse, LockKeyhole, Snowflake } from "lucide-react";
import { AuthScreen } from "../types";
import { auth, googleProvider, signInWithEmailAndPassword, signInWithPopup, sendPasswordResetEmail } from "../firebaseconfig";

interface LoginViewProps {
  onLogin: (email: string) => void;
  onNavigate: (screen: AuthScreen) => void;
}

export default function LoginView({ onLogin, onNavigate }: LoginViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleForgotPassword = async () => {
    setError("");
    setSuccess("");
    if (!email) {
      setError("Por favor, digite seu e-mail no campo acima antes de clicar em 'Esqueceu a senha?'.");
      return;
    }
    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccess("E-mail de redefinição de senha enviado com sucesso! Verifique sua caixa de entrada.");
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/invalid-email" || err.code === "auth/invalid-email") {
        setError("O endereço de e-mail informado é inválido.");
      } else {
        setError("Erro ao enviar redefinição de senha: " + (err.message || String(err)));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError("Por favor, insira seu e-mail.");
      return;
    }
    if (!password || password.length < 6) {
      setError("Por favor, insira uma senha com no mínimo 6 caracteres.");
      return;
    }

    setIsLoading(true);
    setError("");
    
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // App.tsx onAuthStateChanged will handle the rest
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        setError("E-mail ou senha inválidos. Por favor, tente novamente.");
      } else if (err.code === "auth/invalid-email") {
        setError("O endereço de e-mail informado é inválido.");
      } else if (err.code === "auth/too-many-requests") {
        setError("Muitas tentativas malsucedidas. Acesso temporariamente bloqueado. Tente mais tarde.");
      } else {
        setError("Erro ao fazer login: " + (err.message || String(err)));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError("");
    try {
      await signInWithPopup(auth, googleProvider);
      // App.tsx onAuthStateChanged will handle the rest
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/popup-closed-by-user") {
        setError("O login com o Google foi cancelado antes de ser concluído.");
      } else if (err.code === "auth/cancelled-popup-request") {
        // Can ignore safely
      } else {
        setError("Erro ao autenticar com o Google: " + (err.message || String(err)));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto z-10 p-4">
      <div className="glass-panel p-8 md:p-10 rounded-xl shadow-xl flex flex-col items-center">
        {/* Logo Section */}
        <div className="mb-8 text-center animate-float">
          <div className="w-16 h-16 bg-primary/10 dark:bg-primary/10 rounded-xl flex items-center justify-center mb-4 border border-primary/20 dark:border-primary/30 mx-auto">
            <Snowflake className="w-9 h-9 text-primary dark:text-primary" />
          </div>
          <h1 className="text-3xl font-display font-extrabold tracking-tight text-primary dark:text-primary text-glow">
            Glacier IMC
          </h1>
          <p className="text-on-surface-variant dark:text-on-surface/60 font-body text-sm mt-2">
            Sua jornada para um peso saudável começa aqui.
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-5">
          {error && (
            <div className="p-3 bg-error/10 border border-error/20 text-error rounded-lg text-xs font-medium font-body text-center">
              {error}
            </div>
          )}

          {success && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-medium font-body text-center">
              {success}
            </div>
          )}

          {/* Email Field */}
          <div className="space-y-2">
            <label
              className="font-label text-xs font-semibold uppercase tracking-wider dark:text-on-surface/70 ml-1 text-on-surface block"
              htmlFor="login-email"
            >
              E-mail
            </label>
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-on-surface-variant dark:text-on-surface/40 group-focus-within:text-primary dark:group-focus-within:text-primary transition-colors" />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@exemplo.com"
                className="w-full bg-surface-container-low/80 dark:bg-surface-container-highest/10 border border-outline-variant/50 dark:border-white/10 rounded-lg py-3.5 pl-12 pr-4 text-on-surface dark:text-white focus:outline-none focus:border-primary dark:focus:border-primary focus:ring-1 focus:ring-primary dark:focus:ring-primary transition-all placeholder:text-on-surface-variant/50 dark:placeholder:text-white/20 font-body outline-none"
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="space-y-2">
            <div className="flex justify-between items-center px-1">
              <label
                className="font-label text-xs font-semibold uppercase tracking-wider dark:text-on-surface/70 text-on-surface block"
                htmlFor="login-password"
              >
                Senha
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-xs font-semibold text-primary dark:text-primary hover:underline transition-colors font-body"
              >
                Esqueceu a senha?
              </button>
            </div>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-on-surface-variant dark:text-on-surface/40 group-focus-within:text-primary dark:group-focus-within:text-primary transition-colors" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-surface-container-low/80 dark:bg-surface-container-highest/10 border border-outline-variant/50 dark:border-white/10 rounded-lg py-3.5 pl-12 pr-12 text-on-surface dark:text-white focus:outline-none focus:border-primary dark:focus:border-primary focus:ring-1 focus:ring-primary dark:focus:ring-primary transition-all placeholder:text-on-surface-variant/50 dark:placeholder:text-white/20 font-body outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant dark:text-on-surface/40 hover:text-on-surface dark:hover:text-white"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary dark:bg-primary text-on-primary dark:text-on-primary font-display font-bold py-4 rounded-lg shadow-lg active:scale-[0.98] hover:brightness-110 transition-all flex items-center justify-center gap-2 mt-2 neon-glow-primary cursor-pointer disabled:opacity-50"
          >
            {isLoading ? "CARREGANDO..." : "ENTRAR NA CONTA"}
            <LogIn className="w-5 h-5" />
          </button>

          {/* Divider */}
          <div className="flex items-center gap-4 py-2">
            <div className="h-[1px] flex-1 bg-outline-variant/30 dark:bg-white/10"></div>
            <span className="font-label text-[10px] uppercase tracking-widest dark:text-on-surface/40 font-bold text-on-surface-variant">
              ou continue com
            </span>
            <div className="h-[1px] flex-1 bg-outline-variant/30 dark:bg-white/10"></div>
          </div>

          {/* Social Login */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="w-full bg-white dark:bg-white text-gray-700 dark:text-gray-800 hover:bg-gray-50 dark:hover:bg-gray-100 font-body font-bold py-3.5 rounded-lg border border-gray-300 dark:border-transparent shadow-sm hover:shadow transition-all flex items-center justify-center gap-3 cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              ></path>
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              ></path>
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              ></path>
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              ></path>
            </svg>
            Entrar com Google
          </button>
        </form>

        {/* Footer Links */}
        <p className="mt-8 font-body text-sm dark:text-on-surface/60 text-center text-on-surface-variant">
          Não tem uma conta?{" "}
          <button
            onClick={() => onNavigate("register")}
            className="text-primary dark:text-primary font-bold hover:underline underline-offset-4 ml-1 cursor-pointer"
          >
            Criar nova conta
          </button>
        </p>
      </div>

      {/* App Details / Features */}
      <div className="mt-6 grid grid-cols-3 gap-4">
        <div className="glass-panel p-3 rounded-lg text-center shadow-sm">
          <HeartPulse className="w-5 h-5 mx-auto text-primary dark:text-primary mb-1" />
          <span className="font-label text-[10px] text-on-surface-variant dark:text-on-surface/70 font-medium block">
            Monitoramento
          </span>
        </div>
        <div className="glass-panel p-3 rounded-lg text-center shadow-sm">
          <Shield className="w-5 h-5 mx-auto text-tertiary dark:text-tertiary mb-1" />
          <span className="font-label text-[10px] text-on-surface-variant dark:text-on-surface/70 font-medium block">
            Seguro
          </span>
        </div>
        <div className="glass-panel p-3 rounded-lg text-center shadow-sm">
          <LockKeyhole className="w-5 h-5 mx-auto text-primary dark:text-primary mb-1" />
          <span className="font-label text-[10px] text-on-surface-variant dark:text-on-surface/70 font-medium block">
            Privacidade
          </span>
        </div>
      </div>
    </div>
  );
}
