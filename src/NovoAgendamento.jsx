import React, { useEffect, useMemo, useState } from 'react';
import { createAppointment, listAppointments } from './api';

const SLOTS_MANHA = ['08:00', '08:40', '09:20', '10:00', '10:40', '11:20'];
const SLOTS_TARDE = ['14:00', '14:40', '15:20', '16:00'];

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function isPastDay(year, monthIndex, day) {
  const target = new Date(year, monthIndex, day);
  return target.getTime() < startOfToday().getTime();
}

function buildWeekDays(baseDate = new Date()) {
  const start = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const dayOfWeek = start.getDay();
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  start.setDate(start.getDate() + offsetToMonday);

  return Array.from({ length: 5 }, (_, idx) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + idx);
    const diaCurto = d
      .toLocaleDateString('pt-BR', { weekday: 'short' })
      .replace('.', '')
      .toUpperCase();
    const nomeCompleto = d.toLocaleDateString('pt-BR', { weekday: 'long' });
    return {
      dia: diaCurto,
      numero: d.getDate(),
      mesIndex: d.getMonth(),
      ano: d.getFullYear(),
      nomeDiaCompleto: nomeCompleto.charAt(0).toUpperCase() + nomeCompleto.slice(1),
      passado: isPastDay(d.getFullYear(), d.getMonth(), d.getDate()),
    };
  });
}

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
  const especialidadeNome = dadosAgendamento?.especialidade || 'Psicopedagogia Clínica';
  const crmRegistro = dadosAgendamento?.crm || '';
  const pacienteNome = dadosAgendamento?.paciente || 'Titular / Responsável';
  const tipoAtendimento = dadosAgendamento?.tipoAtendimento || 'Avaliação Psicopedagógica';

  const appointmentTypeId = dadosAgendamento?.appointmentTypeId || 1;
  const dependentId = dadosAgendamento?.dependentId ?? null;
  const modality = dadosAgendamento?.modality || 'Presencial';
  const professionalId = dadosAgendamento?.professionalId ?? null;
  const profissionalNome = dadosAgendamento?.profissional || 'Profissional vinculado';

  const semanaInicial = useMemo(() => buildWeekDays(new Date()), []);
  const primeiroValido = semanaInicial.find((d) => !d.passado) || semanaInicial[0];

  const [diasSemana, setDiasSemana] = useState(semanaInicial);
  const [diaSelecionado, setDiaSelecionado] = useState(primeiroValido);

  const [horariosManha, setHorariosManha] = useState([]);
  const [horariosTarde, setHorariosTarde] = useState([]);
  const [horarioSelecionado, setHorarioSelecionado] = useState('');
  const [carregandoAgenda, setCarregandoAgenda] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [showSucessoModal, setShowSucessoModal] = useState(false);
  const [agendamentoCriado, setAgendamentoCriado] = useState(null);

  const iniciais = profissionalNome
    .replace(/^(Dra\.|Dr\.)\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const nomeMes = new Date(diaSelecionado.ano, diaSelecionado.mesIndex, 1).toLocaleDateString(
    'pt-BR',
    { month: 'long', year: 'numeric' }
  );

  useEffect(() => {
    let active = true;

    async function carregarDisponibilidade() {
      setCarregandoAgenda(true);
      setErro('');
      setHorarioSelecionado('');

      if (diaSelecionado.passado) {
        setHorariosManha(SLOTS_MANHA.map((hora) => ({ hora, disponivel: false })));
        setHorariosTarde(SLOTS_TARDE.map((hora) => ({ hora, disponivel: false })));
        setCarregandoAgenda(false);
        return;
      }

      try {
        const existentes = await listAppointments(
          professionalId ? { professional_id: Number(professionalId) } : {}
        ).catch(() => []);

        if (!active) return;

        const ocupados = new Set();
        if (Array.isArray(existentes)) {
          existentes.forEach((appt) => {
            const statusLower = String(appt.status || '').toLowerCase();
            if (['cancelado', 'cancelled', 'canceled'].includes(statusLower)) return;
            if (!appt.date_time) return;
            const d = new Date(appt.date_time);
            if (
              d.getFullYear() === diaSelecionado.ano &&
              d.getMonth() === diaSelecionado.mesIndex &&
              d.getDate() === diaSelecionado.numero
            ) {
              ocupados.add(
                `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
              );
            }
          });
        }

        setHorariosManha(SLOTS_MANHA.map((hora) => ({ hora, disponivel: !ocupados.has(hora) })));
        setHorariosTarde(SLOTS_TARDE.map((hora) => ({ hora, disponivel: !ocupados.has(hora) })));
      } finally {
        if (active) setCarregandoAgenda(false);
      }
    }

    carregarDisponibilidade();
    return () => {
      active = false;
    };
  }, [diaSelecionado, professionalId]);

  const podeVoltarSemana = useMemo(
    () => diasSemana.some((d) => !d.passado),
    [diasSemana]
  );

  const deslocarSemana = (deltaDias) => {
    const atualizados = buildWeekDays(
      new Date(diaSelecionado.ano, diaSelecionado.mesIndex, diaSelecionado.numero + deltaDias)
    );
    if (deltaDias < 0 && atualizados.every((d) => d.passado)) {
      return;
    }
    setDiasSemana(atualizados);
    setDiaSelecionado(atualizados.find((d) => !d.passado) || atualizados[0]);
  };

  const handleConfirmarAgendamento = async () => {
    if (!horarioSelecionado || salvando || diaSelecionado.passado) return;
    setErro('');
    setSalvando(true);

    try {
      const payload = {
        appointment_type_id: Number(appointmentTypeId),
        date_time: buildIsoDateTime(
          diaSelecionado.ano,
          diaSelecionado.mesIndex,
          diaSelecionado.numero,
          horarioSelecionado
        ),
        modality,
      };
      if (professionalId) payload.professional_id = Number(professionalId);
      if (dependentId) payload.dependent_id = Number(dependentId);

      const criado = await createAppointment(payload);
      const enriquecido = {
        ...criado,
        type: criado?.appointment_type?.name || tipoAtendimento,
        professional_name: profissionalNome,
        dependent_name: pacienteNome,
      };

      if (onAdicionarAgendamento) onAdicionarAgendamento(enriquecido);
      setAgendamentoCriado(enriquecido);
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
        <header className="bg-white border-b border-gray-100 px-4 py-3.5 shadow-sm">
          <div className="max-w-md mx-auto flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('selecionar-consulta')}
              className="tap-area flex items-center text-xs font-bold text-[#1b5e3a] hover:opacity-80 transition gap-1.5 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Voltar
            </button>
            <span className="text-xs font-bold text-gray-800 uppercase tracking-wider">
              Agendar consulta
            </span>
            <div className="w-10" />
          </div>
        </header>

        <main className="px-4 py-6 max-w-md mx-auto w-full space-y-6 pb-32">
          {erro && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3.5 rounded-xl font-medium">
              {erro}
            </div>
          )}

          {/* Card fixo do profissional vinculado (sem seletor) */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#1b5e3a] font-bold flex items-center justify-center text-sm shrink-0">
              {iniciais || 'UP'}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-gray-900 truncate">{profissionalNome}</h2>
              <p className="text-[11px] text-gray-500">
                {especialidadeNome}
                {crmRegistro ? ` • ${crmRegistro}` : ''}
              </p>
            </div>
          </div>

          {/* Dias */}
          <div className="space-y-3">
            <div className="flex justify-between items-center px-1">
              <h3 className="text-sm font-bold text-gray-800 capitalize">{nomeMes}</h3>
              <div className="flex text-gray-600 -mr-2">
                <button
                  type="button"
                  disabled={!podeVoltarSemana}
                  onClick={() => deslocarSemana(-7)}
                  className="w-9 h-9 flex items-center justify-center text-lg rounded-lg hover:bg-gray-200 disabled:opacity-30 cursor-pointer"
                >
                  &lsaquo;
                </button>
                <button
                  type="button"
                  onClick={() => deslocarSemana(7)}
                  className="w-9 h-9 flex items-center justify-center text-lg rounded-lg hover:bg-gray-200 cursor-pointer"
                >
                  &rsaquo;
                </button>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {diasSemana.map((item) => {
                const isSelected =
                  diaSelecionado.numero === item.numero &&
                  diaSelecionado.mesIndex === item.mesIndex &&
                  diaSelecionado.ano === item.ano;
                return (
                  <button
                    type="button"
                    key={`${item.ano}-${item.mesIndex}-${item.numero}`}
                    disabled={item.passado}
                    onClick={() => setDiaSelecionado(item)}
                    className={`py-3 px-1 rounded-2xl flex flex-col items-center justify-center transition border ${
                      item.passado
                        ? 'bg-gray-100 text-gray-300 border-gray-100 cursor-not-allowed'
                        : isSelected
                        ? 'bg-[#1b5e3a] text-white border-[#1b5e3a] shadow-md cursor-pointer'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300 cursor-pointer'
                    }`}
                  >
                    <span className="text-[10px] font-medium uppercase">{item.dia}</span>
                    <span className="text-base font-bold mt-0.5">{item.numero}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {carregandoAgenda ? (
            <div className="py-12 text-center text-xs text-gray-400">
              Sincronizando horários...
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider px-1">
                  Manhã
                </h4>
                <div className="grid grid-cols-3 gap-2.5">
                  {horariosManha.map((slot) => {
                    const isSelected = horarioSelecionado === slot.hora;
                    return (
                      <button
                        type="button"
                        key={slot.hora}
                        disabled={!slot.disponivel}
                        onClick={() => setHorarioSelecionado(slot.hora)}
                        className={`py-3 rounded-2xl text-xs font-semibold transition border ${
                          !slot.disponivel
                            ? 'bg-gray-100 text-gray-400 border-gray-200 line-through cursor-not-allowed opacity-60'
                            : isSelected
                            ? 'bg-[#1b5e3a] text-white border-[#1b5e3a] shadow-sm cursor-pointer'
                            : 'bg-white text-gray-800 border-gray-200 hover:border-gray-300 cursor-pointer'
                        }`}
                      >
                        {slot.hora}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider px-1">
                  Tarde
                </h4>
                <div className="grid grid-cols-3 gap-2.5">
                  {horariosTarde.map((slot) => {
                    const isSelected = horarioSelecionado === slot.hora;
                    return (
                      <button
                        type="button"
                        key={slot.hora}
                        disabled={!slot.disponivel}
                        onClick={() => setHorarioSelecionado(slot.hora)}
                        className={`py-3 rounded-2xl text-xs font-semibold transition border ${
                          !slot.disponivel
                            ? 'bg-gray-100 text-gray-400 border-gray-200 line-through cursor-not-allowed opacity-60'
                            : isSelected
                            ? 'bg-[#1b5e3a] text-white border-[#1b5e3a] shadow-sm cursor-pointer'
                            : 'bg-white text-gray-800 border-gray-200 hover:border-gray-300 cursor-pointer'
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
            disabled={!horarioSelecionado || salvando || diaSelecionado.passado}
            className={`w-full py-3.5 font-bold text-xs rounded-xl shadow-md transition ${
              horarioSelecionado && !salvando && !diaSelecionado.passado
                ? 'bg-[#1b5e3a] text-white hover:opacity-95 cursor-pointer'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {salvando ? 'Confirmando...' : 'Confirmar agendamento'}
          </button>
        </div>
      </footer>

      {showSucessoModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-5 shadow-2xl text-center border border-emerald-100">
            <div className="w-16 h-16 bg-emerald-100 text-[#1b5e3a] rounded-full flex items-center justify-center mx-auto text-2xl">
              ✓
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-gray-900">Consulta Agendada!</h3>
              <p className="text-xs text-gray-500">Horário registrado na agenda.</p>
            </div>
            <div className="bg-emerald-50/60 p-3.5 rounded-2xl text-left space-y-1 border border-emerald-100 text-xs">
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
              className="w-full py-3 bg-[#1b5e3a] text-white font-bold text-xs rounded-xl hover:bg-[#14472c] transition cursor-pointer"
            >
              Ver meus agendamentos
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
