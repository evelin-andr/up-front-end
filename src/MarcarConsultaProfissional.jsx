import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  Users,
  Search,
  CheckCircle2,
  ArrowLeft,
  LayoutDashboard,
  UserPlus,
  UserCheck,
  Settings,
  ExternalLink,
  FileText,
} from 'lucide-react';
import folhaIcon from './folha.png';
import {
  apiRequest,
  createAppointment,
  listAppointmentTypes,
  listPatients,
  resolveMediaUrl,
} from './api';

const TIPOS_PADRAO = [
  'Intervenção Psicopedagógica',
  'Avaliação Diagnóstica',
  'Anamnese com Responsáveis',
  'Devolutiva (Pais / Escola)',
  'Reavaliação',
];

const HORARIOS_DISPONIVEIS = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
];

function normalizarPaciente(p) {
  const rawPhoto = p.foto || p.avatar || p.photo_url || null;
  return {
    ...p,
    id: p.id,
    nome: p.nome || p.full_name || 'Paciente',
    idade: p.idade ?? p.age ?? '',
    escolaridade: p.escolaridade || p.education_level || '',
    telefone: p.telefone || p.phone || '',
    foto: resolveMediaUrl(rawPhoto),
  };
}

export default function MarcarConsultaProfissional({
  userName = 'Usuário',
  pacientes = [],
  onNavigate,
  onAdicionarAgendamento,
}) {
  const [listaPacientes, setListaPacientes] = useState(() =>
    Array.isArray(pacientes) ? pacientes.map(normalizarPaciente) : []
  );
  const [tiposDeSessao, setTiposDeSessao] = useState(TIPOS_PADRAO);

  const [buscaPaciente, setBuscaPaciente] = useState('');
  const [pacienteSelecionado, setPacienteSelecionado] = useState(null);
  const [tipoSessao, setTipoSessao] = useState(TIPOS_PADRAO[0]);
  const [modalidade, setModalidade] = useState('Presencial');
  const [dataConsulta, setDataConsulta] = useState('');
  const [horarioSelecionado, setHorarioSelecionado] = useState('');
  const [duracao, setDuracao] = useState('50 min');
  const [recorrencia, setRecorrencia] = useState('unica');
  const [observacoes, setObservacoes] = useState('');

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [agendamentoConcluido, setAgendamentoConcluido] = useState(false);

  useEffect(() => {
    if (Array.isArray(pacientes) && pacientes.length > 0) {
      setListaPacientes(pacientes.map(normalizarPaciente));
    }
  }, [pacientes]);

  useEffect(() => {
    let active = true;

    async function carregarDadosAuxiliares() {
      try {
        const promises = [listAppointmentTypes().catch(() => [])];
        if (!Array.isArray(pacientes) || pacientes.length === 0) {
          promises.push(
            listPatients()
              .catch(() => apiRequest('/users/').catch(() => []))
          );
        }

        const [tiposRes, usersRes] = await Promise.all(promises);
        if (!active) return;

        if (Array.isArray(tiposRes) && tiposRes.length > 0) {
          const nomesTipos = tiposRes.map((t) => t.name || t.nome).filter(Boolean);
          if (nomesTipos.length > 0) {
            setTiposDeSessao(nomesTipos);
            setTipoSessao((prev) => (nomesTipos.includes(prev) ? prev : nomesTipos[0]));
          }
        }

        if (Array.isArray(usersRes) && usersRes.length > 0) {
          const clientes = usersRes
            .filter((u) => !u.role || u.role === 'client')
            .map(normalizarPaciente);
          if (clientes.length > 0) {
            setListaPacientes(clientes);
          }
        }
      } catch {
        // Mantém fallback local
      }
    }

    carregarDadosAuxiliares();
    return () => {
      active = false;
    };
  }, [pacientes]);

  const pacientesFiltrados = listaPacientes.filter((p) => {
    const termo = buscaPaciente.trim().toLowerCase();
    if (!termo) return true;
    return (
      (p.nome && p.nome.toLowerCase().includes(termo)) ||
      (p.escolaridade && p.escolaridade.toLowerCase().includes(termo)) ||
      (p.telefone && String(p.telefone).includes(buscaPaciente.trim()))
    );
  });

  const abrirGoogleAgenda = () => {
    window.open('https://calendar.google.com', '_blank', 'noopener,noreferrer');
  };

  const handleConfirmarAgendamento = async (e) => {
    e.preventDefault();
    if (!pacienteSelecionado || !dataConsulta || !horarioSelecionado || salvando) return;

    setErro('');
    setSalvando(true);

    const dateTimeIso = `${dataConsulta}T${horarioSelecionado}:00`;
    const dataFormatada = dataConsulta.split('-').reverse().join('/');

    try {
      const criado = await createAppointment({
        client_id: pacienteSelecionado.id,
        date_time: dateTimeIso,
        type: tipoSessao,
        modality: modalidade,
        duration: duracao,
        recurrence: recorrencia,
        notes: observacoes.trim() || null,
      });

      const novoAgendamento = {
        id: criado?.id || Date.now(),
        type: criado?.type || tipoSessao,
        date: `${dataFormatada} às ${horarioSelecionado}`,
        date_time: criado?.date_time || dateTimeIso,
        professional: userName,
        dependent: pacienteSelecionado.nome,
        client_id: pacienteSelecionado.id,
        modality: criado?.modality || modalidade,
        duration: criado?.duration || duracao,
        recurrence: criado?.recurrence || recorrencia,
        notes: criado?.notes ?? observacoes,
        status: criado?.status || 'Confirmado',
      };

      if (onAdicionarAgendamento) {
        onAdicionarAgendamento(novoAgendamento);
      }

      setAgendamentoConcluido(true);
    } catch (err) {
      setErro(err.message || 'Não foi possível agendar a consulta.');
    } finally {
      setSalvando(false);
    }
  };

  const handleNovoAgendamento = () => {
    setPacienteSelecionado(null);
    setBuscaPaciente('');
    setDataConsulta('');
    setHorarioSelecionado('');
    setObservacoes('');
    setErro('');
    setAgendamentoConcluido(false);
  };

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
              className="w-full flex items-center gap-3 px-4 py-2.5 text-emerald-100 hover:bg-white/10 hover:text-white rounded-xl text-sm font-medium transition cursor-pointer"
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
              className="w-full flex items-center gap-3 px-4 py-2.5 bg-white/15 text-white rounded-xl text-sm font-semibold transition cursor-pointer"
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
      </aside>

      {/* ÁREA DE CONTEÚDO PRINCIPAL */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-app pb-12">
        <header className="bg-white border-b border-gray-100 px-4 py-3.5 sticky top-0 z-10 shadow-sm flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('dashboard-profissional')}
            className="tap-area flex items-center gap-1 text-xs font-bold text-[#1b5e3a] hover:opacity-80 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar</span>
          </button>

          <h1 className="text-xs font-bold text-gray-500 uppercase tracking-widest text-center">
            Marcar Consulta
          </h1>

          <div className="w-12"></div>
        </header>

        <main className="flex-1 px-4 md:px-10 py-6 max-w-5xl mx-auto w-full">
          {erro && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs md:text-sm font-semibold mb-4">
              {erro}
            </div>
          )}

          {agendamentoConcluido ? (
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 max-w-lg mx-auto text-center space-y-5 mt-4">
              <div className="w-16 h-16 bg-emerald-50 text-[#1b5e3a] rounded-2xl flex items-center justify-center mx-auto border border-emerald-100">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800">Consulta Agendada!</h2>
                <p className="text-xs text-gray-500 mt-1">
                  O horário foi reservado e sincronizado com a sua agenda.
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 text-left space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Paciente:</span>
                  <span className="font-bold text-gray-800">{pacienteSelecionado?.nome}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Tipo de Sessão:</span>
                  <span className="font-semibold text-gray-800">{tipoSessao}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Data e Horário:</span>
                  <span className="font-bold text-[#1b5e3a]">
                    {dataFormatada} às {horarioSelecionado}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleNovoAgendamento}
                  className="flex-1 py-3 bg-emerald-50 text-[#1b5e3a] font-bold rounded-xl text-xs hover:bg-emerald-100 transition cursor-pointer"
                >
                  Agendar Outra Consulta
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('dashboard-profissional')}
                  className="flex-1 py-3 bg-[#1b5e3a] text-white font-bold rounded-xl text-xs hover:bg-[#14472c] transition shadow-sm cursor-pointer"
                >
                  Voltar ao Dashboard
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleConfirmarAgendamento}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start"
            >
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white p-5 md:p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1b5e3a] uppercase tracking-wider">
                      1. Selecione o Paciente
                    </span>
                    {pacienteSelecionado && (
                      <button
                        type="button"
                        onClick={() => setPacienteSelecionado(null)}
                        className="text-xs text-gray-400 hover:text-red-500 font-medium cursor-pointer"
                      >
                        Trocar paciente
                      </button>
                    )}
                  </div>

                  {!pacienteSelecionado ? (
                    <div className="space-y-3">
                      <div className="relative">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={buscaPaciente}
                          onChange={(e) => setBuscaPaciente(e.target.value)}
                          placeholder="Buscar por nome, escolaridade ou telefone..."
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1b5e3a] bg-gray-50/50"
                        />
                      </div>

                      <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                        {pacientesFiltrados.length === 0 ? (
                          <p className="text-xs text-gray-400 py-3 text-center">
                            Nenhum paciente encontrado.
                          </p>
                        ) : (
                          pacientesFiltrados.map((paciente) => (
                            <div
                              key={paciente.id}
                              onClick={() => setPacienteSelecionado(paciente)}
                              className="p-3 rounded-xl border border-gray-100 hover:border-[#1b5e3a] hover:bg-emerald-50/40 transition flex items-center justify-between cursor-pointer"
                            >
                              <div className="flex items-center gap-3">
                                {paciente.foto ? (
                                  <img
                                    src={paciente.foto}
                                    alt={paciente.nome}
                                    className="w-9 h-9 rounded-full object-cover border border-gray-200"
                                  />
                                ) : (
                                  <div className="w-9 h-9 rounded-full bg-emerald-50 text-[#1b5e3a] font-bold text-xs flex items-center justify-center">
                                    {(paciente.nome || 'P').charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <div>
                                  <p className="text-sm font-bold text-gray-800">
                                    {paciente.nome}{' '}
                                    {paciente.idade !== '' && (
                                      <span className="text-xs font-normal text-gray-500">
                                        ({paciente.idade} anos)
                                      </span>
                                    )}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {[paciente.escolaridade, paciente.telefone]
                                      .filter(Boolean)
                                      .join(' • ')}
                                  </p>
                                </div>
                              </div>
                              <span className="text-xs font-bold text-[#1b5e3a]">Selecionar</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div>
                          <p className="text-sm font-bold text-[#1b5e3a]">
                            {pacienteSelecionado.nome}
                          </p>
                          <p className="text-xs text-gray-600">
                            {[
                              pacienteSelecionado.idade !== ''
                                ? `${pacienteSelecionado.idade} anos`
                                : null,
                              pacienteSelecionado.escolaridade,
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </p>
                        </div>
                      </div>
                      <CheckCircle2 className="w-5 h-5 text-[#1b5e3a]" />
                    </div>
                  )}
                </div>

                <div className="bg-white p-5 md:p-6 rounded-2xl shadow-sm border border-gray-100 space-y-5">
                  <span className="text-xs font-bold text-[#1b5e3a] uppercase tracking-wider block">
                    2. Detalhes da Sessão
                  </span>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">
                      Tipo de Atendimento:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {tiposDeSessao.map((tipo) => (
                        <button
                          key={tipo}
                          type="button"
                          onClick={() => setTipoSessao(tipo)}
                          className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left border transition cursor-pointer ${
                            tipoSessao === tipo
                              ? 'bg-[#1b5e3a] text-white border-[#1b5e3a] shadow-xs'
                              : 'bg-gray-50/60 text-gray-700 border-gray-200 hover:border-emerald-300'
                          }`}
                        >
                          {tipo}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">
                        Modalidade:
                      </label>
                      <select
                        value={modalidade}
                        onChange={(e) => setModalidade(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-gray-50/60 focus:outline-none focus:border-[#1b5e3a]"
                      >
                        <option value="Presencial">Presencial</option>
                        <option value="Online">Online</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">
                        Duração:
                      </label>
                      <select
                        value={duracao}
                        onChange={(e) => setDuracao(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-gray-50/60 focus:outline-none focus:border-[#1b5e3a]"
                      >
                        <option value="40 min">40 min</option>
                        <option value="50 min">50 min</option>
                        <option value="60 min">60 min</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">
                        Recorrência:
                      </label>
                      <select
                        value={recorrencia}
                        onChange={(e) => setRecorrencia(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-gray-50/60 focus:outline-none focus:border-[#1b5e3a]"
                      >
                        <option value="unica">Única</option>
                        <option value="semanal">Semanal</option>
                        <option value="quinzenal">Quinzenal</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-5 md:p-6 rounded-2xl shadow-sm border border-gray-100 space-y-5">
                  <span className="text-xs font-bold text-[#1b5e3a] uppercase tracking-wider block">
                    3. Data e Horário
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                        Data:
                      </label>
                      <input
                        type="date"
                        value={dataConsulta}
                        onChange={(e) => setDataConsulta(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#1b5e3a]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">
                      Horários Disponíveis:
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {HORARIOS_DISPONIVEIS.map((hora) => (
                        <button
                          key={hora}
                          type="button"
                          onClick={() => setHorarioSelecionado(hora)}
                          className={`py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                            horarioSelecionado === hora
                              ? 'bg-[#1b5e3a] text-white border-[#1b5e3a] shadow-xs'
                              : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-emerald-300'
                          }`}
                        >
                          {hora}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                      Observações (opcional):
                    </label>
                    <textarea
                      rows="2"
                      value={observacoes}
                      onChange={(e) => setObservacoes(e.target.value)}
                      placeholder="Anotações para a sessão..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#1b5e3a] resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* CARD DE RESUMO DINÂMICO */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-5 lg:sticky lg:top-24">
                <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                  <FileText className="w-4 h-4 text-[#1b5e3a]" />
                  <h2 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Resumo do Agendamento
                  </h2>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-gray-400 block">Paciente</span>
                    <span className="font-bold text-gray-800 text-sm">
                      {pacienteSelecionado ? pacienteSelecionado.nome : 'Nenhum selecionado'}
                    </span>
                  </div>

                  <div>
                    <span className="text-gray-400 block">Tipo de Atendimento</span>
                    <span className="font-semibold text-gray-700">{tipoSessao}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-gray-50">
                    <div>
                      <span className="text-gray-400 block">Data</span>
                      <span className="font-bold text-gray-800">
                        {dataConsulta ? dataConsulta.split('-').reverse().join('/') : '--/--/----'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block">Horário</span>
                      <span className="font-bold text-[#1b5e3a]">
                        {horarioSelecionado || '--:--'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={
                    !pacienteSelecionado || !dataConsulta || !horarioSelecionado || salvando
                  }
                  className={`w-full py-3.5 rounded-xl font-bold text-xs transition shadow-sm cursor-pointer ${
                    pacienteSelecionado && dataConsulta && horarioSelecionado && !salvando
                      ? 'bg-[#1b5e3a] text-white hover:bg-[#14472c]'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {salvando ? 'Confirmando...' : 'Confirmar Agendamento'}
                </button>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
