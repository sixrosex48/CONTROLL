import { useCallback, useEffect, useRef, useState } from 'react'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { AccountPage } from './pages/AccountPage'
import { AdminPage } from './pages/AdminPage'
import { MotosPage } from './pages/MotosPage'
import { GastosMotoPage } from './pages/GastosMotoPage'
import { ForoPage } from './pages/ForoPage'
import { PerfilPage } from './pages/PerfilPage'
import { PublicacionPage } from './pages/PublicacionPage'
import { MensajesPage } from './pages/MensajesPage'
import { fetchConAuth } from './api/fetchConAuth'
import { conPersianas } from './persianas'
import './ui.css'

function getViewFromHash() {
  if (window.location.hash === '#/login') return 'login'
  if (window.location.hash === '#/registro') return 'register'
  if (window.location.hash === '#/app') return 'private'
  if (window.location.hash === '#/admin') return 'admin'
  if (window.location.hash === '#/motos') return 'motos'
  if (window.location.hash.startsWith('#/gastos')) return 'expenses'
  if (window.location.hash.startsWith('#/mensajes')) return 'messages'
  if (window.location.hash.startsWith('#/foro')) return 'forum'
  if (window.location.hash.startsWith('#/perfil/')) return 'profile'
  if (window.location.hash.startsWith('#/publicacion/')) return 'post'
  return 'home'
}

function getRouteId() {
  return window.location.hash.split('/')[2] || ''
}

const readRoute = () => ({ view: getViewFromHash(), id: getRouteId() })

function App() {
  const [{ view, id: routeId }, setRoute] = useState(readRoute)
  const vistaRef = useRef(view)
  const [usuario, setUsuario] = useState(null)
  const [sessionReady, setSessionReady] = useState(
    () => !sessionStorage.getItem('controll_token'),
  )

  const navigateTo = useCallback((nextView, id) => {
    const nextHash = {
      home: '#/',
      login: '#/login',
      register: '#/registro',
      private: '#/app',
      admin: '#/admin',
      motos: '#/motos',
      forum: '#/foro',
    }[nextView]
    const targetHash = nextView === 'profile' ? `#/perfil/${id}`
      : nextView === 'messages' ? (id ? `#/mensajes/${id}` : '#/mensajes')
      : nextView === 'expenses' ? (id ? `#/gastos/${id}` : '#/gastos')
      : nextView === 'post' ? `#/publicacion/${id}`
        : nextHash
    if (window.location.hash !== targetHash) {
      // El cambio de página lo hace el evento hashchange.
      window.location.hash = targetHash
    } else {
      setRoute(readRoute())
    }
  }, [])

  const clearSession = useCallback(() => {
    sessionStorage.removeItem('controll_token')
    setSessionReady(true)
    navigateTo('login')
  }, [navigateTo])

  useEffect(() => {
    let active = true

    async function restoreSession() {
      if (!sessionStorage.getItem('controll_token')) {
        return
      }
      const requestedView = getViewFromHash()
      const requestedId = getRouteId()

      try {
        const response = await fetchConAuth('/yo', {}, () => {
          if (active) clearSession()
        })
        if (!response.ok) {
          if (active) clearSession()
          return
        }

        const restoredUser = await response.json()
        if (restoredUser?.id == null || typeof restoredUser.rol !== 'string') {
          if (active) clearSession()
          return
        }

        if (active) {
          setUsuario(restoredUser)
          setSessionReady(true)
          const privateViews = ['motos', 'expenses', 'forum', 'profile', 'post', 'messages']
          if (restoredUser.rol === 'admin') privateViews.push('admin')
          navigateTo(privateViews.includes(requestedView) ? requestedView : 'private', requestedId)
        }
      } catch {
        if (active) clearSession()
      }
    }

    restoreSession()
    return () => {
      active = false
    }
  }, [clearSession, navigateTo])

  useEffect(() => {
    function handleHashChange() {
      const next = readRoute()
      const cambiar = () => {
        // La sesión se borra con la pantalla ya tapada, para que no se asome otra página.
        if (!sessionStorage.getItem('controll_token')) setUsuario(null)
        setRoute((previous) => {
          if (previous.view === next.view && previous.id === next.id) return previous
          return next
        })
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
      // Elegir otra moto u otra conversación no es cambiar de sección.
      if (next.view === vistaRef.current) cambiar()
      else conPersianas(cambiar)
      vistaRef.current = next.view
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    if (!sessionReady) return
    // Se lee de la dirección y no del estado: al salir, la dirección cambia primero.
    const current = getViewFromHash()
    if (!['home', 'login', 'register'].includes(current) && !usuario) {
      window.location.hash = '#/login'
    } else if (current === 'admin' && usuario.rol !== 'admin') {
      window.location.hash = '#/app'
    }
  }, [view, usuario, sessionReady])

  if (!sessionReady) return null

  if (view === 'login') {
    return (
      <LoginPage
        onBackToHome={() => navigateTo('home')}
        onGoToRegister={() => navigateTo('register')}
        onLoginSuccess={(loggedInUser) => {
          setUsuario(loggedInUser)
          setSessionReady(true)
          navigateTo('private')
        }}
      />
    )
  }

  if (view === 'register') {
    return (
      <RegisterPage
        onBackToHome={() => navigateTo('home')}
        onRegistered={() => navigateTo('login')}
      />
    )
  }

  const signedInNavigation = {
    onGoForum: () => navigateTo('forum'),
    onGoProfile: (id) => navigateTo('profile', id),
    onGoMyProfile: () => navigateTo('profile', usuario.id),
    onGoMotos: () => navigateTo('motos'),
    onGoAccount: () => navigateTo('private'),
    onGoAdmin: usuario?.rol === 'admin' ? () => navigateTo('admin') : undefined,
  }

  const logout = () => {
    sessionStorage.removeItem('controll_token')
    navigateTo('home')
  }

  if (view === 'forum' && usuario) {
    return <ForoPage {...signedInNavigation} onOpenPost={(id) => navigateTo('post', id)} onLogout={logout} onUnauthorized={clearSession} />
  }

  if (view === 'post' && usuario) {
    return <PublicacionPage key={routeId} postId={routeId} usuario={usuario} {...signedInNavigation} onLogout={logout} onUnauthorized={clearSession} />
  }

  if (view === 'profile' && usuario) {
    return <PerfilPage key={routeId} profileId={routeId} usuario={usuario} onOpenPost={(id) => navigateTo('post', id)} onGoMessages={(id) => navigateTo('messages', id)} {...signedInNavigation} onLogout={logout} onUnauthorized={clearSession} />
  }

  if (view === 'messages' && usuario) return <MensajesPage usuario={usuario} initialUserId={routeId} onGoMessages={(id) => navigateTo('messages', id)} {...signedInNavigation} onLogout={logout} onUnauthorized={clearSession} />

  if (view === 'private' && usuario) {
    return (
      <AccountPage
        usuario={usuario}
        onGoToExpenses={() => navigateTo('expenses')}
        onGoToMotos={signedInNavigation.onGoMotos}
        onGoToForum={signedInNavigation.onGoForum}
        onGoToProfile={signedInNavigation.onGoMyProfile}
        onGoToAdmin={signedInNavigation.onGoAdmin}
        onLogout={logout}
      />
    )
  }

  if (view === 'admin' && usuario?.rol === 'admin') {
    return (
      <AdminPage
        onUnauthorized={clearSession}
        onExit={() => navigateTo('private')}
      />
    )
  }

  if (view === 'motos' && usuario) {
    return (
      <MotosPage
        onUnauthorized={clearSession}
        onGoExpenses={(id) => navigateTo('expenses', id)}
        onGoForum={signedInNavigation.onGoForum}
        onGoMyProfile={signedInNavigation.onGoMyProfile}
        onGoAccount={signedInNavigation.onGoAccount}
        onGoAdmin={signedInNavigation.onGoAdmin}
        onLogout={logout}
      />
    )
  }

  if (view === 'expenses' && usuario) {
    return (
      <GastosMotoPage
        motoId={routeId}
        onSelectMoto={(id) => navigateTo('expenses', id)}
        {...signedInNavigation}
        onLogout={logout}
        onUnauthorized={clearSession}
      />
    )
  }

  if (view !== 'home') return null

  return (
    <HomePage
      onGoToLogin={() => navigateTo('login')}
      onGoToRegister={() => navigateTo('register')}
    />
  )
}

export default App
