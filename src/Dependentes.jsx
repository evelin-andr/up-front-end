import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Users,
  UserCheck,
} from 'lucide-react';
import { createDependent, deleteDependent, listDependents } from './api';

const PARENTESCOS_PERMITIDOS = [
  'Filho(a)',
  'Enteado(a)',
  'Tutelado(a)',
  'Outro',
];

function formatBirthDateBR(isoDate) {
  if (!isoDate) return '';
  const parts = String(isoDate).split('T')[0].split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function toIsoBirthDate(brDate) {
  const digits = brDate.replace(/\D/g, '');
  if (digits.length !== 8) return null;
  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year = Number(digits.slice(4, 8));

  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900) return null;
  const dateObj = new Date(year, month - 1, day);
  if (
    dateObj.getFullYear() !== year ||
    dateObj.getMonth() !== month - 1 ||
    dateObj.getDate() !== day
  ) {
    return null;
  }
  if (dateObj > new Date()) return null;

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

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

export default function Dependentes({ onNavigate }) {
  const [dependentes, setDependentes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState('');

  const [exibindoFormulario, setExibindoFormulario] = useState(false);
  const [nome, setNome] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [cpf, setCpf] = useState('');
  const [parentesco, setParentesco] = useState('Filho(a)');
  const [dependenteParaExcluir, setDependenteParaExcluir] = useState(null);

  const carregarDependentes = async () => {
    setLoading(true);
    setErro('');
    try {
      const data = await listDependents();
      setDependentes(Array.isArray(data) ? data : []);
    } catch (err) {
      setErro(err.message || 'Não foi possível carregar os dependentes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDependentes();
  }, []);

  const handleCpfChange = (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 11) value = value.slice(0, 11);
    value = value.replace(/(\d{3})(\d)/, '$1.$2');
    value = value.replace(/(\d{3})(\d)/, '$1.$2');
    value = value.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    setCpf(value);
  };

  const handleDataChange = (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 8) value = value.slice(0, 8);
    value = value.replace(/(\d{2})(\d)/, '$1/$2');
    value = value.replace(/(\d{2})(\d)/, '$1/$2');
    setDataNascimento(value);
  };

  const handleSalvarDependente = async (e) => {
    e.preventDefault();
    setErro('');

    const isoBirthDate = toIsoBirthDate(dataNascimento);
    if (!nome.trim() || !isoBirthDate) {
      setErro('Informe o nome completo e uma data de nascimento válida (DD/MM/AAAA).');
      return;
    }

    const cpfDigits = cpf.replace(/\D/g, '');
    if (!isValidCPF(cpfDigits)) {
      setErro('CPF inválido. Verifique os dígitos informados.');
      return;
    }

    setSaving(true);
    try {
      const criado = await createDependent({
        full_name: nome.trim(),
        birth_date: isoBirthDate,
        cpf: cpfDigits,
        relationship_type: parentesco,
      });

      setDependentes((prev) => [...prev, criado]);
      setNome('');
      setDataNascimento('');
      setCpf('');
      setParentesco('Filho(a)');
      setExibindoFormulario(false);
    } catch (err) {
      setErro(err.message || 'Não foi possível cadastrar o dependente.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmarExclusao = async () => {
    if (!dependenteParaExcluir) return;
    setErro('');
    try {
      await deleteDependent(dependenteParaExcluir.id);
      setDependentes((prev) => prev.filter((item) => item.id !== dependenteParaExcluir.id));
      setDependenteParaExcluir(null);
    } catch (err) {
      setErro(err.message || 'Não foi possível excluir o dependente.');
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
              Dependentes
            </span>

            <div className="w-10"></div>
          </div>
        </header>

        {/* Conteúdo Principal */}
        <main className="px-4 py-8 max-w-md mx-auto w-full space-y-6 pb-24">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Dependentes</h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Gerencie o perfil das crianças ou dependentes.
              </p>
            </div>
            {!exibindoFormulario && (
              <button
                type="button"
                onClick={() => setExibindoFormulario(true)}
                className="px-4 py-2.5 bg-[#1b5e3a] text-white text-xs font-semibold rounded-xl hover:opacity-90 transition shadow-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                + Novo
              </button>
            )}
          </div>

          {erro && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3.5 rounded-xl font-medium">
              {erro}
            </div>
          )}

          {/* Formulário de Adicionar Dependente */}
          {exibindoFormulario && (
            <form
              onSubmit={handleSalvarDependente}
              className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 space-y-4 text-xs"
            >
              <h2 className="text-sm font-bold text-gray-800">Cadastrar Novo Dependente</h2>

              <div>
                <label className="block text-gray-600 mb-1 font-semibold">Nome Completo</label>
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Lucas Souza"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-600 mb-1 font-semibold">Data de Nasc.</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={dataNascimento}
                    onChange={handleDataChange}
                    placeholder="DD/MM/AAAA"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-600 mb-1 font-semibold">CPF</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cpf}
                    onChange={handleCpfChange}
                    placeholder="000.000.000-00"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-600 mb-1 font-semibold">Parentesco</label>
                <select
                  value={parentesco}
                  onChange={(e) => setParentesco(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a]"
                >
                  {PARENTESCOS_PERMITIDOS.map((opcao) => (
                    <option key={opcao} value={opcao}>
                      {opcao}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExibindoFormulario(false)}
                  className="w-1/2 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-1/2 py-2.5 bg-[#1b5e3a] text-white font-bold rounded-xl shadow-md hover:opacity-95 disabled:opacity-60 transition cursor-pointer"
                >
                  {saving ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          )}

          {/* Lista de Dependentes */}
          <div className="space-y-4">
            {loading ? (
              <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-xs shadow-sm border border-gray-100">
                Carregando dependentes...
              </div>
            ) : dependentes.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-xs shadow-sm border border-gray-100">
                Nenhum dependente cadastrado até o momento.
              </div>
            ) : (
              dependentes.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-base font-bold text-gray-800">{item.full_name}</h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Parentesco:{' '}
                        <span className="font-semibold text-gray-700">
                          {item.relationship_type || 'Não informado'}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDependenteParaExcluir(item)}
                      className="tap-area text-xs font-bold text-red-600 hover:underline p-1 cursor-pointer"
                    >
                      Excluir
                    </button>
                  </div>

                  <div className="pt-2 border-t border-gray-50 text-xs text-gray-500 grid grid-cols-2 gap-2">
                    <span>
                      🎂 Nasc:{' '}
                      <strong className="text-gray-700">
                        {formatBirthDateBR(item.birth_date)}
                      </strong>
                    </span>
                    <span>
                      🪪 CPF: <strong className="text-gray-700">{item.cpf || '—'}</strong>
                    </span>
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
          className="flex-1 flex flex-col items-center text-gray-400 hover:text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <Calendar className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Agendamentos</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate && onNavigate('dependentes')}
          className="flex-1 flex flex-col items-center text-[#1b5e3a] gap-1 cursor-pointer"
        >
          <Users className="w-5 h-5" />
          <span className="text-[10px] font-bold">Dependentes</span>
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

      {/* MODAL PERSONALIZADO DE EXCLUSÃO DE DEPENDENTE */}
      {dependenteParaExcluir && (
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
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-gray-900">Excluir Dependente?</h3>
              <p className="text-xs text-gray-500">
                Tem certeza de que deseja remover o cadastro deste dependente? Esta ação não pode
                ser desfeita.
              </p>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-2xl text-left space-y-1 text-xs border border-gray-100">
              <p className="font-bold text-gray-800">{dependenteParaExcluir.full_name}</p>
              <p className="text-gray-500">
                Parentesco: {dependenteParaExcluir.relationship_type || 'Não informado'}
              </p>
              <p className="text-gray-500">
                Nascimento: {formatBirthDateBR(dependenteParaExcluir.birth_date)}
              </p>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDependenteParaExcluir(null)}
                className="w-1/2 py-2.5 bg-gray-100 text-gray-700 font-bold text-xs rounded-xl hover:bg-gray-200 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarExclusao}
                className="w-1/2 py-2.5 bg-red-600 text-white font-bold text-xs rounded-xl hover:bg-red-700 transition shadow-sm cursor-pointer"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
