import React, { useState } from 'react';
import { forgotPassword, resetPassword } from './api';

export default function EsqueciSenha({ onNavigate }) {
  const [etapa, setEtapa] = useState('email'); // 'email' | 'codigo' | 'nova-senha'
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mensagemSucesso, setMensagemSucesso] = useState('');
  const [erro, setErro] = useState('');
  const [loading, setLoading] = useState(false);

  const handleEnviarEmail = async (e) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;

    setErro('');
    setLoading(true);

    try {
      await forgotPassword(normalizedEmail);
      setEmail(normalizedEmail);
      setEtapa('codigo');
    } catch (err) {
      setErro(err.message || 'Não foi possível enviar o código de recuperação.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmarCodigo = (e) => {
    e.preventDefault();
    const cleanedCode = codigo.trim();
    if (cleanedCode.length < 4) {
      setErro('Informe o código de verificação enviado para o seu e-mail.');
      return;
    }

    setErro('');
    setCodigo(cleanedCode);
    setEtapa('nova-senha');
  };

  const handleSalvarNovaSenha = async (e) => {
    e.preventDefault();
    setErro('');

    if (novaSenha.length < 6) {
      setErro('A nova senha deve ter no mínimo 6 caracteres.');
      return;
    }

    if (novaSenha !== confirmarSenha) {
      setErro('As senhas não coincidem!');
      return;
    }

    setLoading(true);

    try {
      const response = await resetPassword(email, codigo, novaSenha);
      setMensagemSucesso(response?.message || 'Senha redefinida com sucesso!');
      setTimeout(() => {
        onNavigate('login');
      }, 2000);
    } catch (err) {
      setErro(err.message || 'Código inválido ou expirado. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-app bg-ivory flex flex-col justify-center px-4 py-8">
      <div className="max-w-md mx-auto w-full bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
        {/* ETAPA 1: INSERIR E-MAIL */}
        {etapa === 'email' && (
          <>
            <div className="text-center space-y-1">
              <div className="w-12 h-12 bg-emerald-100 text-[#1b5e3a] font-bold rounded-2xl flex items-center justify-center mx-auto text-lg mb-2 shadow-sm">
                🔑
              </div>
              <h1 className="text-xl font-bold text-gray-900">Recuperar senha</h1>
              <p className="text-xs text-gray-500">
                Digite seu e-mail cadastrado para receber o código de recuperação.
              </p>
            </div>

            {erro && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-center font-medium text-xs">
                {erro}
              </div>
            )}

            <form onSubmit={handleEnviarEmail} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">E-mail</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@email.com"
                  className="w-full px-3.5 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a]"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#1b5e3a] text-white font-bold text-xs rounded-xl shadow-md hover:opacity-95 disabled:opacity-60 transition cursor-pointer"
              >
                {loading ? 'Enviando...' : 'Enviar código'}
              </button>
            </form>

            <div className="text-center text-xs pt-2">
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="tap-area text-[#1b5e3a] font-semibold hover:underline cursor-pointer"
              >
                Voltar para o login
              </button>
            </div>
          </>
        )}

        {/* ETAPA 2: CONFIRMAR CÓDIGO */}
        {etapa === 'codigo' && (
          <>
            <div className="text-center space-y-1">
              <div className="w-12 h-12 bg-emerald-100 text-[#1b5e3a] font-bold rounded-2xl flex items-center justify-center mx-auto text-lg mb-2 shadow-sm">
                ✉️
              </div>
              <h1 className="text-xl font-bold text-gray-900">Digite o código</h1>
              <p className="text-xs text-gray-500">
                Enviamos um código de verificação para <strong>{email}</strong>.
              </p>
            </div>

            {erro && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-center font-medium text-xs">
                {erro}
              </div>
            )}

            <form onSubmit={handleConfirmarCodigo} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Código de verificação
                </label>
                <input
                  type="text"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  placeholder="Ex: 123456"
                  maxLength={10}
                  className="w-full px-3.5 py-3 text-center text-lg tracking-widest bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a]"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-[#1b5e3a] text-white font-bold text-xs rounded-xl shadow-md hover:opacity-95 transition cursor-pointer"
              >
                Confirmar código
              </button>
            </form>

            <div className="text-center text-xs pt-2">
              <button
                type="button"
                onClick={() => {
                  setErro('');
                  setEtapa('email');
                }}
                className="text-gray-500 hover:underline cursor-pointer"
              >
                Alterar e-mail ou reenviar
              </button>
            </div>
          </>
        )}

        {/* ETAPA 3: ALTERAR SENHA */}
        {etapa === 'nova-senha' && (
          <>
            <div className="text-center space-y-1">
              <div className="w-12 h-12 bg-emerald-100 text-[#1b5e3a] font-bold rounded-2xl flex items-center justify-center mx-auto text-lg mb-2 shadow-sm">
                🔒
              </div>
              <h1 className="text-xl font-bold text-gray-900">Nova senha</h1>
              <p className="text-xs text-gray-500">Crie uma nova senha de acesso segura.</p>
            </div>

            {erro && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-center font-medium text-xs space-y-1">
                <p>{erro}</p>
                <button
                  type="button"
                  onClick={() => {
                    setErro('');
                    setEtapa('codigo');
                  }}
                  className="underline font-semibold cursor-pointer"
                >
                  Corrigir código
                </button>
              </div>
            )}

            {mensagemSucesso && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-[#1b5e3a] rounded-xl text-center font-semibold text-xs">
                {mensagemSucesso}
              </div>
            )}

            <form onSubmit={handleSalvarNovaSenha} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Nova senha</label>
                <input
                  type="password"
                  minLength={6}
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-3.5 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Confirmar nova senha
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="Repita a nova senha"
                  className="w-full px-3.5 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1b5e3a]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="w-full py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-[#1b5e3a] text-white font-bold rounded-xl shadow-md hover:opacity-95 disabled:opacity-60 transition cursor-pointer"
                >
                  {loading ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
