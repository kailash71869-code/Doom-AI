import React, { useEffect, useState } from 'react'
import { Show, useAuth, useUser } from '@clerk/react'
import { Gem, Sparkles, TrendingUp } from 'lucide-react'
import axios from 'axios'
import { CreationItems } from '../components/CreationItems'
import toast from 'react-hot-toast'
import { getAuthHeaders, getDemoPlan, isDemoMode, toggleDemoPlan } from '../utils/demo'

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

export const Dashboard = () => {
  const [creations, setCreations] = useState([])
  const [loading, setLoading] = useState(true)
  const [demo, setDemo] = useState(isDemoMode)
  const [demoPlan, setDemoPlan] = useState(getDemoPlan)

  const { getToken } = useAuth()
  const { user } = useUser()

  useEffect(() => {
    let active = true
    const loadDashboardData = async () => {
      try {
        const { data } = await axios.get('/api/user/get-user-creations', {
          headers: await getAuthHeaders(getToken)
        })
        if (!active) return
        if (data.success) {
          setCreations(data.creations)
        } else {
          toast.error(data.message)
        }
      } catch (error) {
        if (active) toast.error(error.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    loadDashboardData()
    return () => { active = false }
  }, [getToken])

  useEffect(() => {
    const syncDemo = () => {
      setDemo(isDemoMode())
      setDemoPlan(getDemoPlan())
    }
    window.addEventListener('demo-plan-change', syncDemo)
    return () => window.removeEventListener('demo-plan-change', syncDemo)
  }, [])

  return (
    <div className='h-full overflow-y-scroll p-6'>
      {/* Welcome Header */}
      <div className='mb-6'>
        <h1 className='text-2xl font-bold text-slate-800'>Welcome back{user ? `, ${user.firstName}` : ''} </h1>
        <p className='text-sm text-slate-500 mt-1'>Here's an overview of your AI creations</p>
      </div>

      {/* Stats Cards */}
      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-3xl'>
        {/*Total Creations Card */}
        <div className='flex justify-between items-center p-5 px-6 bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow'>
          <div>
            <p className='text-sm text-slate-500 font-medium'>Total Creations</p>
            <h2 className='text-2xl font-bold text-slate-800 mt-1'>{creations.length}</h2>
          </div>
          <div className='w-11 h-11 rounded-xl bg-gradient-to-br from-[#3588F2] to-[#0BB0D7] text-white flex justify-center items-center shadow-lg shadow-blue-200'>
            <Sparkles className='w-5 text-white'/>
          </div>
        </div>

        {/*Active Plan Card */}
         <div
          onClick={() => demo && !user && toggleDemoPlan()}
          className={`flex justify-between items-center p-5 px-6 bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow ${demo && !user ? 'cursor-pointer' : ''}`}
         >
          <div>
            <p className='text-sm text-slate-500 font-medium'>Active Plan</p>
            <h2 className='text-2xl font-bold text-slate-800 mt-1'>
              {demo && !user ? (demoPlan === 'premium' ? 'Premium' : 'Free') : (
                <Show when={{ plan: 'fees' }} fallback={<Show when={{ plan: 'premium' }} fallback="Free">Premium</Show>} >Premium</Show>
              )}
            </h2>
            {demo && !user && <p className='text-xs text-indigo-600 mt-0.5'>Click to switch plan</p>}
          </div>
          <div className='w-11 h-11 rounded-xl bg-gradient-to-br from-[#FF61C5] to-[#9E53EE] text-white flex justify-center items-center shadow-lg shadow-purple-200'>
            <Gem className='w-5 text-white'/>
          </div>
        </div>

        {/*This Month Card */}
        <div className='flex justify-between items-center p-5 px-6 bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow'>
          <div>
            <p className='text-sm text-slate-500 font-medium'>This Month</p>
            <h2 className='text-2xl font-bold text-slate-800 mt-1'>
              {creations.filter(c => {
                const d = new Date(c.createdAt ?? c.created_at)
                const now = new Date()
                return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
              }).length}
            </h2>
          </div>
          <div className='w-11 h-11 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#EF4444] text-white flex justify-center items-center shadow-lg shadow-orange-200'>
            <TrendingUp className='w-5 text-white'/>
          </div>
        </div>
      </div>

      {
        loading ? (
          <div className='flex justify-center items-center h-3/4'>
            <div className='animate-spin rounded-full h-11 w-11 border-3 border-purple-500 border-t-transparent'></div>
          </div>
        ): (<div className='space-y-3'>
        <p className='mt-6 mb-4 text-lg font-semibold text-slate-700'>Recent Creations</p>
        {
          creations.length === 0 ? (
            <p className='text-sm text-slate-500'>No creations yet. Pick any AI tool from the sidebar to get started!</p>
          ) : (
            creations.map((item) => <CreationItems key={item.id} item={item} />)
          )
        }
        </div>
        )
      }
    </div>
  )
}


export default Dashboard