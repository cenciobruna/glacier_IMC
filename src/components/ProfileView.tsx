import React, { useState } from "react";
import { User, Mail, Ruler, Heart, Save, LogOut, CheckCircle2, AlertTriangle } from "lucide-react";
import { UserProfile } from "../types";

interface ProfileViewProps {
  profile: UserProfile;
  onUpdateProfile: (updated: UserProfile) => void;
  onLogout: () => void;
  onDeleteAccount: () => Promise<void>;
}

export default function ProfileView({ profile, onUpdateProfile, onLogout, onDeleteAccount }: ProfileViewProps) {
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [height, setHeight] = useState(profile.height.toString());
  const [targetWeight, setTargetWeight] = useState(profile.targetWeight.toString());
  const [isSaving, setIsSaving] = useState(false);
  const [showSavedSuccess, setShowSavedSuccess] = useState(false);
  const [error, setError] = useState("");

  // Deletion states
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    setDeleteError("");
    try {
      await onDeleteAccount();
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/requires-recent-login") {
        setDeleteError("Por segurança, esta ação exige login recente. Por favor, saia da sua conta, entre novamente e tente excluir a conta em seguida.");
      } else {
        setDeleteError("Erro ao excluir conta: " + (err.message || String(err)));
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsedHeight = parseInt(height, 10);
    const parsedTargetWeight = parseFloat(targetWeight);

    if (!name) {
      setError("O nome completo é obrigatório.");
      return;
    }
    if (isNaN(parsedHeight) || parsedHeight <= 0) {
      setError("Insira uma altura válida.");
      return;
    }
    if (isNaN(parsedTargetWeight) || parsedTargetWeight <= 0) {
      setError("Insira uma meta de peso válida.");
      return;
    }

    setIsSaving(true);
    
    setTimeout(() => {
      setIsSaving(false);
      setShowSavedSuccess(true);
      setError("");
      onUpdateProfile({
        name,
        email,
        height: parsedHeight,
        targetWeight: parsedTargetWeight,
      });

      setTimeout(() => {
        setShowSavedSuccess(false);
      }, 2000);
    }, 1000);
  };

  return (
    <div className="w-full max-w-xl mx-auto z-10 animate-fade-in space-y-6">
      {/* Title */}
      <div>
        <h3 className="text-2xl font-bold text-on-surface dark:text-white font-headline">
          Configurações de Perfil
        </h3>
        <p className="text-on-surface-variant dark:text-on-surface/60 text-sm mt-1">
          Atualize suas informações cadastrais e metas de peso.
        </p>
      </div>

      {/* Main Settings Card */}
      <div className="glass-panel rounded-2xl p-6 sm:p-8 shadow-xl border border-white dark:border-white/5 bg-surface-container-lowest">
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-3 bg-error/10 border border-error/20 text-error rounded-lg text-xs font-medium text-center">
              {error}
            </div>
          )}
          
          {/* Form Fields Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 font-body">
            
            {/* Nome Completo */}
            <div className="space-y-2 col-span-1 sm:col-span-2">
              <label className="block text-xs font-semibold text-on-surface-variant dark:text-on-surface/70 uppercase tracking-wider">
                Nome Completo
              </label>
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/60 dark:text-primary/60 w-5 h-5 group-focus-within:text-primary dark:group-focus-within:text-primary transition-colors" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-surface-container-low dark:bg-surface-container-highest/10 border border-outline/20 dark:border-white/10 rounded-xl py-3 pl-11 pr-4 text-sm text-on-surface dark:text-white focus:outline-none focus:ring-1 focus:ring-primary dark:focus:ring-primary transition-all"
                  required
                />
              </div>
            </div>

            {/* Email (Read-Only) */}
            <div className="space-y-2 col-span-1 sm:col-span-2">
              <label className="block text-xs font-semibold text-on-surface-variant dark:text-on-surface/70 uppercase tracking-wider">
                E-mail (Identificação)
              </label>
              <div className="relative group opacity-60">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/50 w-5 h-5" />
                <input
                  type="email"
                  value={email}
                  disabled
                  className="w-full bg-surface-container-low dark:bg-surface-container-highest/5 border border-outline/20 dark:border-white/5 rounded-xl py-3 pl-11 pr-4 text-sm text-on-surface-variant"
                />
              </div>
            </div>

            {/* Altura */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-on-surface-variant dark:text-on-surface/70 uppercase tracking-wider">
                Altura Base (cm)
              </label>
              <div className="relative group">
                <Ruler className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/60 dark:text-primary/60 w-5 h-5" />
                <input
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  className="w-full bg-surface-container-low dark:bg-surface-container-highest/10 border border-outline/20 dark:border-white/10 rounded-xl py-3 pl-11 pr-4 text-sm text-on-surface dark:text-white focus:outline-none focus:ring-1 focus:ring-primary dark:focus:ring-primary transition-all"
                  required
                />
              </div>
            </div>

            {/* Meta de Peso */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-on-surface-variant dark:text-on-surface/70 uppercase tracking-wider">
                Meta de Peso (kg)
              </label>
              <div className="relative group">
                <Heart className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/60 dark:text-primary/60 w-5 h-5" />
                <input
                  type="number"
                  step="0.1"
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(e.target.value)}
                  className="w-full bg-surface-container-low dark:bg-surface-container-highest/10 border border-outline/20 dark:border-white/10 rounded-xl py-3 pl-11 pr-4 text-sm text-on-surface dark:text-white focus:outline-none focus:ring-1 focus:ring-primary dark:focus:ring-primary transition-all"
                  required
                />
              </div>
            </div>

          </div>

          {/* Buttons Block */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-outline-variant/20 dark:border-white/5">
            
            {/* Logout Button */}
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-error/20 hover:bg-error/10 text-error text-sm font-semibold transition-all cursor-pointer w-full sm:w-auto"
            >
              <LogOut className="w-4.5 h-4.5" />
              Sair da Conta
            </button>

            {/* Save Button */}
            <button
              type="submit"
              disabled={isSaving || showSavedSuccess}
              className={`flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-on-primary font-bold text-sm shadow-md transition-all cursor-pointer w-full sm:w-auto ${
                showSavedSuccess
                  ? "bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-600 dark:hover:bg-emerald-500"
                  : "bg-primary dark:bg-primary dark:text-on-primary hover:brightness-110 neon-glow-primary"
              }`}
            >
              {isSaving ? (
                "SALVANDO..."
              ) : showSavedSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Salvo com Sucesso!
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Salvar Alterações
                </>
              )}
            </button>

          </div>
        </form>
      </div>

      {/* Danger Zone (Deletar Conta) */}
      <div className="glass-panel rounded-2xl p-6 sm:p-8 shadow-xl border border-error/25 bg-surface-container-lowest mt-6">
        <h4 className="text-lg font-bold text-error flex items-center gap-2 font-headline">
          <AlertTriangle className="w-5 h-5 text-error" />
          Zona de Perigo
        </h4>
        <p className="text-on-surface-variant dark:text-on-surface/60 text-sm mt-1">
          Ações permanentes e irreversíveis sobre a sua conta.
        </p>

        {!showConfirmDelete ? (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-on-surface-variant/80 dark:text-on-surface/50 max-w-md">
              Ao deletar sua conta, todos os seus dados de perfil, metas de peso e históricos de registros de IMC serão apagados permanentemente do nosso sistema e do banco de dados.
            </p>
            <button
              type="button"
              onClick={() => setShowConfirmDelete(true)}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-error/10 hover:bg-error hover:text-white text-error text-sm font-semibold transition-all cursor-pointer w-full sm:w-auto hover:shadow-md active:scale-95 whitespace-nowrap"
            >
              Excluir Minha Conta
            </button>
          </div>
        ) : (
          <div className="mt-5 p-5 bg-error/5 border border-error/20 rounded-xl space-y-4">
            <p className="text-sm font-semibold text-error">
              Tem certeza absoluta de que deseja excluir sua conta?
            </p>
            <p className="text-xs text-on-surface-variant/80 dark:text-on-surface/60">
              Esta ação não pode ser desfeita. Todos os seus registros serão removidos do Firestore de forma permanente.
            </p>

            {deleteError && (
              <div className="p-3 bg-error/10 border border-error/20 text-error rounded-lg text-xs font-semibold text-center">
                {deleteError}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 py-3 bg-error text-white text-sm font-bold rounded-xl hover:brightness-110 active:scale-95 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeleting ? "EXCLUINDO..." : "SIM, EXCLUIR DEFINITIVAMENTE"}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setShowConfirmDelete(false);
                  setDeleteError("");
                }}
                className="flex-1 py-3 bg-surface-container-highest/25 dark:bg-white/5 border border-outline/20 hover:bg-surface-container-highest/40 dark:hover:bg-white/10 text-on-surface dark:text-white text-sm font-semibold rounded-xl transition-all cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
