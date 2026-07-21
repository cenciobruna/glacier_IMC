import React, { useState, useEffect } from "react";
import { Mail, RefreshCw, LogOut, CheckCircle, AlertCircle } from "lucide-react";
import { User, sendEmailVerification } from "firebase/auth";

interface VerificationRequiredViewProps {
  user: User;
  onVerified: () => void;
  onLogout: () => void;
}

export default function VerificationRequiredView({
  user,
  onVerified,
  onLogout,
}: VerificationRequiredViewProps) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Handle countdown for resending email
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleCheckVerification = async () => {
    setIsChecking(true);
    setError("");
    setSuccess("");
    try {
      // Reload the user profile from Firebase Auth to get the latest emailVerified status
      await user.reload();
      if (user.emailVerified) {
        setSuccess("E-mail verificado com sucesso! Redirecionando...");
        setTimeout(() => {
          onVerified();
        }, 1500);
      } else {
        setError("O e-mail ainda não foi verificado. Por favor, confirme o e-mail enviado ou verifique sua pasta de spam.");
      }
    } catch (err: any) {
      setError("Erro ao verificar status: " + (err.message || String(err)));
    } finally {
      setIsChecking(false);
    }
  };

  const handleResendEmail = async () => {
    if (countdown > 0) return;
    setIsResending(true);
    setError("");
    setSuccess("");
    try {
      await sendEmailVerification(user);
      setSuccess("Um novo e-mail de verificação foi enviado para " + user.email);
      setCountdown(60); // 1 minute cooldown
    } catch (err: any) {
      setError("Erro ao enviar e-mail: " + (err.message || String(err)));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto z-10 p-4">
      <div className="glass-panel p-8 md:p-10 rounded-xl shadow-xl flex flex-col items-center">
        {/* Animated Mail Icon */}
        <div className="mb-6 text-center">
          <div className="w-20 h-20 bg-primary/10 dark:bg-primary/10 rounded-full flex items-center justify-center mb-4 border border-primary/25 relative mx-auto">
            <Mail className="w-10 h-10 text-primary dark:text-primary animate-pulse" />
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center text-white text-[10px] font-bold border-2 border-background">
              !
            </div>
          </div>
          <h1 className="text-2xl font-display font-extrabold tracking-tight text-on-surface dark:text-white">
            Verifique seu E-mail
          </h1>
          <p className="text-on-surface-variant dark:text-on-surface/60 font-body text-sm mt-2 leading-relaxed">
            Sua conta foi criada, mas você precisa verificar seu e-mail antes de acessar o aplicativo.
          </p>
        </div>

        {/* Info Box */}
        <div className="w-full bg-surface-container-low dark:bg-surface-container-highest/10 border border-outline-variant/30 rounded-xl p-5 mb-6 text-center font-body text-sm">
          <p className="text-on-surface-variant dark:text-on-surface/50 mb-1">E-mail cadastrado:</p>
          <p className="font-semibold text-primary dark:text-primary break-all">{user.email}</p>
        </div>

        {/* Feedback Messages */}
        {error && (
          <div className="w-full p-4 mb-5 bg-error/10 border border-error/20 text-error rounded-lg text-xs font-medium font-body flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="w-full p-4 mb-5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-medium font-body flex items-start gap-2.5">
            <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        {/* Primary and Secondary Actions */}
        <div className="w-full space-y-4">
          <button
            onClick={handleCheckVerification}
            disabled={isChecking}
            className="w-full py-3.5 bg-primary dark:bg-primary text-on-primary dark:text-on-primary font-display font-bold rounded-lg shadow-lg active:scale-[0.98] hover:brightness-110 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${isChecking ? "animate-spin" : ""}`} />
            {isChecking ? "VERIFICANDO..." : "JÁ VERIFIQUEI MEU E-MAIL"}
          </button>

          <div className="flex gap-3">
            <button
              onClick={handleResendEmail}
              disabled={isResending || countdown > 0}
              className="flex-1 py-3 bg-surface-container-highest/20 dark:bg-white/5 hover:bg-surface-container-highest/40 dark:hover:bg-white/10 text-on-surface dark:text-white font-body font-semibold text-xs rounded-lg border border-outline-variant/50 dark:border-white/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {countdown > 0 ? `REENVIAR EM (${countdown}s)` : "REENVIAR E-MAIL"}
            </button>

            <button
              onClick={onLogout}
              className="py-3 px-4 bg-transparent hover:bg-error/10 text-on-surface-variant dark:text-on-surface/60 hover:text-error transition-all font-body font-semibold text-xs rounded-lg border border-transparent hover:border-error/20 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sair
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
