import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Users,
  UserCheck,
} from 'lucide-react';
import { apiRequest, listAppointmentTypes, listDependents } from './api';

export default function SelecionarConsulta({ onNavigate, setDadosAgendamento }) {
  const [dependentes, setDependentes] = useState([]);
  const [profissionais, setProfissionais] = useState([]);
  const [tiposConsulta, setTiposConsulta] = useState([]);
  const [loading, setLoading] = useState(true);

  const [especialidade, setEspecialidade] = useState('Psicopedagogia Clínica');
  const [profissionalId, setProfissionalId] = useState('');
  const [dependenteId, setDependenteId] = useState('');
  const [tipoAtendimentoId, setTipoAtendimentoId] = useState('');

  useEffect(() => {
    let active = true;

    async function carregarOpcoes() {
      setLoading(true);
      try {
        const [depsRes, profsRes, typesRes] = await Promise.all([
          listDependents().catch(() => []),
          apiRequest('/users/my-professionals')
            .catch(() => apiRequest('/users/psychologists'))
            .catch(() => apiRequest('/professional/'))
            .catch(() => []),
          listAppointmentTypes().catch(() => apiRequest('/appointment-types/').catch(() => [])),
        ]);

        if (!active) return;

        const depsList = Array.isArray(depsRes) ? depsRes : [];
        setDependentes(depsList);
        if (depsList.length > 0) {
          setDependenteId(String(depsList[0].id));
        }

        const profsList = Array.isArray(profsRes) ? profsRes : [];
        setProfissionais(profsList);
        if (profsList.length > 0) {
          setProfissionalId(String(profsList[0].id));
        }

        const typesList = Array.isArray(typesRes) ? typesRes : [];
        setTiposConsulta(typesList);
        if (typesList.length > 0) {
          setTipoAtendimentoId(String(typesList[0].id));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    carregarOpcoes();
    return () => {
      active = false;
    };
  }, []);

  const handleAvancar = (e) => {
    e.preventDefault();

    const profSelecionado = profissionais.find((p) => String(p.id) === String(profissionalId));
    const depSelecionado = dependentes.find((d) => String(d.id) === String(dependenteId));
    const tipoSelecionado = tiposConsulta.find(
      (t) => String(t.id) === String(tipoAtendimentoId)
    );

    if (setDadosAgendamento) {
      setDadosAgendamento({
        especialidade,
        professionalId: profSelecionado ? profSelecionado.id : Number(profissionalId) || null,
        profissional: profSelecionado?.full_name || profSelecionado?.name || 'Profissional',
        crm: profSelecionado?.crp || profSelecionado?.registration || '',
        dependentId: depSelecionado ? depSelecionado.id : dependenteId ? Number(dependenteId) : null,
        paciente: depSelecionado?.full_name || 'Titular / Responsável',
        appointmentTypeId: tipoSelecionado
          ? tipoSelecionado.id
          : Number(tipoAtendimentoId) || null,
        tipoAtendimento: tipoSelecionado?.name || 'Avaliação Psicopedagógica',
        modality: tipoSelecionado?.modality || 'Presencial',
      });
    }

    onNavigate('novo-agendamento');
  };

  return (
    <div className="min-h-app bg-ivory flex flex-col justify-between relative">
      <div>
        <header className="bg-white border-b border-gray-100 px-4 py-3.5 shadow-sm">
          <div className="max-w-md mx-auto flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('agendamentos')}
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
              Nova Consulta
            </span>
            <div className="w-10"></div>
          </div>
        </header>

        <main className="px-4 py-8 max-w-md mx-auto w-full space-y-6 pb-24">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Agendar Consulta</h1>
            <p className="text-xs text-gray-500 mt-0.5">Selecione os detalhes do atendimento.</p>
          </div>

          <form
            onSubmit={handleAvancar}
            className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4 text-xs"
          >
            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Especialidade <span className="text-red-500">*</span>
              </label>
              <select
                value={especialidade}
                onChange={(e) => setEspecialidade(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a] font-medium text-gray-800"
              >
                <option value="Psicopedagogia Clínica">Psicopedagogia Clínica</option>
                <option value="Psicomotricidade">Psicomotricidade</option>
                <option value="Apoio Escolar Especializado">Apoio Escolar Especializado</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Profissional <span className="text-red-500">*</span>
              </label>
              {loading ? (
                <div className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-400">
                  Carregando profissionais...
                </div>
              ) : profissionais.length > 0 ? (
                <select
                  value={profissionalId}
                  onChange={(e) => setProfissionalId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a] font-medium text-gray-800"
                  required
                >
                  {profissionais.map((prof) => (
                    <option key={prof.id} value={prof.id}>
                      {prof.full_name || prof.name || `Profissional #${prof.id}`}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  min="1"
                  value={profissionalId}
                  onChange={(e) => setProfissionalId(e.target.value)}
                  placeholder="ID do profissional"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a] font-medium text-gray-800"
                  required
                />
              )}
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Para quem é a consulta? <span className="text-red-500">*</span>
              </label>
              <select
                value={dependenteId}
                onChange={(e) => setDependenteId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a] font-medium text-gray-800"
              >
                <option value="">Mim mesmo(a) / Responsável</option>
                {dependentes.map((dep) => (
                  <option key={dep.id} value={dep.id}>
                    {dep.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Tipo de Atendimento <span className="text-red-500">*</span>
              </label>
              {loading ? (
                <div className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-400">
                  Carregando tipos de atendimento...
                </div>
              ) : tiposConsulta.length > 0 ? (
                <select
                  value={tipoAtendimentoId}
                  onChange={(e) => setTipoAtendimentoId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a] font-medium text-gray-800"
                  required
                >
                  {tiposConsulta.map((tipo) => (
                    <option key={tipo.id} value={tipo.id}>
                      {tipo.name} {tipo.duration_minutes ? `(${tipo.duration_minutes} min)` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  min="1"
                  value={tipoAtendimentoId}
                  onChange={(e) => setTipoAtendimentoId(e.target.value)}
                  placeholder="ID do tipo de consulta"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a] font-medium text-gray-800"
                  required
                />
              )}
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#1b5e3a] text-white font-bold rounded-xl shadow-md hover:opacity-95 disabled:opacity-60 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                Avançar para horários &rsaquo;
              </button>
            </div>
          </form>
        </main>
      </div>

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
    </div>
  );
}
