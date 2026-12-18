import { useCallback, useEffect, useState } from 'react'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { AccountPage } from './pages/AccountPage'
import { AdminPage } from './pages/AdminPage'
import { fetchConAuth } from './api/fetchConAuth'
import './App.css'

function getViewFromHash() {
  if (window.location.hash === '#/login') return 'login'
  if (window.location.hash === '#/registro') return 'register'
  if (window.location.hash === '#/app') return 'private'
  if (window.location.hash === '#/admin') return 'admin'
  return 'home'
}

function App() {
  const [view, setView] = useState(getViewFromHash)
  const [usuario, setUsuario] = useState(null)
  const [sessionReady, setSessionReady] = useState(
    () => !sessionStorage.getItem('controll_token'),
  )

  const navigateTo = useCallback((nextView) => {
    const nextHash = {
      home: '#/',
      login: '#/login',
      register: '#/registro',
      private: '#/app',
      admin: '#/admin',
    }[nextView]
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash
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
          navigateTo('private')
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
    if ((view === 'private' || view === 'admin') && !usuario) {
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

  if (view === 'private' && usuario) {
    return (
      <AccountPage
        usuario={usuario}
        onGoToAdmin={() => navigateTo('admin')}
        onLogout={() => {
          sessionStorage.removeItem('controll_token')
          setUsuario(null)
          navigateTo('home')
        }}
      />
    )
  }

  if (view === 'admin' && usuario?.rol === 'admin') {
    return (
      <AdminPage
        onUnauthorized={clearSession}
        onBack={() => navigateTo('private')}
        onLogout={() => {
          sessionStorage.removeItem('controll_token')
          setUsuario(null)
          navigateTo('home')
        }}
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
