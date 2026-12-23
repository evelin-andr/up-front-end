import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Plus,
  Phone,
  Mail,
  CreditCard,
  AtSign,
  BookOpen,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
  Paperclip,
  FileText,
  ExternalLink,
} from 'lucide-react';
import {
  createPatientEvolution,
  deletePatientUser,
  listAppointments,
  listPatientEvolutions,
  resolveMediaUrl,
  updatePatientUser,
} from './api';

function getInitials(nome) {
  const parts = String(nome || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function normalizarPaciente(raw) {
  if (!raw) return {};
  return {
    ...raw,
    id: raw.id,
    nome: raw.nome || raw.full_name || '',
    username: raw.username || '',
    email: raw.email || '',
    telefone: raw.telefone || raw.phone || '',
    cpf: raw.cpf || '',
    idade: raw.idade ?? raw.age ?? '',
    escolaridade: raw.escolaridade || raw.education_level || '',
  };
}

function normalizarEvolucao(item, idx = 0) {
  const rawAttachmentUrl =
    item.attachment_url || item.file_url || item.anexo_url || item.url || null;
  const attachmentUrl = rawAttachmentUrl ? resolveMediaUrl(rawAttachmentUrl) : null;
  const attachmentName =
    item.attachment_name ||
    item.anexo ||
    (rawAttachmentUrl ? String(rawAttachmentUrl).split('/').pop() : null);

  return {
    id: item.id ?? idx + 1,
    date:
      item.date ||
      (item.created_at
        ? new Date(item.created_at).toLocaleDateString('pt-BR')
        : new Date().toLocaleDateString('pt-BR')),
    time:
      item.time ||
      (item.created_at
        ? new Date(item.created_at).toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
          })
        : '--:--'),
    content: item.content || '',
    professional: item.professional_name || item.professional || 'Profissional',
    anexo: attachmentName,
    anexoUrl: attachmentUrl,
  };
}

export default function DetalhePaciente({
  patient,
  onNavigate,
  onUpdatePatient,
  onDeletePatient,
}) {
  const [activeTab, setActiveTab] = useState('dados');
  const [evolucoes, setEvolucoes] = useState([]);
  const [historicoConsultas, setHistoricoConsultas] = useState([]);
  const [loadingHistorico, setLoadingHistorico] = useState(false);

  const [novaEvolucao, setNovaEvolucao] = useState('');
  const [anexoArquivo, setAnexoArquivo] = useState(null);
  const [showModalEvolucao, setShowModalEvolucao] = useState(false);
  const [salvandoEvolucao, setSalvandoEvolucao] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState('');

  const [pacienteEditando, setPacienteEditando] = useState(() => normalizarPaciente(patient));

  useEffect(() => {
    setPacienteEditando(normalizarPaciente(patient));
  }, [patient]);

  const currentPatient = normalizarPaciente(patient || pacienteEditando);

  const carregarDetalhes = async (patientId) => {
    if (!patientId) return;
    setLoadingHistorico(true);
    try {
      const [evosRes, apptsDirectRes] = await Promise.all([
        listPatientEvolutions(patientId).catch(() => []),
        listAppointments({ patient_id: patientId }).catch(() => []),
      ]);

      let apptsList = Array.isArray(apptsDirectRes) ? apptsDirectRes : [];
      if (apptsList.length === 0) {
        const allAppts = await listAppointments().catch(() => []);
        if (Array.isArray(allAppts)) {
          const targetId = String(patientId);
          apptsList = allAppts.filter((a) =>
            [a.patient_id, a.client_id, a.dependent_id, a.user_id]
              .filter((v) => v !== null && v !== undefined)
              .some((v) => String(v) === targetId)
          );
        }
      }

      const evosList = Array.isArray(evosRes)
        ? evosRes
        : Array.isArray(evosRes?.items)
        ? evosRes.items
        : [];

      setEvolucoes(evosList.map(normalizarEvolucao));
      setHistoricoConsultas(apptsList);
    } finally {
      setLoadingHistorico(false);
    }
  };

  useEffect(() => {
    if (!currentPatient?.id) return;
    let active = true;

    carregarDetalhes(currentPatient.id).catch(() => {
      if (active) setLoadingHistorico(false);
    });

    return () => {
      active = false;
    };
  }, [currentPatient.id]);

  const handleSalvarEvolucao = async (e) => {
    e.preventDefault();
    if (!novaEvolucao.trim() || salvandoEvolucao) return;
    if (!currentPatient?.id) {
      setErro('ID do paciente não encontrado para salvar a evolução.');
      return;
    }

    setErro('');
    setSalvandoEvolucao(true);

    try {
      const criado = await createPatientEvolution(currentPatient.id, {
        content: novaEvolucao.trim(),
        file: anexoArquivo,
      });

      const nova = normalizarEvolucao(
        criado && typeof criado === 'object'
          ? {
              ...criado,
              content: criado.content || novaEvolucao.trim(),
              attachment_name:
                criado.attachment_name || criado.anexo || (anexoArquivo ? anexoArquivo.name : null),
            }
          : {
              id: Date.now(),
              content: novaEvolucao.trim(),
              attachment_name: anexoArquivo ? anexoArquivo.name : null,
            }
      );

      setEvolucoes((prev) => [nova, ...prev]);
      setNovaEvolucao('');
      setAnexoArquivo(null);
      setShowModalEvolucao(false);
    } catch (err) {
      setErro(err.message || 'Não foi possível salvar a evolução.');
    } finally {
      setSalvandoEvolucao(false);
    }
  };

  const handleSalvarEdicao = async (e) => {
    e.preventDefault();
    setErro('');
    setSalvandoEdicao(true);

    try {
      const payload = {};
      if (pacienteEditando.nome?.trim()) payload.full_name = pacienteEditando.nome.trim();
      if (pacienteEditando.username?.trim()) payload.username = pacienteEditando.username.trim();
      if (pacienteEditando.email?.trim()) payload.email = pacienteEditando.email.trim();
      if (pacienteEditando.telefone?.trim()) {
        payload.phone = pacienteEditando.telefone.replace(/\D/g, '');
      }
      if (pacienteEditando.cpf?.trim()) {
        payload.cpf = pacienteEditando.cpf.replace(/\D/g, '');
      }
      if (pacienteEditando.idade !== '' && pacienteEditando.idade !== undefined) {
        payload.age = Number(pacienteEditando.idade);
      }
      if (pacienteEditando.escolaridade?.trim()) {
        payload.education_level = pacienteEditando.escolaridade.trim();
      }

      let atualizado = { ...pacienteEditando };
      if (currentPatient.id) {
        const resp = await updatePatientUser(currentPatient.id, payload);
        if (resp) {
          atualizado = normalizarPaciente({ ...pacienteEditando, ...resp });
        }
      }

      if (onUpdatePatient) {
        onUpdatePatient(atualizado);
      }
      setPacienteEditando(atualizado);
      setIsEditing(false);
    } catch (err) {
      setErro(err.message || 'Não foi possível atualizar os dados do paciente.');
    } finally {
      setSalvandoEdicao(false);
    }
  };

  const handleConfirmarExclusao = async () => {
    if (!currentPatient?.id || excluindo) return;
    setErro('');
    setExcluindo(true);

    try {
      await deletePatientUser(currentPatient.id);
      if (onDeletePatient) {
        onDeletePatient(currentPatient.id);
      }
      setIsDeleting(false);
      onNavigate && onNavigate('pacientes');
    } catch (err) {
      setErro(err.message || 'Não foi possível excluir o paciente.');
    } finally {
      setExcluindo(false);
    }
  };

  const initials = getInitials(currentPatient.nome);

  return (
    <div
      className="min-h-app bg-[#FAF3EC] text-gray-800 flex flex-col justify-between w-full notranslate"
      translate="no"
    >
      <div className="w-full min-h-app bg-[#FAF3EC] flex flex-col justify-between relative overflow-x-hidden pb-20 md:pb-8">
        {/* Header Fixo */}
        <header className="bg-white px-6 md:px-12 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 z-10 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('pacientes')}
              className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-full transition cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-semibold text-gray-900 text-base md:text-lg">Ficha do Paciente</h1>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 md:px-12 py-6 space-y-6 overflow-y-auto">
          {erro && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs md:text-sm font-semibold">
              {erro}
            </div>
          )}

          {/* Cartão de Identificação do Paciente */}
          <div className="bg-white p-5 md:p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                aria-label={currentPatient.nome || 'Paciente'}
                className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-emerald-50 text-[#1b5e3a] border-2 border-[#1b5e3a] flex items-center justify-center font-bold text-xl md:text-2xl shrink-0 select-none"
              >
                {initials}
              </div>
              <div>
                <h2 className="text-lg md:text-xl font-bold text-gray-900">
                  {currentPatient.nome || 'Paciente'}
                </h2>
                <p className="text-xs md:text-sm text-gray-500 mt-0.5">
                  {currentPatient.idade ? `${currentPatient.idade} anos` : 'Idade não informada'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="button"
                onClick={() => {
                  setPacienteEditando(normalizarPaciente(currentPatient));
                  setIsEditing(true);
                }}
                title="Editar Paciente"
                className="p-2.5 bg-emerald-50 text-[#1b5e3a] hover:bg-emerald-100 rounded-xl transition flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
                <span className="hidden md:inline">Editar</span>
              </button>
              <button
                type="button"
                onClick={() => setIsDeleting(true)}
                title="Excluir Paciente"
                className="p-2.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl transition flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden md:inline">Excluir</span>
              </button>
            </div>
          </div>

          {/* Abas Internas */}
          <div className="flex border-b border-gray-200 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('dados')}
              className={`pb-3 px-4 text-xs md:text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
                activeTab === 'dados'
                  ? 'border-[#1b5e3a] text-[#1b5e3a]'
                  : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              Dados Pessoais
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('historico')}
              className={`pb-3 px-4 text-xs md:text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
                activeTab === 'historico'
                  ? 'border-[#1b5e3a] text-[#1b5e3a]'
                  : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              Histórico de Consultas ({historicoConsultas.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('evolucoes')}
              className={`pb-3 px-4 text-xs md:text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
                activeTab === 'evolucoes'
                  ? 'border-[#1b5e3a] text-[#1b5e3a]'
                  : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              Evoluções ({evolucoes.length})
            </button>
          </div>

          {/* CONTEÚDO DA ABA: DADOS PESSOAIS */}
          {activeTab === 'dados' && (
            <div className="bg-white p-5 md:p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4 text-xs md:text-sm">
              <div className="flex items-center justify-between border-b border-gray-50 pb-3">
                <span className="text-gray-400 font-medium flex items-center gap-2">
                  <AtSign className="w-4 h-4 text-gray-400" /> Nome de Utilizador
                </span>
                <span className="font-bold text-gray-800">
                  {currentPatient.username ? `@${currentPatient.username}` : 'Não informado'}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-gray-50 pb-3">
                <span className="text-gray-400 font-medium flex items-center gap-2">
                  <Mail className="w-4 h-4 text-gray-400" /> E-mail de Acesso
                </span>
                <span className="font-bold text-gray-800">
                  {currentPatient.email || 'Não informado'}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-gray-50 pb-3">
                <span className="text-gray-400 font-medium flex items-center gap-2">
                  <Phone className="w-4 h-4 text-gray-400" /> Telefone / WhatsApp
                </span>
                <span className="font-bold text-gray-800">
                  {currentPatient.telefone || 'Não informado'}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-gray-50 pb-3">
                <span className="text-gray-400 font-medium flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-gray-400" /> CPF
                </span>
                <span className="font-bold text-gray-800">
                  {currentPatient.cpf || 'Não informado'}
                </span>
              </div>

              <div className="flex items-center justify-between pb-1">
                <span className="text-gray-400 font-medium flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-gray-400" /> Escolaridade
                </span>
                <span className="font-bold text-gray-800">
                  {currentPatient.escolaridade || 'Não informada'}
                </span>
              </div>
            </div>
          )}

          {/* CONTEÚDO DA ABA: HISTÓRICO DE CONSULTAS */}
          {activeTab === 'historico' && (
            <div className="space-y-3">
              {loadingHistorico ? (
                <div className="bg-white p-6 rounded-2xl border border-gray-100 text-xs text-gray-400 text-center">
                  Carregando histórico de consultas...
                </div>
              ) : historicoConsultas.length === 0 ? (
                <div className="bg-white p-6 rounded-2xl border border-gray-100 text-xs text-gray-400 text-center">
                  Nenhuma consulta registrada para este paciente.
                </div>
              ) : (
                historicoConsultas.map((consulta, idx) => {
                  const statusLower = String(consulta.status || '').toLowerCase();
                  const isCancelado =
                    statusLower === 'cancelado' ||
                    statusLower === 'cancelled' ||
                    statusLower === 'canceled';
                  const isRealizado =
                    statusLower === 'realizado' ||
                    statusLower === 'concluido' ||
                    statusLower === 'concluído';
                  const badgeStyle = isCancelado
                    ? 'bg-red-50 text-red-600'
                    : isRealizado
                    ? 'bg-emerald-50 text-[#1b5e3a]'
                    : 'bg-amber-50 text-amber-700';

                  return (
                    <div
                      key={consulta.id ?? idx}
                      className="bg-white p-4 md:p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between gap-3"
                    >
                      <div>
                        <h4 className="text-xs md:text-sm font-bold text-gray-800">
                          {consulta.appointment_type?.name ||
                            consulta.type ||
                            'Atendimento Psicopedagógico'}
                        </h4>
                        <p className="text-[11px] md:text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-emerald-600" />
                          {consulta.date_time
                            ? new Date(consulta.date_time).toLocaleString('pt-BR', {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              })
                            : consulta.date || 'Data a confirmar'}{' '}
                          - {consulta.modality || 'Presencial'}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] md:text-xs px-3 py-1 rounded-full font-bold capitalize shrink-0 ${badgeStyle}`}
                      >
                        {consulta.status || 'Confirmado'}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* CONTEÚDO DA ABA: EVOLUÇÕES */}
          {activeTab === 'evolucoes' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setShowModalEvolucao(true)}
                className="w-full bg-[#1b5e3a] text-white py-3.5 rounded-2xl font-bold text-xs md:text-sm hover:bg-[#14472c] transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Adicionar Nova Evolução
              </button>

              <div className="space-y-3">
                {evolucoes.length === 0 ? (
                  <div className="bg-white p-6 rounded-2xl border border-gray-100 text-xs text-gray-400 text-center">
                    Nenhuma evolução registrada até o momento.
                  </div>
                ) : (
                  evolucoes.map((evo) => (
                    <div
                      key={evo.id}
                      className="bg-white p-4 md:p-5 rounded-2xl border border-gray-100 shadow-sm space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs md:text-sm text-gray-400 border-b border-gray-50 pb-2">
                        <span className="font-bold text-[#1b5e3a]">{evo.professional}</span>
                        <span>
                          {evo.date} às {evo.time}
                        </span>
                      </div>
                      <p className="text-xs md:text-sm text-gray-700 leading-relaxed">
                        {evo.content}
                      </p>
                      {evo.anexo && (
                        <div className="pt-2 mt-1 border-t border-gray-50">
                          {evo.anexoUrl ? (
                            <a
                              href={evo.anexoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-[11px] md:text-xs text-[#1b5e3a] font-semibold hover:underline"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span className="truncate">Abrir anexo: {evo.anexo}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <div className="flex items-center gap-2 text-[11px] md:text-xs text-gray-400 font-medium">
                              <FileText className="w-3.5 h-3.5" />
                              <span className="truncate">Anexo: {evo.anexo} (sem URL no servidor)</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </main>

        {/* MODAL DE EDIÇÃO DO PACIENTE */}
        {isEditing && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-lg p-6 md:p-8 rounded-3xl shadow-xl space-y-4 border border-gray-100 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900 text-sm md:text-base">Editar Paciente</h3>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSalvarEdicao} className="space-y-3 text-xs md:text-sm">
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Nome Completo</label>
                  <input
                    type="text"
                    required
                    value={pacienteEditando.nome || ''}
                    onChange={(e) =>
                      setPacienteEditando({ ...pacienteEditando, nome: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#1b5e3a]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Nome de Utilizador
                  </label>
                  <input
                    type="text"
                    required
                    value={pacienteEditando.username || ''}
                    onChange={(e) =>
                      setPacienteEditando({ ...pacienteEditando, username: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#1b5e3a]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-600 mb-1">E-mail de Acesso</label>
                  <input
                    type="email"
                    required
                    value={pacienteEditando.email || ''}
                    onChange={(e) =>
                      setPacienteEditando({ ...pacienteEditando, email: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#1b5e3a]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">Idade</label>
                    <input
                      type="number"
                      required
                      value={pacienteEditando.idade || ''}
                      onChange={(e) =>
                        setPacienteEditando({
                          ...pacienteEditando,
                          idade: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#1b5e3a]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">Escolaridade</label>
                    <input
                      type="text"
                      value={pacienteEditando.escolaridade || ''}
                      onChange={(e) =>
                        setPacienteEditando({ ...pacienteEditando, escolaridade: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#1b5e3a]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Telefone</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={pacienteEditando.telefone || ''}
                    onChange={(e) =>
                      setPacienteEditando({ ...pacienteEditando, telefone: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#1b5e3a]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-600 mb-1">CPF</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={pacienteEditando.cpf || ''}
                    onChange={(e) =>
                      setPacienteEditando({ ...pacienteEditando, cpf: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#1b5e3a]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3">
                  <button
                    type="button"
                    disabled={salvandoEdicao}
                    onClick={() => setIsEditing(false)}
                    className="w-full py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={salvandoEdicao}
                    className="w-full py-3 bg-[#1b5e3a] text-white font-bold rounded-xl hover:bg-[#14472c] disabled:opacity-60 transition shadow-sm cursor-pointer"
                  >
                    {salvandoEdicao ? 'Salvando...' : 'Salvar Alterações'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO */}
        {isDeleting && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-center border border-gray-100">
              <div className="w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-gray-900">Excluir Paciente?</h3>
                <p className="text-xs text-gray-500">
                  Tem certeza que deseja remover{' '}
                  <span className="font-bold text-gray-700">{currentPatient.nome}</span>? Essa ação
                  não poderá ser desfeita.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={excluindo}
                  onClick={() => setIsDeleting(false)}
                  className="w-full py-3 bg-gray-100 text-gray-700 font-bold text-xs rounded-xl hover:bg-gray-200 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={excluindo}
                  onClick={handleConfirmarExclusao}
                  className="w-full py-3 bg-red-600 text-white font-bold text-xs rounded-xl hover:bg-red-700 disabled:opacity-60 transition shadow-sm cursor-pointer"
                >
                  {excluindo ? 'Excluindo...' : 'Sim, excluir'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal para Adicionar Nova Evolução */}
        {showModalEvolucao && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-30 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md p-6 rounded-3xl shadow-xl space-y-4 border border-gray-100">
              <h3 className="font-bold text-gray-900 text-sm md:text-base">
                Nova Evolução de Atendimento
              </h3>

              <form onSubmit={handleSalvarEvolucao} className="space-y-3">
                <textarea
                  rows="4"
                  placeholder="Escreva aqui as observações da sessão, avanços e pontos de atenção..."
                  value={novaEvolucao}
                  onChange={(e) => setNovaEvolucao(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-gray-200 text-xs md:text-sm focus:outline-none focus:border-[#1b5e3a] transition resize-none"
                  required
                />

                <div>
                  <label className="block text-[11px] md:text-xs font-bold text-gray-700 mb-1">
                    Anexar Documento / Relatório / Imagem
                  </label>
                  <label className="w-full border-2 border-dashed border-gray-200 hover:border-[#1b5e3a] rounded-xl p-3 flex items-center justify-center gap-2 cursor-pointer bg-gray-50/50 transition group">
                    <Paperclip className="w-4 h-4 text-gray-400 group-hover:text-[#1b5e3a]" />
                    <span className="text-xs text-gray-500 group-hover:text-[#1b5e3a] font-medium truncate">
                      {anexoArquivo ? anexoArquivo.name : 'Clique para selecionar um arquivo...'}
                    </span>
                    <input
                      type="file"
                      onChange={(e) => setAnexoArquivo(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    disabled={salvandoEvolucao}
                    onClick={() => {
                      setShowModalEvolucao(false);
                      setAnexoArquivo(null);
                    }}
                    className="w-full py-3 bg-gray-100 text-gray-700 font-bold text-xs rounded-xl hover:bg-gray-200 transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={salvandoEvolucao}
                    className="w-full py-3 bg-[#1b5e3a] text-white font-bold text-xs rounded-xl hover:bg-[#14472c] disabled:opacity-60 transition shadow-sm cursor-pointer"
                  >
                    {salvandoEvolucao ? 'Salvando...' : 'Salvar Evolução'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
