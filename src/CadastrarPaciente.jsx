import React, { useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  Users,
  ArrowLeft,
  UserPlus,
  UserCheck,
  LayoutDashboard,
  Settings,
  ExternalLink,
  Mail,
  CreditCard,
  Phone,
  AtSign,
  KeyRound,
} from 'lucide-react';
import folhaIcon from './folha.png';
import { createPatientUser } from './api';

function isValidCPF(cpfValue) {
  const cpf = String(cpfValue || '').replace(/\D/g, '');
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += Number(cpf[i]) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== Number(cpf[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i += 1) {
    sum += Number(cpf[i]) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  return remainder === Number(cpf[10]);
}

export default function CadastrarPaciente({ onNavigate, onSavePatient }) {
  const [nome, setNome] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [cpf, setCpf] = useState('');
  const [idade, setIdade] = useState('');
  const [escolaridade, setEscolaridade] = useState('');
  const [categoria, setCategoria] = useState('meus');
  const [observacoes, setObservacoes] = useState('');
  const [senhaPadrao, setSenhaPadrao] = useState('Mudar@123');
  const [exigirAtivacao, setExigirAtivacao] = useState(true);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState('');

  const handleCpfChange = (e) => {
    let valor = e.target.value.replace(/\D/g, '');
    if (valor.length > 11) valor = valor.slice(0, 11);

    valor = valor.replace(/(\d{3})(\d)/, '$1.$2');
    valor = valor.replace(/(\d{3})(\d)/, '$1.$2');
    valor = valor.replace(/(\d{3})(\d{1,2})$/, '$1-$2');

    setCpf(valor);
  };

  const handleTelefoneChange = (e) => {
    let valor = e.target.value.replace(/\D/g, '');
    if (valor.length > 11) valor = valor.slice(0, 11);

    if (valor.length > 10) {
      valor = valor.replace(/^(\d{2})(\d{5})(\d{4}).*$/, '($1) $2-$3');
    } else if (valor.length > 6) {
      valor = valor.replace(/^(\d{2})(\d{4})(\d{0,4}).*$/, '($1) $2-$3');
    } else if (valor.length > 2) {
      valor = valor.replace(/^(\d{2})(\d{0,5})/, '($1) $2');
    } else if (valor.length > 0) {
      valor = valor.replace(/^(\d*)/, '($1');
    }

    setTelefone(valor);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');

    if (!isValidCPF(cpf)) {
      setErro('CPF inválido. Verifique os dígitos informados.');
      return;
    }

    if (senhaPadrao.trim().length < 6) {
      setErro('A senha padrão deve ter no mínimo 6 caracteres.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        full_name: nome.trim(),
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        phone: telefone.replace(/\D/g, ''),
        password: senhaPadrao.trim(),
        must_change_password: exigirAtivacao,
        role: 'client',
      };

      const criado = await createPatientUser(payload);

      const pacienteFormatado = {
        id: criado?.id || Date.now(),
        nome: criado?.full_name || nome.trim(),
        username: criado?.username || username.trim().toLowerCase(),
        email: criado?.email || email.trim().toLowerCase(),
        telefone: criado?.phone || telefone,
        cpf,
        idade: idade ? Number(idade) : null,
        escolaridade: escolaridade.trim(),
        categoria,
        foto: criado?.photo_url || null,
        observacoes: observacoes.trim(),
        must_change_password: Boolean(criado?.must_change_password ?? exigirAtivacao),
      };

      if (onSavePatient) {
        onSavePatient(pacienteFormatado);
      }

      onNavigate && onNavigate('pacientes');
    } catch (err) {
      setErro(err.message || 'Não foi possível cadastrar o paciente.');
    } finally {
      setSaving(false);
    }
  };

  const abrirGoogleAgenda = () => {
    window.open('https://calendar.google.com', '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="min-h-app bg-[#FAF3EC] text-gray-800 flex flex-col md:flex-row w-full notranslate"
      translate="no"
    >
      {/* SIDEBAR DESKTOP */}
      <aside className="hidden md:flex md:w-64 bg-[#1b5e3a] text-white flex-col justify-between p-6 fixed inset-y-0 left-0 z-20 shadow-lg overflow-y-auto">
        <div className="space-y-6">
          <div
            onClick={() => onNavigate && onNavigate('dashboard-profissional')}
            className="flex items-center gap-3 px-2 cursor-pointer"
          >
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
              className="w-full flex items-center gap-3 px-4 py-2.5 bg-white/15 text-white rounded-xl text-sm font-semibold transition cursor-pointer"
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

        <div className="pt-4 border-t border-white/15 mt-6">
          <p className="text-xs text-emerald-200/80 px-2">Versão 1.0.0</p>
        </div>
      </aside>

      {/* ÁREA DE CONTEÚDO PRINCIPAL */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-app pb-12">
        <header className="bg-white border-b border-gray-100 px-4 py-3.5 sticky top-0 z-10 shadow-sm flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('pacientes')}
            className="tap-area flex items-center gap-1 text-xs font-bold text-[#1b5e3a] hover:opacity-80 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar</span>
          </button>

          <h1 className="text-xs font-bold text-gray-500 uppercase tracking-widest text-center">
            Cadastrar Paciente
          </h1>

          <div className="w-12"></div>
        </header>

        <main className="flex-1 w-full max-w-4xl mx-auto px-5 md:px-10 py-6 md:py-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {erro && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs md:text-sm font-semibold">
                {erro}
              </div>
            )}

            <div className="bg-white p-5 md:p-8 rounded-2xl border border-gray-100 shadow-sm space-y-5">
              <div>
                <label className="block text-xs md:text-sm font-bold text-gray-700 mb-1.5">
                  Nome Completo do Paciente *
                </label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Lucas Gabriel Santos"
                  className="w-full bg-gray-50/50 px-3.5 py-3 rounded-xl border border-gray-200 text-xs md:text-sm focus:outline-none focus:border-[#1b5e3a] transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs md:text-sm font-bold text-gray-700 mb-1.5">
                    Nome de Utilizador *
                  </label>
                  <div className="relative">
                    <AtSign className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="ex: lucas_gabriel"
                      className="w-full bg-gray-50/50 pl-10 pr-3.5 py-3 rounded-xl border border-gray-200 text-xs md:text-sm focus:outline-none focus:border-[#1b5e3a] transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs md:text-sm font-bold text-gray-700 mb-1.5">
                    E-mail de Acesso ao App *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="paciente@email.com"
                      className="w-full bg-gray-50/50 pl-10 pr-3.5 py-3 rounded-xl border border-gray-200 text-xs md:text-sm focus:outline-none focus:border-[#1b5e3a] transition"
                    />
                  </div>
                </div>
              </div>

              <p className="text-[11px] md:text-xs text-[#1b5e3a] -mt-2 font-medium">
                O paciente utilizará este e-mail para entrar no aplicativo e visualizar sua agenda.
              </p>

              {/* Senha Padrão / Ativação */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label className="block text-xs md:text-sm font-bold text-gray-700 mb-1.5">
                    Senha Padrão / Provisória *
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      minLength={6}
                      value={senhaPadrao}
                      onChange={(e) => setSenhaPadrao(e.target.value)}
                      placeholder="Ex: Mudar@123"
                      className="w-full bg-gray-50/50 pl-10 pr-3.5 py-3 rounded-xl border border-gray-200 text-xs md:text-sm focus:outline-none focus:border-[#1b5e3a] transition"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 cursor-pointer text-xs md:text-sm font-semibold text-gray-700">
                  <input
                    type="checkbox"
                    checked={exigirAtivacao}
                    onChange={(e) => setExigirAtivacao(e.target.checked)}
                    className="w-4 h-4 accent-[#1b5e3a] rounded cursor-pointer"
                  />
                  <span>Exigir troca de senha no 1º acesso</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs md:text-sm font-bold text-gray-700 mb-1.5">
                    Telefone / WhatsApp *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      value={telefone}
                      onChange={handleTelefoneChange}
                      placeholder="(00) 00000-0000"
                      maxLength={15}
                      className="w-full bg-gray-50/50 pl-10 pr-3.5 py-3 rounded-xl border border-gray-200 text-xs md:text-sm focus:outline-none focus:border-[#1b5e3a] transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs md:text-sm font-bold text-gray-700 mb-1.5">
                    CPF *
                  </label>
                  <div className="relative">
                    <CreditCard className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={cpf}
                      onChange={handleCpfChange}
                      placeholder="000.000.000-00"
                      maxLength={14}
                      className="w-full bg-gray-50/50 pl-10 pr-3.5 py-3 rounded-xl border border-gray-200 text-xs md:text-sm focus:outline-none focus:border-[#1b5e3a] transition"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs md:text-sm font-bold text-gray-700 mb-1.5">
                    Idade (Anos) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="100"
                    value={idade}
                    onChange={(e) => setIdade(e.target.value)}
                    placeholder="Ex: 9"
                    className="w-full bg-gray-50/50 px-3.5 py-3 rounded-xl border border-gray-200 text-xs md:text-sm focus:outline-none focus:border-[#1b5e3a] transition"
                  />
                </div>

                <div>
                  <label className="block text-xs md:text-sm font-bold text-gray-700 mb-1.5">
                    Escolaridade
                  </label>
                  <input
                    type="text"
                    value={escolaridade}
                    onChange={(e) => setEscolaridade(e.target.value)}
                    placeholder="Ex: 4º Ano Fundamental"
                    className="w-full bg-gray-50/50 px-3.5 py-3 rounded-xl border border-gray-200 text-xs md:text-sm focus:outline-none focus:border-[#1b5e3a] transition"
                  />
                </div>

                <div>
                  <label className="block text-xs md:text-sm font-bold text-gray-700 mb-1.5">
                    Vincular à Categoria
                  </label>
                  <select
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    className="w-full bg-gray-50/50 px-3.5 py-3 rounded-xl border border-gray-200 text-xs md:text-sm focus:outline-none focus:border-[#1b5e3a] transition"
                  >
                    <option value="meus">Meus Pacientes</option>
                    <option value="clinica">Todos da Clínica (Geral)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs md:text-sm font-bold text-gray-700 mb-1.5">
                  Observações Iniciais / Queixa Principal
                </label>
                <textarea
                  rows="3"
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Dificuldade na leitura e escrita, desatenção..."
                  className="w-full bg-gray-50/50 px-3.5 py-3 rounded-xl border border-gray-200 text-xs md:text-sm focus:outline-none focus:border-[#1b5e3a] transition resize-none"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-end">
              <button
                type="button"
                onClick={() => onNavigate && onNavigate('pacientes')}
                className="px-6 py-3.5 bg-white border border-gray-200 text-gray-600 font-bold text-xs md:text-sm rounded-2xl hover:bg-gray-50 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-8 py-3.5 bg-[#1b5e3a] text-white font-bold text-xs md:text-sm rounded-2xl hover:bg-[#14472c] disabled:opacity-60 transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                {saving ? 'Salvando...' : 'Salvar e Liberar Acesso'}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
