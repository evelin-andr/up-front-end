import React, { useEffect, useState } from 'react';
import { createAppointment, listAppointments } from './api';

const SLOTS_MANHA = ['08:00', '08:40', '09:20', '10:00', '10:40', '11:20'];
const SLOTS_TARDE = ['14:00', '14:40', '15:20', '16:00'];

function buildIsoDateTime(year, monthIndex, day, horaStr) {
  const [hh, mm] = horaStr.split(':').map(Number);
  const dt = new Date(year, monthIndex, day, hh || 0, mm || 0, 0);
  return dt.toISOString();
}

export default function NovoAgendamento({
  onNavigate,
  dadosAgendamento,
  onAdicionarAgendamento,
}) {
  const profissionalNome = dadosAgendamento?.profissional || 'Profissional';
  const especialidadeNome = dadosAgendamento?.especialidade || 'Psicopedagogia Clínica';
  const crmRegistro = dadosAgendamento?.crm || '';
  const pacienteNome = dadosAgendamento?.paciente || 'Titular / Responsável';
  const tipoAtendimento = dadosAgendamento?.tipoAtendimento || 'Avaliação Psicopedagógica';

  const professionalId = dadosAgendamento?.professionalId || 1;
  const appointmentTypeId = dadosAgendamento?.appointmentTypeId || 1;
  const dependentId = dadosAgendamento?.dependentId ?? null;
  const modality = dadosAgendamento?.modality || 'Presencial';

  const iniciais = profissionalNome
    .replace(/^(Dra\.|Dr\.)\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const [ano, setAno] = useState(2026);
  const [mesIndex, setMesIndex] = useState(9); // Outubro = 9 (0-indexed)
  const [diasSemana, setDiasSemana] = useState([
    { dia: 'SEG', numero: 19, nomeDiaCompleto: 'Segunda-feira' },
    { dia: 'TER', numero: 20, nomeDiaCompleto: 'Terça-feira' },
    { dia: 'QUA', numero: 21, nomeDiaCompleto: 'Quarta-feira' },
    { dia: 'QUI', numero: 22, nomeDiaCompleto: 'Quinta-feira' },
    { dia: 'SEX', numero: 23, nomeDiaCompleto: 'Sexta-feira' },
  ]);

  const [diaSelecionado, setDiaSelecionado] = useState(diasSemana[0]);
  const [horariosManha, setHorariosManha] = useState([]);
  const [horariosTarde, setHorariosTarde] = useState([]);
  const [horarioSelecionado, setHorarioSelecionado] = useState('');
  const [carregandoAgenda, setCarregandoAgenda] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [showSucessoModal, setShowSucessoModal] = useState(false);
  const [agendamentoCriado, setAgendamentoCriado] = useState(null);

  const nomeMes = new Date(ano, mesIndex, 1).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });

  useEffect(() => {
    let active = true;

    async function carregarDisponibilidade() {
      setCarregandoAgenda(true);
      setErro('');
      setHorarioSelecionado('');

      try {
        const existentes = await listAppointments({
          professional_id: professionalId,
        }).catch(() => []);

        if (!active) return;

        const ocupados = new Set();
        if (Array.isArray(existentes)) {
          existentes.forEach((appt) => {
            if ((appt.status || '').toLowerCase() === 'cancelado') return;
            if (!appt.date_time) return;
            const d = new Date(appt.date_time);
            if (
              d.getFullYear() === ano &&
              d.getMonth() === mesIndex &&
              d.getDate() === diaSelecionado.numero
            ) {
              const hh = String(d.getHours()).padStart(2, '0');
              const mm = String(d.getMinutes()).padStart(2, '0');
              ocupados.add(`${hh}:${mm}`);
            }
          });
        }

        setHorariosManha(
          SLOTS_MANHA.map((hora) => ({ hora, disponivel: !ocupados.has(hora) }))
        );
        setHorariosTarde(
          SLOTS_TARDE.map((hora) => ({ hora, disponivel: !ocupados.has(hora) }))
        );
      } finally {
        if (active) setCarregandoAgenda(false);
      }
    }

    carregarDisponibilidade();
    return () => {
      active = false;
    };
  }, [diaSelecionado, ano, mesIndex, professionalId]);

  const deslocarSemana = (deltaDias) => {
    const atualizados = diasSemana.map((item) => {
      const baseDate = new Date(ano, mesIndex, item.numero + deltaDias);
      const diaCurto = baseDate
        .toLocaleDateString('pt-BR', { weekday: 'short' })
        .replace('.', '')
        .toUpperCase();
      const nomeCompleto = baseDate.toLocaleDateString('pt-BR', { weekday: 'long' });
      return {
        dia: diaCurto,
        numero: baseDate.getDate(),
        nomeDiaCompleto: nomeCompleto.charAt(0).toUpperCase() + nomeCompleto.slice(1),
        _date: baseDate,
      };
    });

    const primeiro = atualizados[0]._date;
    setAno(primeiro.getFullYear());
    setMesIndex(primeiro.getMonth());

    const limpos = atualizados.map(({ _date, ...rest }) => rest);
    setDiasSemana(limpos);
    setDiaSelecionado(limpos[0]);
  };

  const handleSelecionarHorario = (slot) => {
    if (!slot.disponivel) return;
    setErro('');
    setHorarioSelecionado(slot.hora);
  };

  const handleConfirmarAgendamento = async () => {
    if (!horarioSelecionado || salvando) return;
    setErro('');
    setSalvando(true);

    try {
      const isoDateTime = buildIsoDateTime(
        ano,
        mesIndex,
        diaSelecionado.numero,
        horarioSelecionado
      );

      const payload = {
        professional_id: Number(professionalId),
        appointment_type_id: Number(appointmentTypeId),
        date_time: isoDateTime,
        modality,
      };

      if (dependentId) {
        payload.dependent_id = Number(dependentId);
      }

      const criado = await createAppointment(payload);

      if (onAdicionarAgendamento && criado) {
        onAdicionarAgendamento(criado);
      }

      setAgendamentoCriado(criado);
      setShowSucessoModal(true);
    } catch (err) {
      setErro(err.message || 'Não foi possível confirmar o agendamento.');
    } finally {
      setSalvando(false);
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
              onClick={() => onNavigate('selecionar-consulta')}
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
            <span className="text-xs font-bold text-gray-800 uppercase tracking-wider">
              Agendar consulta
            </span>
            <div className="w-10"></div>
          </div>
        </header>

        {/* Conteúdo Principal */}
        <main className="px-4 py-6 max-w-md mx-auto w-full space-y-6 pb-32">
          {erro && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3.5 rounded-xl font-medium">
              {erro}
            </div>
          )}

          {/* Cartão do Profissional */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#1b5e3a] font-bold flex items-center justify-center text-sm shadow-sm">
                {iniciais || 'UP'}
              </div>
              <div>
                <h2 className="text-sm font-bold text-gray-900">{profissionalNome}</h2>
                <p className="text-[11px] text-gray-500">
                  {especialidadeNome}
                  {crmRegistro ? ` • ${crmRegistro}` : ''}
                </p>
              </div>
            </div>

            <div className="bg-gray-50 p-3 rounded-xl flex items-center gap-2.5 border border-gray-100">
              <svg
                className="w-4 h-4 text-[#1b5e3a] flex-shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <span className="text-[11px] text-gray-600 font-medium">
                Horários sincronizados com o Google Agenda
              </span>
            </div>
          </div>

          {/* Seleção de Dias */}
          <div className="space-y-3">
            <div className="flex justify-between items-center px-1">
              <h3 className="text-sm font-bold text-gray-800 capitalize">{nomeMes}</h3>
              <div className="flex text-gray-600 -mr-2">
                <button
                  type="button"
                  aria-label="Semana anterior"
                  onClick={() => deslocarSemana(-7)}
                  className="w-9 h-9 flex items-center justify-center text-lg rounded-lg hover:bg-gray-200 transition cursor-pointer"
                >
                  &lsaquo;
                </button>
                <button
                  type="button"
                  aria-label="Próxima semana"
                  onClick={() => deslocarSemana(7)}
                  className="w-9 h-9 flex items-center justify-center text-lg rounded-lg hover:bg-gray-200 transition cursor-pointer"
                >
                  &rsaquo;
                </button>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {diasSemana.map((item) => {
                const isSelected = diaSelecionado.numero === item.numero;
                return (
                  <button
                    type="button"
                    key={`${item.dia}-${item.numero}`}
                    onClick={() => setDiaSelecionado(item)}
                    className={`py-3 px-1 rounded-2xl flex flex-col items-center justify-center transition border cursor-pointer ${
                      isSelected
                        ? 'bg-[#1b5e3a] text-white border-[#1b5e3a] shadow-md'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span
                      className={`text-[10px] font-medium uppercase ${
                        isSelected ? 'text-emerald-100' : 'text-gray-400'
                      }`}
                    >
                      {item.dia}
                    </span>
                    <span className="text-base font-bold mt-0.5">{item.numero}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {carregandoAgenda ? (
            <div className="py-12 text-center text-xs text-gray-400">
              A sincronizar com a agenda do profissional...
            </div>
          ) : (
            <>
              {/* Manhã */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider px-1">
                  Manhã
                </h4>
                <div className="grid grid-cols-3 gap-2.5">
                  {horariosManha.map((slot) => {
                    const isSelected = horarioSelecionado === slot.hora;
                    if (!slot.disponivel) {
                      return (
                        <div
                          key={slot.hora}
                          className="py-3 bg-gray-100 text-gray-400 rounded-2xl text-xs font-semibold text-center border border-gray-200 line-through cursor-not-allowed select-none opacity-60"
                        >
                          {slot.hora}
                        </div>
                      );
                    }
                    return (
                      <button
                        type="button"
                        key={slot.hora}
                        onClick={() => handleSelecionarHorario(slot)}
                        className={`py-3 rounded-2xl text-xs font-semibold transition border cursor-pointer ${
                          isSelected
                            ? 'bg-[#1b5e3a] text-white border-[#1b5e3a] shadow-sm'
                            : 'bg-white text-gray-800 border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        {slot.hora}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tarde */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider px-1">
                  Tarde
                </h4>
                <div className="grid grid-cols-3 gap-2.5">
                  {horariosTarde.map((slot) => {
                    const isSelected = horarioSelecionado === slot.hora;
                    if (!slot.disponivel) {
                      return (
                        <div
                          key={slot.hora}
                          className="py-3 bg-gray-100 text-gray-400 rounded-2xl text-xs font-semibold text-center border border-gray-200 line-through cursor-not-allowed select-none opacity-60"
                        >
                          {slot.hora}
                        </div>
                      );
                    }
                    return (
                      <button
                        type="button"
                        key={slot.hora}
                        onClick={() => handleSelecionarHorario(slot)}
                        className={`py-3 rounded-2xl text-xs font-semibold transition border cursor-pointer ${
                          isSelected
                            ? 'bg-[#1b5e3a] text-white border-[#1b5e3a] shadow-sm'
                            : 'bg-white text-gray-800 border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        {slot.hora}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* Rodapé Fixo */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-100 p-4 shadow-lg z-20">
        <div className="max-w-md mx-auto space-y-3">
          <div className="text-center text-xs text-gray-600">
            {diaSelecionado.nomeDiaCompleto}, dia {diaSelecionado.numero} às{' '}
            <span className="font-bold text-gray-900">
              {horarioSelecionado || 'Selecione um horário'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleConfirmarAgendamento}
            disabled={!horarioSelecionado || salvando}
            className={`w-full py-3.5 font-bold text-xs rounded-xl shadow-md transition cursor-pointer ${
              horarioSelecionado && !salvando
                ? 'bg-[#1b5e3a] text-white hover:opacity-95'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {salvando ? 'Confirmando...' : 'Confirmar agendamento'}
          </button>
        </div>
      </footer>

      {/* MODAL DE SUCESSO */}
      {showSucessoModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-5 shadow-2xl text-center border border-emerald-100">
            <div className="w-16 h-16 bg-emerald-100 text-[#1b5e3a] rounded-full flex items-center justify-center mx-auto text-2xl shadow-inner">
              ✓
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-gray-900">Consulta Agendada!</h3>
              <p className="text-xs text-gray-500">
                Seu horário foi registrado com sucesso na agenda.
              </p>
            </div>

            <div className="bg-emerald-50/60 p-3.5 rounded-2xl text-left space-y-1.5 border border-emerald-100 text-xs">
              <p className="font-bold text-[#1b5e3a]">{tipoAtendimento}</p>
              <p className="text-gray-700">👩‍⚕️ {profissionalNome}</p>
              <p className="text-gray-700">👤 {pacienteNome}</p>
              <p className="text-gray-700">
                📅 Dia {diaSelecionado.numero} às {horarioSelecionado}
              </p>
              {agendamentoCriado?.id && (
                <p className="text-[11px] text-gray-500">Código #{agendamentoCriado.id}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowSucessoModal(false);
                onNavigate('agendamentos');
              }}
              className="w-full py-3 bg-[#1b5e3a] text-white font-bold text-xs rounded-xl hover:bg-[#14472c] transition shadow-sm cursor-pointer"
            >
              Ver meus agendamentos
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
