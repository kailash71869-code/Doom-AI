import React, { useEffect, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { assets } from '../assets/assets'
import { Crown, LogOut, Menu, Sparkles, X } from 'lucide-react'
import { SignIn, UserButton, useUser } from '@clerk/react'
import Sidebar from '../components/Sidebar'
import { disableDemoMode, getDemoPlan, isDemoMode, toggleDemoPlan } from '../utils/demo'

export const Layout = () => {

  const navigate = useNavigate()
  const [sidebar, setSidebar] = useState(false)
  const [demo, setDemo] = useState(isDemoMode)
  const [demoPlan, setDemoPlan] = useState(getDemoPlan)
  const { user } = useUser()

  useEffect(() => {
    if (user && isDemoMode()) {
      disableDemoMode()
    }
  }, [user])

  useEffect(() => {
    const syncDemo = () => {
      setDemo(isDemoMode())
      setDemoPlan(getDemoPlan())
    }
    window.addEventListener('demo-plan-change', syncDemo)
    return () => window.removeEventListener('demo-plan-change', syncDemo)
  }, [])

  const handleExitDemo = () => {
    disableDemoMode()
    navigate('/')
  }

  return user || demo ? (
    <div className='flex flex-col items-start justify-start h-dvh bg-[#F4F7FB]'>

      <nav className='w-full px-4 sm:px-8 min-h-16 flex items-center justify-between bg-white border-b border-gray-200'>
        <img className='cursor-pointer w-28 sm:w-44' src={assets.logo} alt="Quick AI" onClick={() => navigate('/')} />

        <div className='flex items-center gap-2 sm:gap-3'>
          {demo && !user ? (
            <>
              <span className='hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200'>
                <Sparkles className='w-3.5 h-3.5' />
                Demo Mode
              </span>
              <button
                type='button'
                onClick={toggleDemoPlan}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition border ${
                  demoPlan === 'premium'
                    ? 'bg-gradient-to-r from-[#FF61C5] to-[#9E53EE] text-white border-transparent shadow-sm'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                }`}
              >
                <Crown className='w-3.5 h-3.5 shrink-0' />
                <span className='sm:hidden'>{demoPlan === 'premium' ? 'Premium' : 'Free · Switch'}</span>
                <span className='hidden sm:inline'>{demoPlan === 'premium' ? 'Premium Plan' : 'Free Plan · Switch to Premium'}</span>
              </button>
              <button
                type='button'
                onClick={handleExitDemo}
                className='inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition cursor-pointer'
              >
                <LogOut className='w-3.5 h-3.5' />
                <span className='hidden sm:inline'>Exit Demo</span>
              </button>
            </>
          ) : (
            <UserButton />
          )}

          {
            sidebar ? <X onClick={() => setSidebar(false)} className='w-6 h-6 text-gray-600 sm:hidden cursor-pointer' />
            : <Menu onClick={() => setSidebar(true)} className='w-6 h-6 text-gray-600 sm:hidden cursor-pointer' />
          }
        </div>
      </nav>

      <div className='relative flex w-full flex-1 overflow-hidden'>
        {sidebar && (
          <div
            onClick={() => setSidebar(false)}
            className='fixed inset-0 top-16 bg-black/30 z-10 sm:hidden'
          />
        )}
        <Sidebar sidebar={sidebar} setSidebar={setSidebar} />

        <div className='flex-1 bg-[#F4F7FB] overflow-hidden'>
          <Outlet />
        </div>
      </div>
    </div>
  ) :
  (
    <div className='flex items-center justify-center min-h-dvh p-4'>
      <SignIn />
    </div>
  )
}

export default Layout