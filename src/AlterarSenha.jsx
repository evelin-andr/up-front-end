import React, { useState } from 'react';
import { changePassword } from './api';

export default function AlterarSenha({ user, onNavigate, onPasswordChanged }) {
  const isActivationFlow = Boolean(user?.must_change_password);
  const isProf = user?.role === 'psychologist' || user?.role === 'clinic_admin';
  const backScreen = isProf ? 'minha-conta-profissional' : 'minha-conta';

  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');

  const [erroSenha, setErroSenha] = useState(false);
  const [msgErro, setMsgErro] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSalvarSenha = async (e) => {
    e.preventDefault();
    setMsgErro('');
    setErroSenha(false);

    if (!senhaAtual || !novaSenha || !confirmarSenha) {
      setErroSenha(true);
      setMsgErro('Preencha todos os campos obrigatórios.');
      return;
    }

    if (novaSenha.length < 6) {
      setErroSenha(true);
      setMsgErro('A nova senha deve ter no mínimo 6 caracteres.');
      return;
    }

    if (novaSenha !== confirmarSenha) {
      setErroSenha(true);
      setMsgErro('As novas senhas não coincidem.');
      return;
    }

    setLoading(true);
    try {
      await changePassword(senhaAtual.trim(), novaSenha.trim());
      setSucesso(true);
    } catch (err) {
      setErroSenha(true);
      setMsgErro(err.message || 'Não foi possível alterar a senha.');
    } finally {
      setLoading(false);
    }
  };

  const handleContinueAfterSuccess = async () => {
    if (onPasswordChanged) {
      await onPasswordChanged();
      return;
    }
    onNavigate(backScreen);
  };

  return (
    <div className="min-h-app bg-ivory flex flex-col justify-center items-center px-4 py-8">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm p-8 border border-gray-100">
        {sucesso ? (
          <div className="text-center space-y-4 py-4">
            <div className="w-16 h-16 bg-emerald-100 text-[#1b5e3a] font-bold rounded-2xl flex items-center justify-center mx-auto text-2xl shadow-inner">
              ✓
            </div>
            <h1 className="text-xl font-bold text-gray-800 tracking-wide">
              {isActivationFlow ? 'Conta ativada com sucesso!' : 'Senha alterada com sucesso!'}
            </h1>
            <p className="text-xs text-gray-500">
              Sua senha foi atualizada com segurança.
            </p>

            <button
              type="button"
              onClick={handleContinueAfterSuccess}
              className="w-full py-3.5 bg-[#1b5e3a] text-white font-medium rounded-xl hover:bg-[#14472c] transition duration-200 shadow-md text-sm mt-4 cursor-pointer"
            >
              {isActivationFlow ? 'Ir para o painel' : 'Voltar para Minha Conta'}
            </button>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <h1 className="text-xl font-bold text-gray-800 tracking-wide">
                {isActivationFlow ? 'Ativar Conta e Definir Senha' : 'Alterar Senha'}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                {isActivationFlow
                  ? 'Informe a senha padrão (ex.: Mudar@123) e crie sua nova senha de acesso.'
                  : 'Insira seus dados para atualizar a senha.'}
              </p>
            </div>

            {msgErro && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-center font-semibold text-xs">
                {msgErro}
              </div>
            )}

            <form onSubmit={handleSalvarSenha} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  {isActivationFlow ? 'Senha padrão:' : 'Senha atual:'}{' '}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={senhaAtual}
                  onChange={(e) => setSenhaAtual(e.target.value)}
                  placeholder={
                    isActivationFlow ? 'Digite a senha padrão' : 'Digite sua senha atual'
                  }
                  className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 ${
                    erroSenha
                      ? 'border-red-500 focus:ring-red-500 bg-red-50/20'
                      : 'border-gray-200 focus:ring-[#1b5e3a]'
                  }`}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Nova senha: <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder="Crie uma nova senha"
                  className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 ${
                    erroSenha
                      ? 'border-red-500 focus:ring-red-500 bg-red-50/20'
                      : 'border-gray-200 focus:ring-[#1b5e3a]'
                  }`}
                  required
                />
                <p className="text-[11px] text-gray-400 mt-1">Mínimo de 6 caracteres</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Confirmar nova senha: <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="Repita a nova senha"
                  className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 ${
                    erroSenha
                      ? 'border-red-500 focus:ring-red-500 bg-red-50/20'
                      : 'border-gray-200 focus:ring-[#1b5e3a]'
                  }`}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#1b5e3a] text-white font-medium rounded-xl hover:bg-[#14472c] disabled:opacity-60 transition duration-200 shadow-md text-sm mt-2 cursor-pointer"
              >
                {loading
                  ? 'Salvando...'
                  : isActivationFlow
                  ? 'Ativar conta e salvar senha'
                  : 'Salvar nova senha'}
              </button>
            </form>

            {!isActivationFlow && (
              <div className="text-center mt-6">
                <button
                  type="button"
                  onClick={() => onNavigate(backScreen)}
                  className="tap-area text-xs text-gray-500 hover:text-[#1b5e3a] font-semibold cursor-pointer"
                >
                  ← Voltar para Minha Conta
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
