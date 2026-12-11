import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Users,
  UserCheck,
  Leaf,
  User,
} from 'lucide-react';
import { apiRequest } from './api';

function calcularIdade(birthDateStr) {
  if (!birthDateStr) return null;
  const date = new Date(birthDateStr);
  if (Number.isNaN(date.getTime())) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - date.getFullYear();
  const m = hoje.getMonth() - date.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < date.getDate())) {
    idade--;
  }
  return idade;
}

export default function Dashboard({ userName = 'Usuário', profilePic, onNavigate }) {
  const [dependentes, setDependentes] = useState([]);
  const [agendamentos, setAgendamentos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function carregarDados() {
      setLoading(true);
      try {
        const [depsData, apptsData] = await Promise.all([
          apiRequest('/dependents/').catch(() => []),
          apiRequest('/appointments/').catch(() => []),
        ]);

        if (!active) return;
        setDependentes(Array.isArray(depsData) ? depsData : []);
        setAgendamentos(Array.isArray(apptsData) ? apptsData : []);
      } finally {
        if (active) setLoading(false);
      }
    }

    carregarDados();
    return () => {
      active = false;
    };
  }, []);

  const upcomingAppointment = agendamentos.find(
    (item) => (item.status || '').toLowerCase() !== 'cancelado'
  );
  const firstDependent = dependentes[0] || null;
  const dependentAge = firstDependent ? calcularIdade(firstDependent.birth_date) : null;

  return (
    <div className="min-h-app bg-ivory flex flex-col justify-between w-full notranslate" translate="no">
      {/* CABEÇALHO */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2 text-[#1b5e3a]">
          <Leaf className="w-6 h-6" />
        </div>

        <h1 className="text-base md:text-lg font-bold text-[#1b5e3a]">
          Olá, {userName}
        </h1>

        <button
          type="button"
          onClick={() => onNavigate && onNavigate('minha-conta')}
          className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#1b5e3a] hover:bg-emerald-100 transition cursor-pointer overflow-hidden"
          aria-label="Minha Conta"
        >
          {profilePic ? (
            <img src={profilePic} alt="Perfil" className="w-full h-full object-cover" />
          ) : (
            <User className="w-5 h-5" />
          )}
        </button>
      </header>

      {/* Conteúdo Principal do Dashboard */}
      <main className="flex-1 p-6 md:p-10 pb-24">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Boas-vindas */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h1 className="text-2xl font-bold text-[#305030]">
              É bom te ver de novo, {userName}! 👋
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Bem-vindo(a) ao seu painel de acompanhamento psicopedagógico.
            </p>
          </div>

          {/* Ação Rápida / Botão de Agendamento */}
          <div className="bg-[#1b5e3a] text-white p-6 rounded-2xl shadow-md flex flex-col md:flex-row justify-between items-center gap-4">
            <div>
              <h2 className="text-lg font-semibold">Precisa de marcar uma nova consulta?</h2>
              <p className="text-xs text-emerald-100 mt-1">
                Escolha os melhores horários disponíveis na nossa agenda.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('selecionar-consulta')}
              className="px-6 py-3 bg-white text-[#1b5e3a] font-semibold text-sm rounded-xl hover:bg-emerald-50 transition shadow-sm whitespace-nowrap cursor-pointer"
            >
              + Agendar Consulta
            </button>
          </div>

          {/* Grelha de Informações */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Próxima Consulta */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-4">
                  Próxima Consulta
                </h3>
                {loading ? (
                  <p className="text-xs text-gray-400">Carregando agendamentos...</p>
                ) : upcomingAppointment ? (
                  <div className="space-y-2">
                    <p className="text-base font-bold text-gray-800">
                      {upcomingAppointment.appointment_type?.name || 'Consulta Psicopedagógica'}
                    </p>
                    <p className="text-sm text-gray-600">
                      📅{' '}
                      {upcomingAppointment.date_time
                        ? new Date(upcomingAppointment.date_time).toLocaleString('pt-BR', {
                            dateStyle: 'long',
                            timeStyle: 'short',
                          })
                        : 'Data a confirmar'}
                    </p>
                    <p className="text-sm text-gray-600">
                      📍 Modalidade: {upcomingAppointment.modality || 'Presencial'}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Nenhuma consulta agendada no momento.</p>
                )}
              </div>
              <div className="mt-6 pt-4 border-t border-gray-50 flex justify-end">
                <span className="text-xs bg-emerald-50 text-[#1b5e3a] px-3 py-1 rounded-full font-medium capitalize">
                  {upcomingAppointment?.status || 'Sem consulta'}
                </span>
              </div>
            </div>

            {/* Dependente */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-4">
                  Dependente Vinculado
                </h3>
                {loading ? (
                  <p className="text-xs text-gray-400">Carregando dependentes...</p>
                ) : firstDependent ? (
                  <div className="space-y-2">
                    <p className="text-base font-bold text-gray-800">{firstDependent.full_name}</p>
                    {dependentAge !== null && (
                      <p className="text-sm text-gray-600">🎂 Idade: {dependentAge} anos</p>
                    )}
                    {firstDependent.relationship_type && (
                      <p className="text-sm text-gray-600">
                        👥 Parentesco: {firstDependent.relationship_type}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Nenhum dependente cadastrado ainda.</p>
                )}
              </div>
              <div className="mt-6 pt-4 border-t border-gray-50 flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('dependentes')}
                  className="tap-area text-xs text-[#1b5e3a] font-semibold hover:underline cursor-pointer"
                >
                  Visualizar dependentes &rarr;
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* NAVEGAÇÃO INFERIOR MOBILE */}
      <nav className="fixed bottom-0 inset-x-0 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-md md:rounded-t-2xl md:border-x bg-white border-t border-gray-200 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex items-center z-20 shadow-lg">
        <button
          type="button"
          onClick={() => onNavigate && onNavigate('dashboard')}
          className="flex-1 flex flex-col items-center text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[10px] font-bold">Início</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate && onNavigate('agendamentos')}
          className="flex-1 flex flex-col items-center text-gray-400 hover:text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <Calendar className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Agendamentos</span>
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
