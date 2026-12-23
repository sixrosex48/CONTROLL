import { useCallback, useEffect, useState } from 'react'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { AccountPage } from './pages/AccountPage'
import { AdminPage } from './pages/AdminPage'
import { MotosPage } from './pages/MotosPage'
import { ForoPage } from './pages/ForoPage'
import { PerfilPage } from './pages/PerfilPage'
import { PublicacionPage } from './pages/PublicacionPage'
import { MensajesPage } from './pages/MensajesPage'
import { fetchConAuth } from './api/fetchConAuth'
import './App.css'

function getViewFromHash() {
  if (window.location.hash === '#/login') return 'login'
  if (window.location.hash === '#/registro') return 'register'
  if (window.location.hash === '#/app') return 'private'
  if (window.location.hash === '#/admin') return 'admin'
  if (window.location.hash === '#/motos') return 'motos'
  if (window.location.hash.startsWith('#/mensajes')) return 'messages'
  if (window.location.hash.startsWith('#/foro')) return 'forum'
  if (window.location.hash.startsWith('#/perfil/')) return 'profile'
  if (window.location.hash.startsWith('#/publicacion/')) return 'post'
  return 'home'
}

function getRouteId() {
  return window.location.hash.split('/')[2] || ''
}

function App() {
  const [view, setView] = useState(getViewFromHash)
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
      messages: '#/mensajes',
    }[nextView]
    const targetHash = nextView === 'profile' ? `#/perfil/${id}`
      : nextView === 'messages' ? (id ? `#/mensajes/${id}` : '#/mensajes')
      : nextView === 'post' ? `#/publicacion/${id}`
        : nextHash
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash
    }
    setView(nextView)
    window.scrollTo(0, 0)
  }, [])

  const clearSession = useCallback(() => {
    sessionStorage.removeItem('controll_token')
    setUsuario(null)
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
          const privateViews = ['motos', 'forum', 'profile', 'post', 'messages']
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
      const nextView = getViewFromHash()
      setView((previousView) => {
        if (previousView !== nextView) window.scrollTo(0, 0)
        return nextView
      })
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    if (!sessionReady) return
    if ((view === 'private' || view === 'admin' || view === 'motos' || view === 'forum' || view === 'profile' || view === 'post' || view === 'messages') && !usuario) {
      if (window.location.hash !== '#/login') window.location.hash = '#/login'
    } else if (view === 'admin' && usuario.rol !== 'admin') {
      if (window.location.hash !== '#/') window.location.hash = '#/'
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
    setUsuario(null)
    navigateTo('home')
  }

  if (view === 'forum' && usuario) {
    return <ForoPage {...signedInNavigation} onOpenPost={(id) => navigateTo('post', id)} onLogout={logout} onUnauthorized={clearSession} />
  }

  if (view === 'post' && usuario) {
    return <PublicacionPage postId={getRouteId()} usuario={usuario} {...signedInNavigation} onLogout={logout} onUnauthorized={clearSession} />
  }

  if (view === 'profile' && usuario) {
    return <PerfilPage profileId={getRouteId()} usuario={usuario} onOpenPost={(id) => navigateTo('post', id)} onGoMessages={(id) => navigateTo('messages', id)} {...signedInNavigation} onLogout={logout} onUnauthorized={clearSession} />
  }

  if (view === 'messages' && usuario) return <MensajesPage usuario={usuario} initialUserId={getRouteId()} onGoMessages={(id) => navigateTo('messages', id)} {...signedInNavigation} onLogout={logout} onUnauthorized={clearSession} />

  if (view === 'private' && usuario) {
    return (
      <AccountPage
        usuario={usuario}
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
        onBack={() => navigateTo('private')}
        onGoToMotos={signedInNavigation.onGoMotos}
        onGoToForum={signedInNavigation.onGoForum}
        onGoToProfile={signedInNavigation.onGoMyProfile}
        onLogout={logout}
      />
    )
  }

  if (view === 'motos' && usuario) {
    return (
      <MotosPage
        onUnauthorized={clearSession}
        onBack={() => navigateTo('private')}
        onGoForum={signedInNavigation.onGoForum}
        onGoMyProfile={signedInNavigation.onGoMyProfile}
        onGoAccount={signedInNavigation.onGoAccount}
        onGoAdmin={signedInNavigation.onGoAdmin}
        onLogout={logout}
      />
    )
  }

  return (
    <HomePage
      onGoToLogin={() => navigateTo('login')}
      onGoToRegister={() => navigateTo('register')}
    />
  )
}

export default App
