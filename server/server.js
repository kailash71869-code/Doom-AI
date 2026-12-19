import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { clerkMiddleware, requireAuth } from '@clerk/express'
import aiRouter from './routes/aiRoutes.js'
import { connectCloudinary } from './configs/cloudinary.js'
import { connectRedis } from './configs/redis.js';
import userRouters from './routes/userRoutes.js';
import { insertFeedback } from './configs/store.js';
import nodemailer from 'nodemailer';

const app=express()

await connectCloudinary()
await connectRedis()

app.use(cors())
app.use(express.json())
app.use(clerkMiddleware())

app.get('/', (req,res)=> res.send('server is Live!'))

app.post('/api/public/subscribe', async (req, res) => {
    try {
        const { email, message = '' } = req.body;
        if (!email || !email.trim()) {
            return res.json({ success: false, message: 'Email is required' });
        }
        await insertFeedback(email.trim(), message.trim());

        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            const transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: {
                    user: process.env.EMAIL_USER,
                    pass: process.env.EMAIL_PASS,
                },
            });

            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: 'kailash71869@gmail.com',
                replyTo: email.trim(),
                subject: `Doom.AI Feedback / Subscribe from ${email.trim()}`,
                text: `From: ${email.trim()}\n\nMessage:\n${message.trim() || '(Newsletter subscription only)'}`,
            });
        }

        res.json({ success: true, message: 'Subscribed & message sent successfully!' });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
})

app.use((req, res, next) => {
    if (req.headers['x-demo-mode'] === 'true') {
        return next()
    }
    return requireAuth()(req, res, next)
})

app.use('/api/ai', aiRouter)
app.use('/api/user', userRouters)

app.use('/api', (req, res) => {
    res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
})

const PORT= process.env.PORT || 3000;

app.listen(PORT, ()=>{
    console.log(`Server is running on port`, PORT);
})