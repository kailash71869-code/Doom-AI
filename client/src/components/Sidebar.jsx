import React, { useEffect, useState } from 'react'
import { useClerk, useUser, Show } from '@clerk/react'
import { NavLink, useNavigate } from 'react-router-dom'
import { House, SquarePen, Hash, ImageIcon, Eraser, Scissors, FileText, Users, LogOut, User } from 'lucide-react'
import { disableDemoMode, getDemoPlan, isDemoMode, toggleDemoPlan } from '../utils/demo'


const navItems=[
    { to: '/ai',
      label: 'Dashboard',
      Icon: House
    },
    { to: '/ai/write-article',
      label: 'Write Article',
      Icon: SquarePen
    },
    { to: '/ai/blog-titles',
      label: 'Blog Titles',
      Icon: Hash
    },
    { to: '/ai/generate-images',
      label: 'Generate Images',
      Icon: ImageIcon
    },
    { to: '/ai/remove-background',
      label: 'Remove Background',
      Icon: Eraser
    },
    { to: '/ai/remove-object',
      label: 'Remove Object',
      Icon: Scissors
    },
    { to: '/ai/review-resume',
      label: 'Review Resume',
      Icon: FileText
    },
    { to: '/ai/community',
      label: 'Community',
      Icon: Users
    },
]
export const Sidebar = ({ sidebar, setSidebar }) => {

    const navigate = useNavigate()
    const { user } = useUser()
    const { signOut, openUserProfile } = useClerk()
    const [demo, setDemo] = useState(isDemoMode)
    const [demoPlan, setDemoPlan] = useState(getDemoPlan)

    useEffect(() => {
      const syncDemo = () => {
        setDemo(isDemoMode())
        setDemoPlan(getDemoPlan())
      }
      window.addEventListener('demo-plan-change', syncDemo)
      return () => window.removeEventListener('demo-plan-change', syncDemo)
    }, [])

    if (!user && !demo) return null

  return (
    <div className={`w-60 shrink-0 bg-white border-r border-gray-200 flex flex-col justify-between items-center max-sm:absolute top-0 bottom-0 left-0 z-20 sm:static sm:translate-x-0 ${sidebar ? 'translate-x-0' : '-translate-x-full'} transition-all duration-300 ease-in-out`}>
        <div className='my-7 w-full'>
            {user ? (
              <>
                <img src={ user.imageUrl } alt="User avatar" className='w-13 rounded-full mx-auto' />
                <h1 className='mt-1 text-center'>{user.fullName}</h1>
              </>
            ) : (
              <>
                <div className='w-13 h-13 rounded-full mx-auto bg-gradient-to-br from-[#3C81F6] to-[#9234EA] text-white flex items-center justify-center'>
                  <User className='w-6 h-6' />
                </div>
                <h1 className='mt-1 text-center font-medium text-slate-800'>Demo User</h1>
              </>
            )}

            <div className='px-6 mt-5 text-sm text-gray-600 font-medium'>
                {navItems.map(({ to, label, Icon }) => (
                    <NavLink key={to} to={to} end={to === '/ai'} onClick={() => setSidebar(false)} className={({isActive})=> `px-3.5 py-2.5 flex items-center gap-3 rounded ${isActive ? 'bg-gradient-to-r from-[#3C81F6] to-[#9234EA] text-white' : ''}`}>
                        {({ isActive }) => (
                                <>
                                <Icon className={`w-4 h-4 ${isActive ? 'text-white': ''}` }/>
                                {label}
                                </>
                        )}
                    </NavLink>
                ))}
            </div>
        </div>

        <div className='w-full border-t border-gray-200 p-4 px-7 flex items-center justify-between'>
            <div onClick={() => (user ? openUserProfile() : toggleDemoPlan())} className='flex gap-2 items-center cursor-pointer'>
               {user ? (
                 <img src={user.imageUrl} className='w-8 rounded-full' alt="" />
               ) : (
                 <div className='w-8 h-8 rounded-full bg-gradient-to-br from-[#3C81F6] to-[#9234EA] text-white flex items-center justify-center text-xs font-semibold'>
                   D
                 </div>
               )}
               <div>
                <h1 className='text-sm font-medium'>{user ? user.fullName : 'Demo User'}</h1>
                <p className='text-xs text-gray-500'>
                    {user ? (
                      <>
                        <Show when={{ plan: 'fees' }} fallback={<Show when={{ plan: 'premium' }} fallback="Free">Premium</Show>}>Premium</Show>{' '}
                        Plan
                      </>
                    ) : (
                      <span className='text-indigo-600 font-medium'>
                        {demoPlan === 'premium' ? 'Premium Plan' : 'Free Plan'} (Switch)
                      </span>
                    )}
                </p> 
               </div>
            </div>
                <button
                    type="button"
                    aria-label="Log out"
                    onClick={() => {
                      if (user) {
                        signOut({ redirectUrl: '/' })
                      } else {
                        disableDemoMode()
                        navigate('/')
                      }
                    }}
                    className="text-gray-400 hover:text-gray-700 transition cursor-pointer"
                >
                    <LogOut className="w-4.5" />
                </button>
        </div>
    </div>
  )
}

export default Sidebar