import React, { useState, useEffect } from "react";
import { Calendar, Scale, Ruler, Info, Save, CheckCircle2, Loader2 } from "lucide-react";
import { MeasurementRecord, UserProfile } from "../types";
import { calculateIMC, getIMCCategory } from "../utils";

interface AddRecordViewProps {
  profile: UserProfile;
  onAddRecord: (date: string, weight: number, height: number) => void;
  latestRecord: MeasurementRecord | null;
}

export default function AddRecordView({ profile, onAddRecord, latestRecord }: AddRecordViewProps) {
  const [date, setDate] = useState("");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState("");

  // Prefill height from profile and date with today's date
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setDate(today);
    if (latestRecord) {
      setHeight(latestRecord.height.toString());
    } else {
      setHeight(profile.height.toString());
    }
  }, [profile, latestRecord]);

  // Live calculation of IMC
  const liveWeight = parseFloat(weight);
  const liveHeight = parseFloat(height);
  const hasLiveInputs = !isNaN(liveWeight) && !isNaN(liveHeight) && liveHeight > 0;
  
  const liveIMC = hasLiveInputs ? calculateIMC(liveWeight, liveHeight) : 0;
  const liveCategory = hasLiveInputs ? getIMCCategory(liveIMC) : "";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsedWeight = parseFloat(weight);
    const parsedHeight = parseFloat(height);

    if (isNaN(parsedWeight) || parsedWeight <= 0) {
      setError("Por favor, insira um peso válido.");
      return;
    }
    if (isNaN(parsedHeight) || parsedHeight <= 0) {
      setError("Por favor, insira uma altura válida.");
      return;
    }
    if (!date) {
      setError("Por favor, selecione uma data.");
      return;
    }

    setIsSubmitting(true);

    // Simulate submission flow
    setTimeout(() => {
      setIsSubmitting(false);
      setShowSuccess(true);
      setError("");
      onAddRecord(date, parsedWeight, parsedHeight);

      // Reset form but keep height
      setWeight("");

      setTimeout(() => {
        setShowSuccess(false);
      }, 2500);
    }, 1200);
  };

  return (
    <div className="w-full max-w-lg mx-auto z-10 animate-fade-in py-2">
      {/* Motivational Header */}
      <div className="text-center mb-10">
        <p className="text-primary dark:text-primary font-label tracking-[0.2em] text-[10px] uppercase mb-3 block">
          Seu progresso importa
        </p>
        <h2 className="text-3xl md:text-4xl font-headline font-bold text-on-surface dark:text-white leading-tight tracking-tight">
          Um passo de cada vez para a sua melhor versão.
        </h2>
      </div>

      {/* Form Card */}
      <div className="glass-panel rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden border border-white dark:border-white/5 bg-surface-container-lowest">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/40 to-transparent"></div>
        
        <form onSubmit={handleSubmit} className="space-y-6 font-body">
          {error && (
            <div className="p-3 bg-error/10 border border-error/20 text-error rounded-lg text-xs font-medium text-center">
              {error}
            </div>
          )}

          {/* Date Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-on-surface-variant dark:text-on-surface/70 ml-1 uppercase tracking-wider">
              Data da Medição
            </label>
            <div className="relative group">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/60 dark:text-primary/60 w-5 h-5 group-focus-within:text-primary dark:group-focus-within:text-primary transition-colors" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-surface-container-low dark:bg-surface-container-highest/10 border border-outline/20 dark:border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-on-surface dark:text-white focus:ring-1 focus:ring-primary dark:focus:ring-primary focus:border-primary dark:focus:border-primary outline-none transition-all placeholder:text-on-surface-variant/40"
                required
              />
            </div>
          </div>

          {/* Measurement Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Weight */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-on-surface-variant dark:text-on-surface/70 ml-1 uppercase tracking-wider">
                Peso (kg)
              </label>
              <div className="relative group">
                <Scale className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/60 dark:text-primary/60 w-5 h-5 group-focus-within:text-primary dark:group-focus-within:text-primary transition-colors" />
                <input
                  type="number"
                  step="0.1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="75.0"
                  className="w-full bg-surface-container-low dark:bg-surface-container-highest/10 border border-outline/20 dark:border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-on-surface dark:text-white focus:ring-1 focus:ring-primary dark:focus:ring-primary focus:border-primary dark:focus:border-primary outline-none transition-all placeholder:text-on-surface-variant/40"
                  required
                />
              </div>
            </div>

            {/* Height */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-on-surface-variant dark:text-on-surface/70 ml-1 uppercase tracking-wider">
                Altura (cm)
              </label>
              <div className="relative group">
                <Ruler className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/60 dark:text-primary/60 w-5 h-5 group-focus-within:text-primary dark:group-focus-within:text-primary transition-colors" />
                <input
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder="175"
                  className="w-full bg-surface-container-low dark:bg-surface-container-highest/10 border border-outline/20 dark:border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-on-surface dark:text-white focus:ring-1 focus:ring-primary dark:focus:ring-primary focus:border-primary dark:focus:border-primary outline-none transition-all placeholder:text-on-surface-variant/40"
                  required
                />
              </div>
            </div>
          </div>

          {/* Live IMC Preview (Appears when filling input) */}
          {hasLiveInputs && (
            <div className="p-4 rounded-xl bg-primary/5 dark:bg-primary/5 border border-primary/20 dark:border-primary/20 flex justify-between items-center animate-fade-in">
              <div>
                <p className="text-xs text-on-surface-variant dark:text-on-surface/70">IMC Estimado</p>
                <p className="text-2xl font-bold text-primary dark:text-primary">{liveIMC.toFixed(1)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-on-surface-variant dark:text-on-surface/70">Classificação</p>
                <p className="text-sm font-bold text-on-surface dark:text-white">{liveCategory}</p>
              </div>
            </div>
          )}

          {/* Information */}
          <div className="p-4 rounded-xl bg-primary/5 dark:bg-primary/5 border border-primary/10 dark:border-white/5 flex items-start gap-3">
            <Info className="text-primary dark:text-primary text-xl flex-shrink-0 w-5 h-5 mt-0.5" />
            <p className="text-[11px] text-on-surface-variant dark:text-on-surface/70 leading-relaxed font-medium">
              Mantenha a consistência registrando suas medidas semanalmente no mesmo horário para resultados mais precisos.
            </p>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting || showSuccess}
            className={`w-full py-4 mt-4 text-on-primary font-bold rounded-xl text-lg flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer shadow-lg hover:brightness-110 ${
              showSuccess
                ? "bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-600 dark:hover:bg-emerald-500"
                : "bg-primary dark:bg-primary dark:text-on-primary neon-glow-primary"
            }`}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Gravando...
              </>
            ) : showSuccess ? (
              <>
                <CheckCircle2 className="w-5 h-5" />
                Salvo com Sucesso!
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Salvar Medição
              </>
            )}
          </button>
        </form>
      </div>

      {/* Quick Stats */}
      <div className="mt-8 grid grid-cols-2 gap-4 font-body">
        <div className="glass-panel py-5 px-4 rounded-2xl text-center shadow-md border border-white dark:border-white/5 bg-surface-container-lowest">
          <p className="text-[9px] font-label text-on-surface-variant dark:text-on-surface/50 uppercase tracking-[0.2em] mb-2 block">
            Último IMC
          </p>
          <p className="text-2xl font-bold text-on-surface dark:text-white">
            {latestRecord ? latestRecord.imc.toFixed(1) : "--"}
          </p>
        </div>
        <div className="glass-panel py-5 px-4 rounded-2xl text-center shadow-md border border-white dark:border-white/5 bg-surface-container-lowest">
          <p className="text-[9px] font-label text-on-surface-variant dark:text-on-surface/50 uppercase tracking-[0.2em] mb-2 block">
            Status
          </p>
          <p className="text-2xl font-bold text-primary dark:text-primary">
            {latestRecord ? latestRecord.category : "--"}
          </p>
        </div>
      </div>
    </div>
  );
}
