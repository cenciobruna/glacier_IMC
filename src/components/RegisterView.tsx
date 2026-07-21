import React, { useState } from "react";
import { User, Mail, Lock, Shield, Eye, EyeOff, Cloud, Check } from "lucide-react";
import { AuthScreen } from "../types";
import { auth, createUserWithEmailAndPassword, updateProfile, sendEmailVerification } from "../firebaseconfig";

interface RegisterViewProps {
  onRegister: (name: string, email: string) => void;
  onNavigate: (screen: AuthScreen) => void;
}

export default function RegisterView({ onRegister, onNavigate }: RegisterViewProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) {
      setError("Por favor, informe seu Nome Completo.");
      return;
    }
    if (!email) {
      setError("Por favor, informe seu E-mail.");
      return;
    }
    if (!password || password.length < 6) {
      setError("A senha deve conter no mínimo 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas informadas não coincidem.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      // Store registering details in localStorage to prevent race conditions during auth state change
      localStorage.setItem("glacier_registering_name", name);
      localStorage.setItem("glacier_registering_email", email);

      // Create user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Set displayName
      await updateProfile(user, { displayName: name });

      // Send verification email
      await sendEmailVerification(user);

      // Trigger standard onRegister
      onRegister(name, email);
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/email-already-in-use") {
        setError("Este endereço de e-mail já está sendo utilizado.");
      } else if (err.code === "auth/invalid-email") {
        setError("O endereço de e-mail informado é inválido.");
      } else if (err.code === "auth/weak-password") {
        setError("A senha informada é muito fraca. Tente uma com pelo menos 6 caracteres.");
      } else {
        setError("Erro ao criar conta: " + (err.message || String(err)));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto z-10 p-4">
      {/* Registration Card */}
      <div className="glass-panel p-8 rounded-xl shadow-xl bg-surface-container-lowest">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-extrabold text-primary dark:text-primary mb-2 font-headline">
            Comece sua Jornada
          </h1>
          <p className="text-on-surface-variant/80 dark:text-on-surface/60 text-sm font-body">
            Monitore sua saúde com precisão glacial.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 bg-error/10 border border-error/20 text-error rounded-lg text-xs font-medium font-body text-center">
              {error}
            </div>
          )}

          {/* Nome Completo */}
          <div className="space-y-2">
            <label
              className="text-[10px] font-bold text-on-surface-variant dark:text-on-surface/70 uppercase tracking-[0.15em] ml-1 font-label block"
              htmlFor="fullname"
            >
              Nome Completo
            </label>
            <div className="relative group">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/60 dark:text-primary/60 w-5 h-5 group-focus-within:text-primary dark:group-focus-within:text-primary transition-colors" />
              <input
                id="fullname"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: João Silva"
                className="w-full pl-11 pr-4 py-3.5 rounded-lg border border-outline-variant/50 dark:border-white/10 outline-none focus:ring-1 focus:ring-primary dark:focus:ring-primary focus:border-primary dark:focus:border-primary bg-surface-container-low dark:bg-surface-container-highest/10 text-on-surface dark:text-white font-body placeholder:text-outline/60 transition-all"
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-2">
            <label
              className="text-[10px] font-bold text-on-surface-variant dark:text-on-surface/70 uppercase tracking-[0.15em] ml-1 font-label block"
              htmlFor="reg-email"
            >
              Email
            </label>
            <div className="relative group">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/60 dark:text-primary/60 w-5 h-5 group-focus-within:text-primary dark:group-focus-within:text-primary transition-colors" />
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@exemplo.com"
                className="w-full pl-11 pr-4 py-3.5 rounded-lg border border-outline-variant/50 dark:border-white/10 outline-none focus:ring-1 focus:ring-primary dark:focus:ring-primary focus:border-primary dark:focus:border-primary bg-surface-container-low dark:bg-surface-container-highest/10 text-on-surface dark:text-white font-body placeholder:text-outline/60 transition-all"
              />
            </div>
          </div>

          {/* Senha */}
          <div className="space-y-2">
            <label
              className="text-[10px] font-bold text-on-surface-variant dark:text-on-surface/70 uppercase tracking-[0.15em] ml-1 font-label block"
              htmlFor="reg-password"
            >
              Senha
            </label>
            <div className="relative group">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/60 dark:text-primary/60 w-5 h-5 group-focus-within:text-primary dark:group-focus-within:text-primary transition-colors" />
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-12 py-3.5 rounded-lg border border-outline-variant/50 dark:border-white/10 outline-none focus:ring-1 focus:ring-primary dark:focus:ring-primary focus:border-primary dark:focus:border-primary bg-surface-container-low dark:bg-surface-container-highest/10 text-on-surface dark:text-white font-body placeholder:text-outline/60 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-primary dark:hover:text-primary transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Confirmar Senha */}
          <div className="space-y-2">
            <label
              className="text-[10px] font-bold text-on-surface-variant dark:text-on-surface/70 uppercase tracking-[0.15em] ml-1 font-label block"
              htmlFor="confirm-password"
            >
              Confirmar Senha
            </label>
            <div className="relative group">
              <Check className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/60 dark:text-primary/60 w-5 h-5 group-focus-within:text-primary dark:group-focus-within:text-primary transition-colors" />
              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-12 py-3.5 rounded-lg border border-outline-variant/50 dark:border-white/10 outline-none focus:ring-1 focus:ring-primary dark:focus:ring-primary focus:border-primary dark:focus:border-primary bg-surface-container-low dark:bg-surface-container-highest/10 text-on-surface dark:text-white font-body placeholder:text-outline/60 transition-all"
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-4 py-4 rounded-lg bg-primary dark:bg-primary text-on-primary dark:text-on-primary font-bold text-base tracking-wide active:scale-[0.98] hover:brightness-110 shadow-lg glow-primary transition-all font-headline cursor-pointer disabled:opacity-50"
          >
            {isLoading ? "CRIANDO CONTA..." : "Criar Conta"}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-4 my-6">
          <div className="flex-grow h-px bg-outline-variant/30 dark:bg-white/10"></div>
          <span className="text-[10px] font-bold text-on-surface-variant/40 dark:text-on-surface/40 font-label tracking-widest uppercase">
            OU
          </span>
          <div className="flex-grow h-px bg-outline-variant/30 dark:bg-white/10"></div>
        </div>

        {/* Footer Links */}
        <div className="text-center font-body text-sm text-on-surface-variant dark:text-on-surface/70">
          Já possui uma conta?{" "}
          <button
            onClick={() => onNavigate("login")}
            className="text-primary dark:text-primary font-bold hover:underline transition-all ml-1 cursor-pointer"
          >
            Fazer Login
          </button>
        </div>
      </div>

      {/* Trust Footer */}
      <div className="mt-8 flex flex-col sm:flex-row justify-center items-center gap-4 sm:gap-8 text-on-surface-variant/60 dark:text-on-surface/40 text-center">
        <div className="flex items-center gap-2 text-[10px] font-label uppercase tracking-widest">
          <Shield className="w-4.5 h-4.5 text-primary dark:text-primary" />
          <span>Segurança Criptografada</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-label uppercase tracking-widest">
          <Cloud className="w-4.5 h-4.5 text-primary dark:text-primary" />
          <span>Backup em Nuvem</span>
        </div>
      </div>
    </div>
  );
}
