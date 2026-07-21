import React, { useState } from "react";
import { Search, Trash2, TrendingDown, TrendingUp, Minus, Calendar, Filter, ArrowUpDown, Eye, Edit2, X, Scale, Ruler, Activity, CheckCircle2 } from "lucide-react";
import { MeasurementRecord, UserProfile } from "../types";
import { formatDateBr } from "../utils";

interface HistoryViewProps {
  records: MeasurementRecord[];
  onDeleteRecord: (id: string) => void;
  onUpdateRecord: (id: string, date: string, weight: number, height: number) => void;
  profile: UserProfile;
}

export default function HistoryView({ records, onDeleteRecord, onUpdateRecord, profile }: HistoryViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"date-desc" | "date-asc" | "weight-desc" | "weight-asc">("date-desc");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleteConfirmDate, setDeleteConfirmDate] = useState<string | null>(null);

  // States for Detail and Edit Modals
  const [selectedDetailRecord, setSelectedDetailRecord] = useState<MeasurementRecord | null>(null);
  const [selectedEditRecord, setSelectedEditRecord] = useState<MeasurementRecord | null>(null);
  const [editWeight, setEditWeight] = useState("");
  const [editHeight, setEditHeight] = useState("");
  const [editDate, setEditDate] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [showEditSuccess, setShowEditSuccess] = useState(false);
  const [editError, setEditError] = useState("");

  // Handle Edit initiation
  const handleStartEdit = (record: MeasurementRecord) => {
    setSelectedEditRecord(record);
    setEditWeight(record.weight.toString());
    setEditHeight(record.height.toString());
    setEditDate(record.date);
    setShowEditSuccess(false);
    setEditError("");
  };

  const handleSaveEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditError("");
    if (!selectedEditRecord) return;
    const parsedWeight = parseFloat(editWeight);
    const parsedHeight = parseFloat(editHeight);

    if (isNaN(parsedWeight) || parsedWeight <= 0) {
      setEditError("Por favor, insira um peso válido.");
      return;
    }
    if (isNaN(parsedHeight) || parsedHeight <= 0) {
      setEditError("Por favor, insira uma altura válida.");
      return;
    }
    if (!editDate) {
      setEditError("Por favor, insira uma data válida.");
      return;
    }

    setIsSavingEdit(true);
    setTimeout(() => {
      onUpdateRecord(selectedEditRecord.id, editDate, parsedWeight, parsedHeight);
      setIsSavingEdit(false);
      setShowEditSuccess(true);
      setEditError("");
      setTimeout(() => {
        setSelectedEditRecord(null);
        setShowEditSuccess(false);
      }, 1000);
    }, 800);
  };

  const getCategoryExplanation = (category: string) => {
    switch (category) {
      case "Abaixo do peso":
        return "Você está abaixo do peso ideal. Recomenda-se consultar um profissional de saúde para avaliação nutricional.";
      case "Saudável":
        return "Parabéns! Seu peso está na faixa saudável. Continue mantendo uma alimentação equilibrada e praticando atividades físicas regulares.";
      case "Sobrepeso":
        return "Você está na faixa de sobrepeso. Adotar hábitos saudáveis de alimentação e aumentar a atividade física diária ajuda a retornar para o peso saudável.";
      case "Obesidade":
        return "Seu IMC atual indica obesidade. É recomendável consultar um médico ou nutricionista para criar um plano saudável e sustentável de reeducação alimentar.";
      default:
        return "";
    }
  };

  // Filter and sort records
  const filteredRecords = records
    .filter((r) => {
      const dateStr = formatDateBr(r.date).toLowerCase();
      const matchesSearch = dateStr.includes(searchTerm.toLowerCase());
      const matchesCategory = filterCategory === "all" || r.category === filterCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === "date-desc") {
        const diff = new Date(b.date).getTime() - new Date(a.date).getTime();
        if (diff !== 0) return diff;
        return (b.createdAt || 0) - (a.createdAt || 0);
      }
      if (sortBy === "date-asc") {
        const diff = new Date(a.date).getTime() - new Date(b.date).getTime();
        if (diff !== 0) return diff;
        return (a.createdAt || 0) - (b.createdAt || 0);
      }
      if (sortBy === "weight-desc") {
        return b.weight - a.weight;
      }
      if (sortBy === "weight-asc") {
        return a.weight - b.weight;
      }
      return 0;
    });

  const getCategoryBadgeClass = (cat: string) => {
    switch (cat) {
      case "Abaixo do peso":
        return "text-amber-500 bg-amber-500/10";
      case "Saudável":
        return "text-emerald-600 bg-emerald-600/10 dark:text-emerald-400 dark:bg-emerald-400/10";
      case "Sobrepeso":
        return "text-orange-500 bg-orange-500/10";
      case "Obesidade":
        return "text-rose-600 bg-rose-600/10 dark:text-rose-400 dark:bg-rose-400/10";
      default:
        return "text-primary bg-primary/10";
    }
  };

  const handleDeleteClick = (id: string, date: string) => {
    setDeleteConfirmId(id);
    setDeleteConfirmDate(date);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmId) {
      onDeleteRecord(deleteConfirmId);
      setDeleteConfirmId(null);
      setDeleteConfirmDate(null);
    }
  };

  const handleCancelDelete = () => {
    setDeleteConfirmId(null);
    setDeleteConfirmDate(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h3 className="text-2xl font-bold text-on-surface dark:text-white font-headline">
          Histórico de Medições
        </h3>
        <p className="text-on-surface-variant dark:text-on-surface/60 text-sm mt-1">
          Gerencie, busque e ordene todos os registros de peso e IMC.
        </p>
      </div>

      {/* Filter and Search Panel */}
      <div className="glass p-5 rounded-2xl flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="relative w-full md:w-72 group">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/50 w-4.5 h-4.5 group-focus-within:text-primary transition-colors" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por data (ex: Out)..."
            className="w-full bg-surface-container-low dark:bg-surface-container-highest/10 border border-outline-variant/30 dark:border-white/5 rounded-xl py-2.5 pl-10 pr-4 text-sm text-on-surface dark:text-white focus:outline-none focus:ring-1 focus:ring-primary dark:focus:ring-primary transition-all"
          />
        </div>

        {/* Filters Grid */}
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto items-stretch sm:items-center">
          {/* Category Filter */}
          <div className="relative flex items-center bg-surface-container-low dark:bg-surface-container-highest/10 border border-outline-variant/30 dark:border-white/5 rounded-xl px-3 py-2 text-sm text-on-surface">
            <Filter className="w-4 h-4 text-on-surface-variant mr-2" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-transparent pr-8 focus:outline-none text-xs font-semibold cursor-pointer border-none p-0 outline-none"
            >
              <option value="all" className="bg-surface dark:bg-surface-container">Todas Classificações</option>
              <option value="Abaixo do peso" className="bg-surface dark:bg-surface-container">Abaixo do peso</option>
              <option value="Saudável" className="bg-surface dark:bg-surface-container">Saudável</option>
              <option value="Sobrepeso" className="bg-surface dark:bg-surface-container">Sobrepeso</option>
              <option value="Obesidade" className="bg-surface dark:bg-surface-container">Obesidade</option>
            </select>
          </div>

          {/* Sorter */}
          <div className="relative flex items-center bg-surface-container-low dark:bg-surface-container-highest/10 border border-outline-variant/30 dark:border-white/5 rounded-xl px-3 py-2 text-sm text-on-surface">
            <ArrowUpDown className="w-4 h-4 text-on-surface-variant mr-2" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent pr-8 focus:outline-none text-xs font-semibold cursor-pointer border-none p-0 outline-none"
            >
              <option value="date-desc" className="bg-surface dark:bg-surface-container">Mais Recente primeiro</option>
              <option value="date-asc" className="bg-surface dark:bg-surface-container">Mais Antigo primeiro</option>
              <option value="weight-desc" className="bg-surface dark:bg-surface-container">Maior Peso</option>
              <option value="weight-asc" className="bg-surface dark:bg-surface-container">Menor Peso</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Records Container */}
      {filteredRecords.length === 0 ? (
        <div className="glass p-12 text-center text-on-surface-variant dark:text-on-surface/50 rounded-2xl flex flex-col items-center justify-center gap-3">
          <Calendar className="w-10 h-10 text-primary/30" />
          <p className="font-semibold text-sm">Nenhum registro encontrado</p>
          <p className="text-xs max-w-sm">
            Não encontramos medições correspondentes aos critérios aplicados. Experimente alterar sua busca ou adicione uma nova medição.
          </p>
        </div>
      ) : (
        <>
          {/* Table view for Desktop */}
          <div className="hidden md:block glass rounded-2xl overflow-hidden shadow-sm border-primary/10">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-on-surface-variant dark:text-on-surface/50 font-bold text-[10px] uppercase tracking-widest bg-surface-container-low/30 dark:bg-surface-container-high/10 border-b border-outline-variant/10">
                  <th className="px-6 py-4 font-bold">Data</th>
                  <th className="px-6 py-4 font-bold">Peso (kg)</th>
                  <th className="px-6 py-4 font-bold">Altura (m)</th>
                  <th className="px-6 py-4 font-bold">IMC</th>
                  <th className="px-6 py-4 font-bold">Classificação</th>
                  <th className="px-6 py-4 font-bold">Tendência</th>
                  <th className="px-6 py-4 font-bold text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10 dark:divide-white/5">
                {filteredRecords.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-primary/[0.01] dark:hover:bg-white/[0.01] transition-colors group"
                  >
                    <td className="px-6 py-4 text-sm text-on-surface dark:text-on-surface-variant font-medium">
                      {formatDateBr(r.date)}
                    </td>
                    <td className="px-6 py-4 text-sm text-on-surface dark:text-white font-bold">
                      {r.weight.toFixed(1)}
                    </td>
                    <td className="px-6 py-4 text-sm text-on-surface dark:text-on-surface-variant">
                      {(r.height / 100).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-sm text-primary dark:text-primary font-extrabold">
                      {r.imc.toFixed(1)}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${getCategoryBadgeClass(r.category)}`}>
                        {r.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {r.trend === "down" ? (
                        <span className="text-emerald-500 dark:text-emerald-400 flex items-center gap-1 text-xs font-semibold">
                          <TrendingDown className="w-4 h-4" /> Baixou
                        </span>
                      ) : r.trend === "up" ? (
                        <span className="text-rose-500 dark:text-rose-400 flex items-center gap-1 text-xs font-semibold">
                          <TrendingUp className="w-4 h-4" /> Subiu
                        </span>
                      ) : (
                        <span className="text-on-surface-variant/50 dark:text-on-surface/40 flex items-center gap-1 text-xs">
                          <Minus className="w-4 h-4" /> Estável
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setSelectedDetailRecord(r)}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary dark:hover:text-primary dark:text-on-surface-variant hover:bg-primary/10 transition-colors cursor-pointer"
                          title="Visualizar detalhes"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleStartEdit(r)}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:text-amber-500 dark:hover:text-amber-400 dark:text-on-surface-variant hover:bg-amber-500/10 transition-colors cursor-pointer"
                          title="Editar medição"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(r.id, r.date)}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:text-error dark:hover:text-error dark:text-on-surface-variant hover:bg-error/10 transition-colors cursor-pointer"
                          title="Excluir medição"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards View for Mobile */}
          <div className="md:hidden space-y-4">
            {filteredRecords.map((r) => (
              <div key={r.id} className="glass p-5 rounded-xl shadow-sm border border-outline-variant/10 space-y-3 relative">
                <div className="space-y-1">
                  <p className="text-xs text-on-surface-variant dark:text-on-surface/50 font-bold tracking-wider uppercase">
                    Data da Medição
                  </p>
                  <p className="text-base font-bold text-on-surface dark:text-white">
                    {formatDateBr(r.date)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-outline-variant/20 dark:border-white/5">
                  <div>
                    <p className="text-[10px] text-on-surface-variant dark:text-on-surface/50 uppercase tracking-widest font-semibold">
                      Peso
                    </p>
                    <p className="text-sm font-extrabold text-on-surface dark:text-white">
                      {r.weight.toFixed(1)} kg
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-on-surface-variant dark:text-on-surface/50 uppercase tracking-widest font-semibold">
                      IMC
                    </p>
                    <p className="text-sm font-extrabold text-primary dark:text-primary">
                      {r.imc.toFixed(1)}
                    </p>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-outline-variant/20 dark:border-white/5">
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${getCategoryBadgeClass(r.category)}`}>
                    {r.category}
                  </span>
                  
                  <div>
                    {r.trend === "down" ? (
                      <span className="text-emerald-500 dark:text-emerald-400 flex items-center gap-1 text-xs font-bold">
                        <TrendingDown className="w-4 h-4" /> Baixou
                      </span>
                    ) : r.trend === "up" ? (
                      <span className="text-rose-500 dark:text-rose-400 flex items-center gap-1 text-xs font-bold">
                        <TrendingUp className="w-4 h-4" /> Subiu
                      </span>
                    ) : (
                      <span className="text-on-surface-variant/50 dark:text-on-surface/40 flex items-center gap-1 text-xs">
                        <Minus className="w-4 h-4" /> Estável
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions row for Mobile */}
                <div className="flex gap-2 pt-3 border-t border-outline-variant/20 dark:border-white/5">
                  <button
                    onClick={() => setSelectedDetailRecord(r)}
                    className="flex-1 py-1.5 rounded-lg border border-outline-variant/30 text-xs font-bold text-on-surface-variant hover:bg-surface-container flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
                  >
                    <Eye className="w-3.5 h-3.5" /> Detalhes
                  </button>
                  <button
                    onClick={() => handleStartEdit(r)}
                    className="flex-1 py-1.5 rounded-lg border border-amber-500/20 text-xs font-bold text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Editar
                  </button>
                  <button
                    onClick={() => handleDeleteClick(r.id, r.date)}
                    className="py-1.5 px-3 rounded-lg border border-error/20 text-xs font-bold text-error hover:bg-error/10 flex items-center justify-center cursor-pointer active:scale-95 transition-all"
                    title="Excluir"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Custom Confirmation Modal */}
      {deleteConfirmId && deleteConfirmDate && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 text-center">
          <div className="glass-panel p-6 max-w-sm w-full rounded-2xl shadow-2xl border border-primary/20 bg-surface-container-lowest animate-fade-in">
            <h4 className="text-lg font-bold text-on-surface dark:text-white font-headline mb-2">
              Confirmar Exclusão
            </h4>
            <p className="text-sm text-on-surface-variant dark:text-on-surface/70 mb-6">
              Tem certeza de que deseja excluir permanentemente o registro de{" "}
              <span className="font-extrabold text-primary dark:text-primary">
                {formatDateBr(deleteConfirmDate)}
              </span>
              ? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={handleCancelDelete}
                className="px-4 py-2.5 rounded-xl border border-outline-variant/30 text-xs font-bold text-on-surface-variant hover:bg-surface-container-low transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 rounded-xl bg-error text-white text-xs font-bold hover:bg-error-container transition-all cursor-pointer shadow-md"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail View Modal */}
      {selectedDetailRecord && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-panel p-6 max-w-md w-full rounded-2xl shadow-2xl border border-primary/20 bg-surface-container-lowest animate-fade-in text-left relative">
            <button
              onClick={() => setSelectedDetailRecord(null)}
              className="absolute right-4 top-4 p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              title="Fechar"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5 border-b border-outline-variant/15 pb-4">
              <Activity className="w-6 h-6 text-primary" />
              <div>
                <h4 className="text-lg font-bold text-on-surface dark:text-white font-headline">
                  Detalhes da Medição
                </h4>
                <p className="text-xs text-on-surface-variant/70 dark:text-on-surface/50">
                  Registrado para {formatDateBr(selectedDetailRecord.date)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-5">
              {/* Peso */}
              <div className="bg-surface-container-low/40 dark:bg-surface-container-high/10 p-4 rounded-xl border border-outline-variant/10">
                <span className="text-on-surface-variant dark:text-on-surface/50 text-[10px] font-bold tracking-widest uppercase flex items-center gap-1.5 mb-1">
                  <Scale className="w-3.5 h-3.5 text-primary" />
                  Peso
                </span>
                <p className="text-xl font-black text-on-surface dark:text-white">
                  {selectedDetailRecord.weight.toFixed(1)} <span className="text-xs font-normal">kg</span>
                </p>
              </div>

              {/* Altura */}
              <div className="bg-surface-container-low/40 dark:bg-surface-container-high/10 p-4 rounded-xl border border-outline-variant/10">
                <span className="text-on-surface-variant dark:text-on-surface/50 text-[10px] font-bold tracking-widest uppercase flex items-center gap-1.5 mb-1">
                  <Ruler className="w-3.5 h-3.5 text-primary" />
                  Altura
                </span>
                <p className="text-xl font-black text-on-surface dark:text-white">
                  {(selectedDetailRecord.height / 100).toFixed(2)} <span className="text-xs font-normal">m</span>
                </p>
              </div>

              {/* IMC */}
              <div className="bg-surface-container-low/40 dark:bg-surface-container-high/10 p-4 rounded-xl border border-outline-variant/10">
                <span className="text-on-surface-variant dark:text-on-surface/50 text-[10px] font-bold tracking-widest uppercase flex items-center gap-1.5 mb-1">
                  <Activity className="w-3.5 h-3.5 text-primary" />
                  IMC
                </span>
                <p className="text-xl font-black text-primary dark:text-primary">
                  {selectedDetailRecord.imc.toFixed(1)}
                </p>
              </div>

              {/* Classificação */}
              <div className="bg-surface-container-low/40 dark:bg-surface-container-high/10 p-4 rounded-xl border border-outline-variant/10 flex flex-col justify-between">
                <span className="text-on-surface-variant dark:text-on-surface/50 text-[10px] font-bold tracking-widest uppercase flex items-center gap-1.5 mb-1">
                  Classificação
                </span>
                <span className={`text-[10px] inline-block px-2.5 py-1 rounded-full font-bold uppercase tracking-wider text-center ${getCategoryBadgeClass(selectedDetailRecord.category)}`}>
                  {selectedDetailRecord.category}
                </span>
              </div>
            </div>

            {/* Explanation box */}
            <div className="bg-primary/5 dark:bg-white/[0.02] p-4 rounded-xl border border-primary/10 mb-5">
              <p className="text-xs text-on-surface dark:text-on-surface-variant leading-relaxed">
                {getCategoryExplanation(selectedDetailRecord.category)}
              </p>
            </div>

            {/* Goal feedback */}
            <div className="text-xs text-on-surface-variant dark:text-on-surface/70 space-y-2 border-t border-outline-variant/15 pt-4">
              <p className="flex items-center gap-2">
                <span className="font-bold">Meta Definida:</span> {profile.targetWeight.toFixed(1)} kg
              </p>
              {(() => {
                const diff = selectedDetailRecord.weight - profile.targetWeight;
                if (diff > 0) {
                  return (
                    <p className="text-amber-600 dark:text-amber-400 font-semibold">
                      Faltam {diff.toFixed(1)} kg para atingir sua meta de peso.
                    </p>
                  );
                } else if (diff === 0) {
                  return (
                    <p className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Você está exatamente na sua meta de peso!
                    </p>
                  );
                } else {
                  return (
                    <p className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Meta superada! Você está {Math.abs(diff).toFixed(1)} kg abaixo da meta original.
                    </p>
                  );
                }
              })()}
              <p className="flex items-center gap-1.5 text-[11px] text-on-surface-variant/60 dark:text-on-surface/40 pt-1">
                Evolução na data:{" "}
                {selectedDetailRecord.trend === "down" ? (
                  <span className="text-emerald-500 font-bold flex items-center gap-0.5">
                    <TrendingDown className="w-3.5 h-3.5" /> Baixou em relação à anterior
                  </span>
                ) : selectedDetailRecord.trend === "up" ? (
                  <span className="text-rose-500 font-bold flex items-center gap-0.5">
                    <TrendingUp className="w-3.5 h-3.5" /> Subiu em relação à anterior
                  </span>
                ) : (
                  <span className="text-on-surface-variant/50">Estável</span>
                )}
              </p>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedDetailRecord(null)}
                className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all cursor-pointer shadow-md"
              >
                Fechar Detalhes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Record Modal */}
      {selectedEditRecord && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-panel p-6 max-w-sm w-full rounded-2xl shadow-2xl border border-amber-500/20 bg-surface-container-lowest animate-fade-in text-left relative">
            <button
              onClick={() => setSelectedEditRecord(null)}
              className="absolute right-4 top-4 p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              title="Fechar"
              disabled={isSavingEdit}
            >
              <X className="w-5 h-5" />
            </button>

            {showEditSuccess ? (
              <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-12 h-12 bg-emerald-500/10 dark:bg-emerald-400/10 text-emerald-500 rounded-full flex items-center justify-center shadow-inner">
                  <CheckCircle2 className="w-6 h-6 animate-pulse" />
                </div>
                <h4 className="text-lg font-bold text-on-surface dark:text-white font-headline">
                  Alterado com sucesso!
                </h4>
                <p className="text-xs text-on-surface-variant dark:text-on-surface/60">
                  O registro foi atualizado e as métricas foram recalculadas.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSaveEditSubmit} className="space-y-4">
                <div className="flex items-center gap-3 mb-2 border-b border-outline-variant/15 pb-3">
                  <Edit2 className="w-5 h-5 text-amber-500" />
                  <h4 className="text-lg font-bold text-on-surface dark:text-white font-headline">
                    Editar Medição
                  </h4>
                </div>

                {editError && (
                  <div className="p-2.5 bg-error/10 border border-error/20 text-error rounded-lg text-xs font-medium text-center">
                    {editError}
                  </div>
                )}

                <div className="space-y-4">
                  {/* Date Input */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-on-surface-variant dark:text-on-surface/60 uppercase tracking-wider block">
                      Data da Medição
                    </label>
                    <input
                      type="date"
                      required
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-outline-variant/30 focus:border-primary focus:outline-none text-sm bg-surface-container-low dark:bg-surface-container-high/20 text-on-surface dark:text-white"
                    />
                  </div>

                  {/* Weight Input */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-on-surface-variant dark:text-on-surface/60 uppercase tracking-wider block">
                      Peso (kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      min="1"
                      max="400"
                      value={editWeight}
                      onChange={(e) => setEditWeight(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-outline-variant/30 focus:border-primary focus:outline-none text-sm bg-surface-container-low dark:bg-surface-container-high/20 text-on-surface dark:text-white font-semibold"
                      placeholder="Ex: 75.5"
                    />
                  </div>

                  {/* Height Input */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-on-surface-variant dark:text-on-surface/60 uppercase tracking-wider block">
                      Altura (cm)
                    </label>
                    <input
                      type="number"
                      step="1"
                      required
                      min="50"
                      max="300"
                      value={editHeight}
                      onChange={(e) => setEditHeight(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-outline-variant/30 focus:border-primary focus:outline-none text-sm bg-surface-container-low dark:bg-surface-container-high/20 text-on-surface dark:text-white font-semibold"
                      placeholder="Ex: 175"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-4 justify-end border-t border-outline-variant/15">
                  <button
                    type="button"
                    onClick={() => setSelectedEditRecord(null)}
                    disabled={isSavingEdit}
                    className="px-4 py-2.5 rounded-xl border border-outline-variant/30 text-xs font-bold text-on-surface-variant hover:bg-surface-container-low transition-all cursor-pointer disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingEdit}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-all cursor-pointer shadow-md disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {isSavingEdit ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white/35 border-t-white rounded-full animate-spin"></span>
                        Salvando...
                      </>
                    ) : (
                      "Salvar Alterações"
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
