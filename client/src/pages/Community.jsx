import React, { useEffect, useState } from 'react'
import { useAuth, useUser } from '@clerk/react'
import { Heart } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { getAuthHeaders, isDemoMode } from '../utils/demo'

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

export const Community = () => {

  const [creations, setCreations] = useState([])

  const { user } = useUser()
  const currentUserId = user?.id || (isDemoMode() ? 'demo_user' : null)
  const [loading, setLoading] = useState(false)

  const { getToken } = useAuth()

  const fetchCreations = async () => {
    try {
      const { data } = await axios.get('/api/user/get-published-creations', {
        headers: await getAuthHeaders(getToken)
      })

      if(data.success){
        setCreations(data.creations)
      }else{
        toast.error(data.message)
      }
    }catch(error){
      toast.error(error.message)
    }
    setLoading(false)
  }

  const imageLikeToggle = async(id) =>{
    try{
       const { data } = await axios.post('/api/user/toggle-like-creation',{id}, {
        headers: await getAuthHeaders(getToken)
      })
      if(data.success){
        toast.success(data.message)
        await fetchCreations()
      }else{
        toast.error(data.message)
      }
    }catch(error){
      toast.error(error.message)
    }
    setLoading(false)
  }

  useEffect(()=> {
    if (!user && !isDemoMode()) return
    let active = true
    const loadCreations = async () => {
      try {
        const { data } = await axios.get('/api/user/get-published-creations', {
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
    loadCreations()
    return () => { active = false }
  }, [user, getToken])


  return !loading ? (
    <div className='flex-1 h-full flex flex-col gap-4 p-4 sm:p-6'>
      <h1 className='text-lg font-semibold text-slate-700'>Creations</h1>
    <div className='bg-white h-full w-full rounded-xl overflow-y-scroll p-3 sm:p-4'>
     <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
     {creations.map((creation) => (
      <div key={creation.id} className='relative group aspect-square overflow-hidden rounded-lg'>
        <img src={creation.content} alt="" className='w-full h-full object-cover rounded-lg' />
      <div className='absolute inset-0 flex gap-2 items-end justify-between p-3 bg-gradient-to-b from-transparent via-transparent to-black/75 sm:to-transparent sm:group-hover:to-black/80 text-white rounded-lg transition'>
        <p className='text-xs sm:text-sm line-clamp-2 sm:hidden sm:group-hover:block'>{creation.prompt}</p>
        <div className='flex gap-1 items-center ml-auto shrink-0'>
          <p>{(creation.likes || []).length}</p>
          <Heart onClick={()=> imageLikeToggle(creation.id)} className={`min-w-5 h-5 hover:scale-110 cursor-pointer ${currentUserId && (creation.likes || []).includes(currentUserId) ? 'fill-red-500 text-red-600' : 'text-white'}`} />
        </div>
      </div>
      </div>
     ))}
     </div>
    </div>
    </div>
  ) : (
    <div className='flex justify-center items-center h-full'>
      <span className='w-10 h-10 my-1 rounded-full border-3 border-primary border-t-transparent animate-spin'></span>
    </div>
  )
}

export default Community