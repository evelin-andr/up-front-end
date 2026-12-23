import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  Users,
  FileText,
  Clock,
  Video,
  ChevronRight,
  Bell,
  LayoutDashboard,
  UserPlus,
  UserCheck,
  Settings,
  AlertCircle,
  ExternalLink,
  MapPin,
  LogOut,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import folhaIcon from './folha.png';
import { apiRequest, listAppointments } from './api';

function parseDateSafe(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const str = String(value).trim();
  const isoSemTz = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(str);
  const dt = new Date(isoSemTz ? str : str);
  if (!Number.isNaN(dt.getTime())) return dt;

  const normalized = str.replace(' ', 'T');
  const dt2 = new Date(normalized);
  return Number.isNaN(dt2.getTime()) ? null : dt2;
}

function getAppointmentDate(appt) {
  return parseDateSafe(
    appt?.date_time || appt?.scheduled_at || appt?.start_time || appt?.date
  );
}

function isSameDay(dateA, dateB) {
  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

function formatHora(dateObj) {
  if (!dateObj) return '--:--';
  return dateObj.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isCancelledStatus(status) {
  const st = String(status || '').toLowerCase();
  return st === 'cancelado' || st === 'cancelled' || st === 'canceled';
}

function extractPatientId(appt) {
  return (
    appt?.client_id ??
    appt?.patient_id ??
    appt?.client?.id ??
    appt?.patient?.id ??
    appt?.user_id ??
    null
  );
}

export default function DashboardProfissional({
  userName = 'Usuário',
  profilePic = null,
  onNavigate,
  onLogout,
}) {
  const [appointments, setAppointments] = useState([]);
  const [patientsCount, setPatientsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [todayTick, setTodayTick] = useState(() => new Date());

  const abrirGoogleAgenda = () => {
    window.open('https://calendar.google.com', '_blank', 'noopener,noreferrer');
  };

  const carregarDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [apptsRes, usersRes] = await Promise.all([
        listAppointments().catch(() => []),
        apiRequest('/users/?role=client').catch(() => null),
      ]);

      const listaAppts = Array.isArray(apptsRes)
        ? apptsRes
        : Array.isArray(apptsRes?.items)
        ? apptsRes.items
        : [];
      setAppointments(listaAppts);
      setTodayTick(new Date());

      if (Array.isArray(usersRes)) {
        const clientes = usersRes.filter((u) => !u.role || u.role === 'client');
        const idsUnicos = new Set(clientes.map((u) => u.id ?? u.email));
        setPatientsCount(idsUnicos.size);
      } else {
        const nomesUnicos = new Set(
          listaAppts
            .map((a) => a.dependent_name || a.patient_name || a.client_name)
            .filter(Boolean)
        );
        setPatientsCount(nomesUnicos.size);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    carregarDashboard().catch(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [carregarDashboard]);

  const handleAbrirProntuario = useCallback(
    (item) => {
      if (!onNavigate) return;
      const patientId = item?.patientId ?? extractPatientId(item?.raw);
      if (patientId) {
        onNavigate('detalhe-paciente', {
          patientId,
          patientName: item?.nomeCurto || item?.paciente,
        });
      } else {
        onNavigate('pacientes');
      }
    },
    [onNavigate]
  );

  const atendimentosNoMesCount = useMemo(() => {
    return appointments.filter((appt) => {
      if (isCancelledStatus(appt.status)) return false;
      const dt = getAppointmentDate(appt);
      return (
        dt &&
        dt.getFullYear() === todayTick.getFullYear() &&
        dt.getMonth() === todayTick.getMonth()
      );
    }).length;
  }, [appointments, todayTick]);

  const atendimentosHoje = useMemo(() => {
    return appointments
      .filter((appt) => {
        if (isCancelledStatus(appt.status)) return false;
        const dt = getAppointmentDate(appt);
        return dt && isSameDay(dt, todayTick);
      })
      .sort((a, b) => getAppointmentDate(a) - getAppointmentDate(b))
      .map((appt, idx) => {
        const dt = getAppointmentDate(appt);
        const pacienteNome =
          appt.client_name ||
          appt.patient_name ||
          appt.dependent_name ||
          `Paciente #${appt.id ?? idx + 1}`;
        const idade = appt.dependent_age ?? appt.patient_age;
        const statusRaw = String(appt.status || 'confirmado').toLowerCase();
        const statusLabel =
          statusRaw === 'aguardando' || statusRaw === 'pendente' || statusRaw === 'pending'
            ? 'Aguardando'
            : statusRaw === 'realizado' || statusRaw === 'concluido' || statusRaw === 'concluído'
            ? 'Realizado'
            : 'Confirmado';

        return {
          id: appt.id ?? idx,
          patientId: extractPatientId(appt),
          horario: formatHora(dt),
          paciente: idade ? `${pacienteNome} (${idade} anos)` : pacienteNome,
          nomeCurto: pacienteNome,
          idade: idade || null,
          tipo: appt.appointment_type?.name || appt.type || 'Atendimento Psicopedagógico',
          modalidade: appt.modality || 'Presencial',
          status: statusLabel,
          raw: appt,
        };
      });
  }, [appointments, todayTick]);

  const proximasConsultasMobile = useMemo(
    () => atendimentosHoje.slice(0, 2),
    [atendimentosHoje]
  );

  const relatoriosPendentesCount = useMemo(() => {
    return appointments.filter((a) => {
      const st = String(a.status || '').toLowerCase();
      return st === 'realizado' || st === 'concluido' || st === 'concluído';
    }).length;
  }, [appointments]);

  const kpis = [
    {
      id: 1,
      titulo: 'Atendimentos no Mês',
      valor: loading ? '...' : String(atendimentosNoMesCount),
      subtexto: 'Registrados no mês atual',
      destaquePositivo: true,
      icone: Calendar,
      corIcone: 'bg-emerald-50 text-[#1b5e3a]',
    },
    {
      id: 2,
      titulo: 'Pacientes Ativos',
      valor: loading ? '...' : String(patientsCount),
      subtexto: 'Em acompanhamento contínuo',
      destaquePositivo: true,
      icone: Users,
      corIcone: 'bg-emerald-50 text-[#1b5e3a]',
      rota: 'pacientes',
    },
    {
      id: 3,
      titulo: 'Mensagem do Dia',
      valor: 'Bem-vindo(a)!',
      subtexto: 'Tenha um excelente dia de atendimentos!',
      destaquePositivo: true,
      icone: Sparkles,
      corIcone: 'bg-emerald-50 text-[#1b5e3a]',
      isMensagem: true,
    },
    {
      id: 4,
      titulo: 'Sessões Realizadas',
      valor: loading ? '...' : String(relatoriosPendentesCount),
      subtexto: 'Acompanhamento de evoluções',
      destaquePositivo: false,
      icone: FileText,
      corIcone: 'bg-amber-50 text-amber-600',
      rota: 'pacientes',
    },
  ];

  const lembretesDevolutiva = useMemo(() => {
    return atendimentosHoje
      .filter(
        (item) =>
          item.tipo.toLowerCase().includes('devolutiva') || item.status === 'Aguardando'
      )
      .slice(0, 2)
      .map((item) => ({
        id: `lemb-${item.id}`,
        patientId: item.patientId,
        paciente: item.nomeCurto,
        motivo: `${item.tipo} agendado para hoje às ${item.horario}`,
        acao: 'Abrir prontuário',
        rawItem: item,
      }));
  }, [atendimentosHoje]);

  return (
    <div
      className="min-h-app bg-[#FAF3EC] text-gray-800 flex flex-col md:flex-row w-full notranslate"
      translate="no"
    >
      {/* SIDEBAR DESKTOP */}
      <aside className="hidden md:flex md:w-64 bg-[#1b5e3a] text-white flex-col justify-between p-6 fixed inset-y-0 left-0 z-20 shadow-lg overflow-y-auto">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center border border-white/20">
              <img src={folhaIcon} alt="UP" className="w-5 h-5 object-contain" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-wide block leading-none">UP</span>
              <span className="text-[11px] text-emerald-200">Psicopedagogia</span>
            </div>
          </div>

          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('dashboard-profissional')}
              className="w-full flex items-center gap-3 px-4 py-2.5 bg-white/15 text-white rounded-xl text-sm font-semibold transition cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              Visão Geral
            </button>

            <button
              type="button"
              onClick={abrirGoogleAgenda}
              className="w-full flex items-center justify-between px-4 py-2.5 text-emerald-100 hover:bg-white/10 hover:text-white rounded-xl text-sm font-medium transition cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Calendar className="w-4 h-4" />
                Agenda
              </span>
              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate && onNavigate('marcar-consulta-profissional')}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-emerald-100 hover:bg-white/10 hover:text-white rounded-xl text-sm font-medium transition cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4" />
              Marcar Consulta
            </button>

            <button
              type="button"
              onClick={() => onNavigate && onNavigate('pacientes')}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-emerald-100 hover:bg-white/10 hover:text-white rounded-xl text-sm font-medium transition cursor-pointer"
            >
              <Users className="w-4 h-4" />
              Meus Pacientes
            </button>

            <button
              type="button"
              onClick={() => onNavigate && onNavigate('cadastrar-paciente')}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-emerald-100 hover:bg-white/10 hover:text-white rounded-xl text-sm font-medium transition cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Novo Paciente
            </button>

            <div className="pt-3 mt-3 border-t border-white/10 space-y-1">
              <button
                type="button"
                onClick={() => onNavigate && onNavigate('minha-conta-profissional')}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-emerald-100 hover:bg-white/10 hover:text-white rounded-xl text-sm font-medium transition cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                Minha Conta
              </button>

              <button
                type="button"
                onClick={() => onNavigate && onNavigate('configuracoes-profissional')}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-emerald-100 hover:bg-white/10 hover:text-white rounded-xl text-sm font-medium transition cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                Configurações
              </button>
            </div>
          </nav>
        </div>

        <div className="pt-4 border-t border-white/15">
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-white/10 hover:bg-red-500/80 text-white text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair da Conta</span>
            </button>
          )}
        </div>
      </aside>

      {/* ÁREA DE CONTEÚDO PRINCIPAL */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-app pb-24 md:pb-8">
        <header className="bg-white border-b border-gray-100 px-5 md:px-10 py-4 sticky top-0 z-10 shadow-sm">
          <div className="max-w-6xl mx-auto flex justify-between items-center gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center border border-[#1b5e3a]/20 md:hidden">
                <img src={folhaIcon} alt="UP" className="w-4 h-4 object-contain" />
              </div>
              <div>
                <h1 className="text-sm md:text-xl font-bold text-[#1b5e3a]">Olá, {userName}</h1>
                <p className="text-[10px] md:text-xs text-gray-500">
                  Resumo da sua clínica e atendimentos de hoje
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={carregarDashboard}
                disabled={loading}
                aria-label="Atualizar dashboard"
                className="p-2 rounded-xl bg-gray-50 hover:bg-emerald-50 text-[#1b5e3a] border border-gray-200 transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => onNavigate && onNavigate('marcar-consulta-profissional')}
                className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 md:px-4 md:py-2.5 bg-emerald-50 text-[#1b5e3a] border border-emerald-200 text-xs font-bold rounded-xl hover:bg-emerald-100 transition cursor-pointer"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Marcar Consulta</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate && onNavigate('cadastrar-paciente')}
                className="hidden lg:flex items-center gap-2 px-4 py-2.5 bg-[#1b5e3a] text-white text-xs font-bold rounded-xl hover:bg-[#14472c] transition shadow-sm cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Cadastrar Paciente
              </button>

              <button
                type="button"
                onClick={() => onNavigate && onNavigate('minha-conta-profissional')}
                className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-emerald-50 border border-[#1b5e3a]/30 text-[#1b5e3a] font-bold text-sm flex items-center justify-center hover:bg-emerald-100 transition cursor-pointer shrink-0 overflow-hidden"
                title="Minha Conta"
              >
                {profilePic ? (
                  <img src={profilePic} alt={userName} className="w-full h-full object-cover" />
                ) : (
                  (userName || 'U').charAt(0).toUpperCase()
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 md:px-10 py-6 max-w-6xl mx-auto w-full flex flex-col gap-6">
          {/* VISÃO EXCLUSIVA MOBILE */}
          <div className="space-y-4 md:hidden">
            <div className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-[#1b5e3a]">
                <Sparkles className="w-4 h-4" />
                <h2 className="text-xs font-bold uppercase tracking-wider">Bem-vindo(a), {userName}</h2>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                Tenha um excelente dia de atendimentos! Confira abaixo a sua agenda e os atalhos
                rápidos da clínica.
              </p>
            </div>

            <div className="bg-[#1b5e3a] p-4 rounded-2xl text-white shadow-md space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-white/15">
                <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-100">
                  Próximas Consultas
                </h2>
                <span className="text-[11px] bg-white/20 text-white px-2 py-0.5 rounded-md font-semibold">
                  {loading ? '...' : `Hoje (${atendimentosHoje.length})`}
                </span>
              </div>

              <div className="space-y-2">
                {loading ? (
                  <div className="bg-white text-gray-500 p-3 rounded-xl text-xs">
                    Carregando consultas de hoje...
                  </div>
                ) : proximasConsultasMobile.length === 0 ? (
                  <div className="bg-white text-gray-500 p-3 rounded-xl text-xs">
                    Nenhuma consulta agendada para hoje.
                  </div>
                ) : (
                  proximasConsultasMobile.map((consulta) => (
                    <div
                      key={consulta.id}
                      onClick={() => handleAbrirProntuario(consulta)}
                      className="bg-white text-gray-800 p-3 rounded-xl shadow-sm flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="shrink-0 text-xs font-bold text-[#1b5e3a] bg-emerald-50 px-2 py-1.5 rounded-lg border border-emerald-100">
                          {consulta.horario}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-gray-900">
                            {consulta.nomeCurto}
                            {consulta.idade ? ` (${consulta.idade} anos)` : ''}
                          </h3>
                          <p className="text-[10px] text-gray-500">{consulta.tipo}</p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                            <span className="text-[10px] text-gray-600 bg-gray-100 px-2 py-0.5 rounded flex items-center gap-1">
                              {consulta.modalidade.includes('Online') ? (
                                <Video className="w-3 h-3 text-blue-600" />
                              ) : (
                                <MapPin className="w-3 h-3 text-emerald-600" />
                              )}
                              {consulta.modalidade}
                            </span>
                            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                              {consulta.status}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAbrirProntuario(consulta);
                        }}
                        className="tap-area text-[11px] font-bold text-[#1b5e3a] hover:underline flex items-center gap-0.5 shrink-0 cursor-pointer"
                      >
                        Prontuário <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div
                onClick={() => onNavigate && onNavigate('pacientes')}
                className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm cursor-pointer"
              >
                <div className="flex items-center justify-between text-[#1b5e3a]">
                  <Users className="w-5 h-5" />
                  <span className="text-xl font-extrabold text-gray-900">
                    {loading ? '...' : patientsCount}
                  </span>
                </div>
                <div className="mt-2">
                  <h3 className="text-xs font-bold text-gray-700">Meus Pacientes</h3>
                  <p className="text-[10px] text-gray-400">Ativos no consultório</p>
                </div>
              </div>

              <div
                onClick={() => onNavigate && onNavigate('pacientes')}
                className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm cursor-pointer"
              >
                <div className="flex items-center justify-between text-amber-600">
                  <FileText className="w-5 h-5" />
                  <span className="text-xl font-extrabold text-gray-900">
                    {loading ? '...' : relatoriosPendentesCount}
                  </span>
                </div>
                <div className="mt-2">
                  <h3 className="text-xs font-bold text-gray-700">Sessões Realizadas</h3>
                  <p className="text-[10px] text-gray-400">Acompanhamento de evoluções</p>
                </div>
              </div>
            </div>
          </div>

          {/* VISÃO WEB / DESKTOP */}
          <div className="hidden md:block space-y-6">
            <section>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {kpis.map((item) => {
                  const IconComponent = item.icone;
                  return (
                    <div
                      key={item.id}
                      onClick={() => item.rota && onNavigate && onNavigate(item.rota)}
                      className={`bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between hover:border-emerald-200 transition ${
                        item.rota ? 'cursor-pointer' : ''
                      }`}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                          {item.titulo}
                        </span>
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.corIcone}`}
                        >
                          <IconComponent className="w-4 h-4" />
                        </div>
                      </div>
                      <div>
                        <p
                          className={`font-extrabold text-gray-800 ${
                            item.isMensagem ? 'text-lg md:text-xl' : 'text-2xl md:text-3xl'
                          }`}
                        >
                          {item.valor}
                        </p>
                        <p
                          className={`text-[11px] font-medium mt-1 ${
                            item.destaquePositivo ? 'text-[#1b5e3a]' : 'text-gray-500'
                          }`}
                        >
                          {item.subtexto}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#1b5e3a]" />
                    <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider">
                      Atendimentos de Hoje
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-[#1b5e3a] bg-emerald-50 px-3 py-1 rounded-full">
                    {loading ? '...' : `${atendimentosHoje.length} sessões`}
                  </span>
                </div>

                <div className="space-y-3">
                  {loading ? (
                    <p className="text-xs text-gray-400 py-4">Carregando atendimentos...</p>
                  ) : atendimentosHoje.length === 0 ? (
                    <p className="text-xs text-gray-500 py-4">
                      Nenhum atendimento marcado para hoje.
                    </p>
                  ) : (
                    atendimentosHoje.map((sessao) => (
                      <div
                        key={sessao.id}
                        onClick={() => handleAbrirProntuario(sessao)}
                        className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-emerald-50/40 hover:border-emerald-200 transition flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="px-2.5 py-2 bg-white border border-gray-200 rounded-xl text-center min-w-[62px] shadow-xs">
                            <span className="text-xs font-extrabold text-[#1b5e3a] block">
                              {sessao.horario}
                            </span>
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-gray-800">{sessao.paciente}</h3>
                            <p className="text-xs text-gray-500 mt-0.5">{sessao.tipo}</p>
                            <div className="flex items-center gap-2 mt-1.5">
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-600 bg-white px-2 py-0.5 rounded-md border border-gray-200">
                                {sessao.modalidade.includes('Online') && (
                                  <Video className="w-3 h-3 text-[#1b5e3a]" />
                                )}
                                {sessao.modalidade}
                              </span>
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                                  sessao.status === 'Confirmado'
                                    ? 'bg-emerald-50 text-[#1b5e3a]'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {sessao.status}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAbrirProntuario(sessao);
                          }}
                          className="flex items-center justify-end text-xs font-bold text-[#1b5e3a] hover:underline gap-1 cursor-pointer shrink-0"
                        >
                          <span>Abrir prontuário</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                  <Bell className="w-4 h-4 text-amber-600" />
                  <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider">
                    Lembretes & Devolutivas
                  </h2>
                </div>

                <div className="space-y-3">
                  {lembretesDevolutiva.length === 0 ? (
                    <p className="text-xs text-gray-500">
                      Nenhum lembrete pendente para hoje.
                    </p>
                  ) : (
                    lembretesDevolutiva.map((lembrete) => (
                      <div
                        key={lembrete.id}
                        className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-100 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-800">
                            {lembrete.paciente}
                          </span>
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                        </div>
                        <p className="text-xs text-gray-600 leading-relaxed">{lembrete.motivo}</p>
                        <button
                          type="button"
                          onClick={() => handleAbrirProntuario(lembrete.rawItem)}
                          className="text-[11px] font-bold text-[#1b5e3a] hover:underline pt-1 inline-block cursor-pointer"
                        >
                          {lembrete.acao} &rarr;
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>

      {/* NAVEGAÇÃO INFERIOR MOBILE */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex items-center z-20 shadow-lg">
        <button
          type="button"
          onClick={() => onNavigate && onNavigate('dashboard-profissional')}
          className="flex-1 flex flex-col items-center text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[10px] font-bold">Início</span>
        </button>
        <button
          type="button"
          onClick={abrirGoogleAgenda}
          className="flex-1 flex flex-col items-center text-gray-400 hover:text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <Calendar className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Agenda</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate && onNavigate('marcar-consulta-profissional')}
          className="flex-1 flex flex-col items-center text-gray-400 hover:text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <CalendarPlus className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Marcar</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate && onNavigate('pacientes')}
          className="flex-1 flex flex-col items-center text-gray-400 hover:text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <Users className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Pacientes</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate && onNavigate('minha-conta-profissional')}
          className="flex-1 flex flex-col items-center text-gray-400 hover:text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <UserCheck className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Conta</span>
        </button>
      </nav>
    </div>
  );
}
