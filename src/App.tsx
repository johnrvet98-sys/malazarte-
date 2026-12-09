import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { DataProvider } from './hooks/useData'
import { supabaseConfigurado } from './lib/supabase'
import { AcoesProvider } from './components/Acoes'
import { Carregando, ToastProvider } from './components/ui'
import Layout from './components/Layout'
import { Configurar, Login, Pendente } from './pages/Entrada'
import Inicio from './pages/Inicio'
import Agenda from './pages/Agenda'
import Clientes from './pages/Clientes'
import Servicos from './pages/Servicos'
import Estoque from './pages/Estoque'
import Financeiro from './pages/Financeiro'
import Equipe from './pages/Equipe'
import Perfil from './pages/Perfil'
import MeuWhatsApp from './pages/MeuWhatsApp'
import { WhatsAppProvider } from './hooks/useWhatsApp'

function Rotas() {
  const { session, profile, loading, isAdmin } = useAuth()
  if (loading) return <div className="min-h-full grid place-items-center"><Carregando /></div>
  if (!session) return <Login />
  if (!profile) return <div className="min-h-full grid place-items-center"><Carregando /></div>
  if (profile.status !== 'aprovado') return <Pendente />

  return (
    <DataProvider>
      <WhatsAppProvider>
      <AcoesProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Inicio />} />
            <Route path="agenda" element={<Agenda />} />
            <Route path="clientes" element={<Clientes />} />
            <Route path="servicos" element={<Servicos />} />
            <Route path="estoque" element={<Estoque />} />
            <Route path="financeiro" element={<Financeiro />} />
            <Route path="perfil" element={<Perfil />} />
            <Route path="whatsapp" element={<MeuWhatsApp />} />
            {isAdmin && <Route path="equipe" element={<Equipe />} />}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AcoesProvider>
      </WhatsAppProvider>
    </DataProvider>
  )
}

export default function App() {
  return (
    <ToastProvider>
      {supabaseConfigurado ? (
        <BrowserRouter>
          <AuthProvider>
            <Rotas />
          </AuthProvider>
        </BrowserRouter>
      ) : (
        <Configurar />
      )}
    </ToastProvider>
  )
}
