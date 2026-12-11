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
import { clearToken, getCurrentUser, getToken } from './api';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('login');
  const [currentUser, setCurrentUser] = useState(null);
  const [userName, setUserName] = useState('Usuário');
  const [profilePic, setProfilePic] = useState(null);
  const [dadosAgendamento, setDadosAgendamento] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState(null);

  const [pacientes, setPacientes] = useState([]);
  const [agendamentos, setAgendamentos] = useState([]);
  const [configAgenda, setConfigAgenda] = useState({
    emailAgenda: '',
    tiposAtendimento: [],
    modalidadePadrao: 'Presencial',
  });

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCurrentScreen('login');
      return;
    }

    getCurrentUser()
      .then((user) => {
        setCurrentUser(user);
        setUserName(user.full_name || user.username || 'Usuário');
        if (user.photo_url) setProfilePic(user.photo_url);

        const isProf = user.role === 'psychologist' || user.role === 'clinic_admin';
        setCurrentScreen(isProf ? 'dashboard-profissional' : 'dashboard');
      })
      .catch(() => {
        clearToken();
        setCurrentScreen('login');
      });
  }, []);

  const handleLogout = () => {
    clearToken();
    setCurrentUser(null);
    setCurrentScreen('login');
  };

  const handleAdicionarAgendamento = (novoItem) => {
    setAgendamentos((prev) => [novoItem, ...prev]);
  };

  const handleAdicionarPaciente = (novoPaciente) => {
    setPacientes((prev) => [novoPaciente, ...prev]);
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'login':
        return (
          <Login
            onSwitchToRegister={() => setCurrentScreen('register')}
            onNavigate={(screen, payload) => {
              if (payload?.user) {
                setCurrentUser(payload.user);
                setUserName(payload.user.full_name || payload.user.username || 'Usuário');
                if (payload.user.photo_url) setProfilePic(payload.user.photo_url);
                const isProf =
                  payload.user.role === 'psychologist' || payload.user.role === 'clinic_admin';
                setCurrentScreen(screen === 'dashboard' && isProf ? 'dashboard-profissional' : screen);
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
        return <AlterarSenha onNavigate={setCurrentScreen} />;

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
              setPacientes(
                pacientes.map((p) => (p.id === pacienteAtualizado.id ? pacienteAtualizado : p))
              );
              setSelectedPatient(pacienteAtualizado);
            }}
            onDeletePatient={(id) => {
              setPacientes(pacientes.filter((p) => p.id !== id));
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
