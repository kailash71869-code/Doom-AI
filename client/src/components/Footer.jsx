import React, { useState } from 'react'
import { assets } from '../assets/assets'
import axios from 'axios'
import toast from 'react-hot-toast'
import { X } from 'lucide-react'

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

export const Footer = () => {
    const [email, setEmail] = useState('')
    const [message, setMessage] = useState('')
    const [showModal, setShowModal] = useState(false)
    const [sending, setSending] = useState(false)

    const handleSubscribeClick = (e) => {
        e.preventDefault()
        if (!email.trim()) {
            toast.error('Please enter your email first')
            return
        }
        setShowModal(true)
    }

    const handleSendMessage = async (e) => {
        e.preventDefault()
        try {
            setSending(true)
            const { data } = await axios.post('/api/public/subscribe', { email, message })
            if (data.success) {
                toast.success(data.message)
                setEmail('')
                setMessage('')
                setShowModal(false)
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            toast.error(error.message)
        } finally {
            setSending(false)
        }
    }

    return (
        <footer className="px-6 md:px-16 lg:px-24 xl:px-32 pt-8 w-full text-gray-500">
            <div className="flex flex-col md:flex-row justify-between w-full gap-10 border-b border-gray-500/30 pb-6">
                <div className="md:max-w-96">
                    <img className="h-9" src={assets.logo} alt="Quick AI" />
                    <p className="mt-6 text-sm">
                        Experience the power of AI with Quick AI. Transform your content creation process with our suite of premium AI tools. Write articles, generate images, and enhance your workflow.
                    </p>
                </div>
                <div className="flex-1 flex flex-col sm:flex-row items-start md:justify-end gap-10 sm:gap-16 lg:gap-20">
                    <div>
                        <h2 className="font-semibold mb-5 text-gray-800">Company</h2>
                        <ul className="text-sm space-y-2">
                            <li><a href="#">Home</a></li>
                            <li><a href="#">About us</a></li>
                            <li><a href="#">Contact us</a></li>
                            <li><a href="#">Privacy policy</a></li>
                        </ul>
                    </div>
                    <div>
                        <h2 className="font-semibold text-gray-800 mb-5">Subscribe to our newsletter</h2>
                        <div className="text-sm space-y-2">
                            <p>The latest news, articles, and resources, sent to your inbox weekly.</p>
                            <form onSubmit={handleSubscribeClick} className="flex items-center gap-2 pt-4">
                                <input
                                    className="border border-gray-500/30 placeholder-gray-500 focus:ring-2 ring-indigo-600 outline-none w-full max-w-64 h-9 rounded px-2"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Enter your email"
                                    required
                                />
                                <button type="submit" className="bg-primary w-24 h-9 text-white rounded cursor-pointer">Subscribe</button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
            <p className="pt-4 text-center text-xs md:text-sm pb-5">
                Copyright 2026 © <a href="https://prebuiltui.com">DOOM AI</a>. All Right Reserved.
            </p>

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl text-slate-700">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-lg font-semibold text-slate-800">Send Feedback or Report a Bug</h3>
                            <button type="button" onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-700 cursor-pointer">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <p className="text-xs text-gray-500 mb-4">Subscribed with <span className="font-medium text-slate-700">{email}</span>. Let us know any changes or bugs you'd like added!</p>
                        <form onSubmit={handleSendMessage} className="space-y-3">
                            <textarea
                                rows={4}
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Describe any changes, features, or bugs..."
                                className="w-full p-3 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                            <div className="flex items-center justify-between gap-2 pt-1">
                                <a
                                    href={`mailto:kailash71869@gmail.com?subject=Doom.AI Feedback from ${encodeURIComponent(email)}&body=${encodeURIComponent(message)}`}
                                    className="text-xs text-indigo-600 hover:underline"
                                >
                                    Also email directly
                                </a>
                                <div className="flex gap-2">
                                    <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-xs rounded-lg border border-gray-300 cursor-pointer">
                                        Cancel
                                    </button>
                                    <button type="submit" disabled={sending} className="px-4 py-2 text-xs rounded-lg bg-primary text-white cursor-pointer">
                                        {sending ? 'Sending...' : 'Send & Subscribe'}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </footer>
    )
}

export default Footer
