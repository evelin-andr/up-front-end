import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Users,
  UserCheck,
} from 'lucide-react';
import { deleteAppointment, listAppointments } from './api';

function formatDateTimeBR(isoStr) {
  if (!isoStr) return 'Data a confirmar';
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return isoStr;
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Agendamentos({ agendamentos, setAgendamentos, onNavigate }) {
  const [filtroStatus, setFiltroStatus] = useState('');
  const [filtroProfissional, setFiltroProfissional] = useState('');
  const [filtroDependente, setFiltroDependente] = useState('');
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [canceling, setCanceling] = useState(false);

  const [agendamentoParaCancelar, setAgendamentoParaCancelar] = useState(null);

  const carregarAgendamentos = async () => {
    setLoading(true);
    setErro('');
    try {
      const data = await listAppointments();
      const lista = Array.isArray(data) ? data : [];
      if (setAgendamentos) {
        setAgendamentos(lista);
      }
    } catch (err) {
      setErro(err.message || 'Erro ao carregar agendamentos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarAgendamentos();
  }, []);

  const normalizarItem = (item) => {
    const typeLabel =
      item.type ||
      item.appointment_type?.name ||
      'Consulta Psicopedagógica';
    const professionalLabel =
      item.professional ||
      item.professional_name ||
      (item.professional_id ? `Profissional #${item.professional_id}` : 'Profissional');
    const dependentLabel =
      item.dependent ||
      item.dependent_name ||
      item.patient_name ||
      'Titular / Responsável';
    const dateLabel = item.date || formatDateTimeBR(item.date_time);
    const statusRaw = (item.status || 'agendado').toLowerCase();
    const statusLabel =
      statusRaw === 'agendado' || statusRaw === 'confirmado'
        ? 'Confirmado'
        : statusRaw === 'cancelado'
        ? 'Cancelado'
        : 'Realizado';

    return {
      ...item,
      typeLabel,
      professionalLabel,
      dependentLabel,
      dateLabel,
      statusLabel,
    };
  };

  const itensNormalizados = useMemo(
    () => (Array.isArray(agendamentos) ? agendamentos.map(normalizarItem) : []),
    [agendamentos]
  );

  const opcoesProfissionais = useMemo(() => {
    const set = new Set(itensNormalizados.map((i) => i.professionalLabel).filter(Boolean));
    return Array.from(set);
  }, [itensNormalizados]);

  const opcoesDependentes = useMemo(() => {
    const set = new Set(itensNormalizados.map((i) => i.dependentLabel).filter(Boolean));
    return Array.from(set);
  }, [itensNormalizados]);

  const agendamentosFiltrados = itensNormalizados.filter((item) => {
    const matchStatus = filtroStatus ? item.statusLabel === filtroStatus : true;
    const matchProfissional = filtroProfissional
      ? item.professionalLabel === filtroProfissional
      : true;
    const matchDependente = filtroDependente
      ? item.dependentLabel === filtroDependente
      : true;
    return matchStatus && matchProfissional && matchDependente;
  });

  const handleAbrirModalCancelar = (item) => {
    setAgendamentoParaCancelar(item);
  };

  const handleConfirmarCancelamento = async () => {
    if (!agendamentoParaCancelar) return;
    setErro('');
    setCanceling(true);

    try {
      await deleteAppointment(agendamentoParaCancelar.id);
      if (setAgendamentos) {
        setAgendamentos((prev) =>
          prev.filter((item) => item.id !== agendamentoParaCancelar.id)
        );
      }
      setAgendamentoParaCancelar(null);
    } catch (err) {
      setErro(err.message || 'Não foi possível cancelar o agendamento.');
    } finally {
      setCanceling(false);
    }
  };

  return (
    <div className="min-h-app bg-ivory flex flex-col relative justify-between">
      <div>
        {/* Cabeçalho */}
        <header className="bg-white border-b border-gray-100 px-4 py-3.5 shadow-sm">
          <div className="max-w-md mx-auto flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="tap-area flex items-center text-xs font-bold text-[#1b5e3a] hover:opacity-80 transition gap-1.5 focus:outline-none cursor-pointer"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Voltar
            </button>

            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Agendamentos
            </span>

            <div className="w-10"></div>
          </div>
        </header>

        {/* Conteúdo Principal */}
        <main className="px-4 py-8 max-w-md mx-auto w-full space-y-6 pb-24">
          <div className="flex justify-between items-center gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-gray-900">Meus Agendamentos</h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Consulte ou marque novas consultas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('selecionar-consulta')}
              className="px-4 py-2.5 bg-[#1b5e3a] text-white text-xs font-semibold rounded-xl hover:opacity-90 transition shadow-sm whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              + Nova Consulta
            </button>
          </div>

          {erro && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3.5 rounded-xl font-medium">
              {erro}
            </div>
          )}

          {/* Secção de Filtros */}
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-3 text-xs">
            <span className="font-bold text-gray-700 block">Filtrar Consultas</span>

            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label className="block text-gray-500 mb-1">Status</label>
                <select
                  value={filtroStatus}
                  onChange={(e) => setFiltroStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a]"
                >
                  <option value="">Todos os status</option>
                  <option value="Confirmado">Confirmado</option>
                  <option value="Realizado">Realizado</option>
                  <option value="Cancelado">Cancelado</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-500 mb-1">Profissional</label>
                  <select
                    value={filtroProfissional}
                    onChange={(e) => setFiltroProfissional(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a]"
                  >
                    <option value="">Todos</option>
                    {opcoesProfissionais.map((prof) => (
                      <option key={prof} value={prof}>
                        {prof}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-500 mb-1">Dependente</label>
                  <select
                    value={filtroDependente}
                    onChange={(e) => setFiltroDependente(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a]"
                  >
                    <option value="">Todos</option>
                    {opcoesDependentes.map((dep) => (
                      <option key={dep} value={dep}>
                        {dep}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Lista de Agendamentos */}
          <div className="space-y-4">
            {loading ? (
              <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-xs shadow-sm border border-gray-100">
                Carregando agendamentos...
              </div>
            ) : agendamentosFiltrados.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-xs shadow-sm border border-gray-100">
                Nenhum agendamento encontrado com os filtros selecionados.
              </div>
            ) : (
              agendamentosFiltrados.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-gray-800">{item.typeLabel}</h2>
                      <p className="text-xs text-gray-600 mt-1">
                        👩‍⚕️ {item.professionalLabel} &bull; 👤 {item.dependentLabel}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] px-2.5 py-1 rounded-full font-semibold shrink-0 ${
                        item.statusLabel === 'Confirmado'
                          ? 'bg-emerald-50 text-[#1b5e3a]'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {item.statusLabel}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-gray-50 text-xs text-gray-600 flex items-center justify-between">
                    <span>📅 {item.dateLabel}</span>
                    {item.statusLabel === 'Confirmado' && (
                      <button
                        type="button"
                        onClick={() => handleAbrirModalCancelar(item)}
                        className="tap-area font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </main>
      </div>

      {/* NAVEGAÇÃO INFERIOR MOBILE */}
      <nav className="fixed bottom-0 inset-x-0 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-md md:rounded-t-2xl md:border-x bg-white border-t border-gray-200 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex items-center z-20 shadow-lg">
        <button
          type="button"
          onClick={() => onNavigate && onNavigate('dashboard')}
          className="flex-1 flex flex-col items-center text-gray-400 hover:text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Início</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate && onNavigate('agendamentos')}
          className="flex-1 flex flex-col items-center text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <Calendar className="w-5 h-5" />
          <span className="text-[10px] font-bold">Agendamentos</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate && onNavigate('dependentes')}
          className="flex-1 flex flex-col items-center text-gray-400 hover:text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <Users className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Dependentes</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate && onNavigate('minha-conta')}
          className="flex-1 flex flex-col items-center text-gray-400 hover:text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <UserCheck className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Conta</span>
        </button>
      </nav>

      {/* MODAL PERSONALIZADO DE CANCELAMENTO */}
      {agendamentoParaCancelar && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-5 shadow-2xl text-center border border-gray-100">
            <div className="w-14 h-14 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <svg
                className="w-7 h-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-gray-900">Cancelar Agendamento?</h3>
              <p className="text-xs text-gray-500">
                Tem a certeza de que desejas cancelar esta consulta? Esta ação libertará o horário na
                agenda.
              </p>
            </div>

            <div className="bg-gray-50 p-3 rounded-2xl text-left space-y-1 text-xs border border-gray-100">
              <p className="font-bold text-gray-800">{agendamentoParaCancelar.typeLabel}</p>
              <p className="text-gray-500">📅 {agendamentoParaCancelar.dateLabel}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={canceling}
                onClick={() => setAgendamentoParaCancelar(null)}
                className="w-1/2 py-3 bg-gray-100 text-gray-700 font-bold text-xs rounded-xl hover:bg-gray-200 transition cursor-pointer"
              >
                Voltar
              </button>
              <button
                type="button"
                disabled={canceling}
                onClick={handleConfirmarCancelamento}
                className="w-1/2 py-3 bg-red-600 text-white font-bold text-xs rounded-xl hover:bg-red-700 disabled:opacity-60 transition shadow-sm cursor-pointer"
              >
                {canceling ? 'Cancelando...' : 'Sim, cancelar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
