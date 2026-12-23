import React, { useEffect, useState } from 'react';
import Login from './Login';
import Register from './Register';
import MinhaConta from './MinhaConta';
import Dashboard from './Dashboard';
import Dependentes from './Dependentes';
import Agendamentos from './Agendamentos';
import SelecionarConsulta from './SelecionarConsulta';
import NovoAgendamento from './NovoAgendamento';
import AlterarSenha from './AlterarSenha';
import EsqueciSenha from './EsqueciSenha';
import DashboardProfissional from './DashboardProfissional';
import MarcarConsultaProfissional from './MarcarConsultaProfissional';
import Pacientes from './Pacientes';
import DetalhePaciente from './DetalhePaciente';
import CadastrarPaciente from './CadastrarPaciente';
import MinhaContaProfissional from './MinhaContaProfissional';
import ConfiguracoesProfissional from './ConfiguracoesProfissional';
import {
  clearToken,
  getCurrentUser,
  getStoredUser,
  getToken,
  resolveMediaUrl,
} from './api';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('login');
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());
  const [userName, setUserName] = useState(() => {
    const cached = getStoredUser();
    return cached?.full_name || cached?.username || 'Usuário';
  });
  const [profilePic, setProfilePic] = useState(() => {
    const cached = getStoredUser();
    return resolveMediaUrl(cached?.photo_url) || null;
  });
  const [dadosAgendamento, setDadosAgendamento] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState(null);

  const [pacientes, setPacientes] = useState([]);
  const [agendamentos, setAgendamentos] = useState([]);
  const [configAgenda, setConfigAgenda] = useState({
    emailAgenda: '',
    tiposAtendimento: [],
    modalidadePadrao: 'Presencial',
  });

  const applyUserSession = (user, requestedScreen = null) => {
    if (!user) return;
    const normalizedPhoto = resolveMediaUrl(user.photo_url) || null;
    setCurrentUser(user);
    setUserName(user.full_name || user.username || 'Usuário');
    setProfilePic(normalizedPhoto);

    if (user.must_change_password) {
      setCurrentScreen('alterar-senha');
      return;
    }

    const isProf = user.role === 'psychologist' || user.role === 'clinic_admin';
    if (requestedScreen) {
      if (requestedScreen === 'dashboard' && isProf) {
        setCurrentScreen('dashboard-profissional');
      } else {
        setCurrentScreen(requestedScreen);
      }
      return;
    }
    setCurrentScreen(isProf ? 'dashboard-profissional' : 'dashboard');
  };

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCurrentScreen('login');
      return;
    }

    getCurrentUser()
      .then((user) => {
        applyUserSession(user);
      })
      .catch(() => {
        clearToken();
        setCurrentUser(null);
        setProfilePic(null);
        setCurrentScreen('login');
      });
  }, []);

  const handleLogout = () => {
    clearToken();
    setCurrentUser(null);
    setUserName('Usuário');
    setProfilePic(null);
    setSelectedPatient(null);
    setDadosAgendamento(null);
    setPacientes([]);
    setAgendamentos([]);
    setCurrentScreen('login');
  };

  const handleAdicionarAgendamento = (novoItem) => {
    setAgendamentos((prev) => [novoItem, ...prev]);
  };

  const handleAdicionarPaciente = (novoPaciente) => {
    setPacientes((prev) => {
      const semDuplicado = prev.filter(
        (p) =>
          p.id !== novoPaciente.id &&
          (!novoPaciente.email ||
            String(p.email || '').toLowerCase() !== String(novoPaciente.email).toLowerCase())
      );
      return [novoPaciente, ...semDuplicado];
    });
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'login':
        return (
          <Login
            onSwitchToRegister={() => setCurrentScreen('register')}
            onNavigate={(screen, payload) => {
              if (payload?.user) {
                applyUserSession(payload.user, screen);
                return;
              }
              setCurrentScreen(screen);
            }}
          />
        );

      case 'register':
        return <Register onSwitchToLogin={() => setCurrentScreen('login')} />;

      case 'dashboard':
        return (
          <Dashboard
            user={currentUser}
            userName={userName}
            profilePic={profilePic}
            onNavigate={setCurrentScreen}
            onLogout={handleLogout}
          />
        );

      case 'dashboard-profissional':
        return (
          <DashboardProfissional
            user={currentUser}
            userName={userName}
            profilePic={profilePic}
            onNavigate={setCurrentScreen}
            onLogout={handleLogout}
          />
        );

      case 'marcar-consulta-profissional':
        return (
          <MarcarConsultaProfissional
            userName={userName}
            pacientes={pacientes}
            onNavigate={setCurrentScreen}
            onAdicionarAgendamento={handleAdicionarAgendamento}
          />
        );

      case 'minha-conta':
        return (
          <MinhaConta
            user={currentUser}
            userName={userName}
            setUserName={setUserName}
            profilePic={profilePic}
            setProfilePic={setProfilePic}
            onNavigate={setCurrentScreen}
            onLogout={handleLogout}
          />
        );

      case 'minha-conta-profissional':
        return (
          <MinhaContaProfissional
            user={currentUser}
            userName={userName}
            setUserName={setUserName}
            profilePic={profilePic}
            setProfilePic={setProfilePic}
            onNavigate={setCurrentScreen}
            onLogout={handleLogout}
          />
        );

      case 'dependentes':
        return <Dependentes onNavigate={setCurrentScreen} />;

      case 'agendamentos':
        return (
          <Agendamentos
            agendamentos={agendamentos}
            setAgendamentos={setAgendamentos}
            onNavigate={setCurrentScreen}
          />
        );

      case 'selecionar-consulta':
        return (
          <SelecionarConsulta
            user={currentUser}
            onNavigate={setCurrentScreen}
            setDadosAgendamento={setDadosAgendamento}
          />
        );

      case 'novo-agendamento':
        return (
          <NovoAgendamento
            onNavigate={setCurrentScreen}
            dadosAgendamento={dadosAgendamento}
            onAdicionarAgendamento={handleAdicionarAgendamento}
          />
        );

      case 'alterar-senha':
        return (
          <AlterarSenha
            user={currentUser}
            onNavigate={setCurrentScreen}
            onPasswordChanged={async () => {
              const refreshed = await getCurrentUser().catch(() => null);
              if (refreshed) {
                applyUserSession({ ...refreshed, must_change_password: false });
              } else {
                const isProf =
                  currentUser?.role === 'psychologist' || currentUser?.role === 'clinic_admin';
                setCurrentScreen(isProf ? 'dashboard-profissional' : 'dashboard');
              }
            }}
          />
        );

      case 'esqueci-senha':
        return <EsqueciSenha onNavigate={setCurrentScreen} />;

      case 'pacientes':
        return (
          <Pacientes
            pacientes={pacientes}
            setPacientes={setPacientes}
            onNavigate={setCurrentScreen}
            onSelectPatient={(patient) => {
              setSelectedPatient(patient);
              setCurrentScreen('detalhe-paciente');
            }}
          />
        );

      case 'cadastrar-paciente':
        return (
          <CadastrarPaciente
            onNavigate={setCurrentScreen}
            onSavePatient={handleAdicionarPaciente}
          />
        );

      case 'detalhe-paciente':
        return (
          <DetalhePaciente
            patient={selectedPatient}
            onNavigate={setCurrentScreen}
            onUpdatePatient={(pacienteAtualizado) => {
              setPacientes((prev) =>
                prev.map((p) => (p.id === pacienteAtualizado.id ? pacienteAtualizado : p))
              );
              setSelectedPatient(pacienteAtualizado);
            }}
            onDeletePatient={(id) => {
              setPacientes((prev) => prev.filter((p) => p.id !== id));
              setSelectedPatient((prev) => (prev?.id === id ? null : prev));
            }}
          />
        );

      case 'configuracoes-profissional':
        return (
          <ConfiguracoesProfissional
            userName={userName}
            agendaEmailInicial={configAgenda.emailAgenda}
            tiposAtendimentoInicial={configAgenda.tiposAtendimento}
            modalidadePadraoInicial={configAgenda.modalidadePadrao}
            onNavigate={setCurrentScreen}
            onSalvarConfiguracoes={(novasConfig) => {
              setConfigAgenda(novasConfig);
            }}
          />
        );

      default:
        return (
          <Login
            onSwitchToRegister={() => setCurrentScreen('register')}
            onNavigate={setCurrentScreen}
          />
        );
    }
  };

  return (
    <div className="font-sans bg-[#FAF3EC] min-h-app text-gray-800 notranslate" translate="no">
      {renderScreen()}
    </div>
  );
}
