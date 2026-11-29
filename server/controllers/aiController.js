import sql from "../configs/db.js"
import { clerkClient } from "@clerk/express";
import cloudinary from "../configs/cloudinary.js";
import axios from "axios";
import fs from 'fs'
import pdf from 'pdf-parse/lib/pdf-parse.js'
import { incrementDemoUsage } from "../Middleware/auth.js";
import { deleteCache } from "../configs/redis.js";

const generateGeminiText = async (prompt, maxTokens = 1024) => {
    const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
    const { data } = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: Math.max(Number(maxTokens) || 1024, 1024),
                thinkingConfig: {
                    thinkingLevel: "low",
                },
            },
        }
    );
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
};

const getAuthUserId = (req) => (req.demoUserId ? req.demoUserId : req.auth().userId);

export const generteArticle = async (req,res) => {
    try {
        const userId = getAuthUserId(req);
        const { prompt, length } = req.body;
        const plan = req.plan;
        const free_usage = req.free_usage;

        if(plan!=='premium'  && free_usage>=10){
            return res.json({ success: false, message: "Limit reached. Upgrade to continue."})
        }

        const content = await generateGeminiText(prompt, length);

await sql` INSERT INTO creations(user_id, prompt, content, type)  
VALUES (${userId}, ${prompt}, ${content}, 'article')`;

if(plan!=='premium'){
   if (req.demoUserId) {
       incrementDemoUsage();
   } else {
       await clerkClient.users.updateUserMetadata(userId, {
        privateMetadata:{
            free_usage: free_usage +1
        }
       })
   }
}
await deleteCache(`user_creations:${userId}`);
res.json({ success:true, content})

    } catch(error){
        console.log(error.message)
        res.json({ success:false, message:error.message})
    }
}

export const generteBlogTitle = async (req,res) => {
    try {
        const userId = getAuthUserId(req);
        const { prompt } = req.body;
        const plan = req.plan;
        const free_usage = req.free_usage;

        if(plan!=='premium'  && free_usage>=10){
            return res.json({ success: false, message: "Limit reached. Upgrade to continue."})
        }

        const content = await generateGeminiText(prompt, 1024);

await sql` INSERT INTO creations(user_id, prompt, content, type)  
VALUES (${userId}, ${prompt}, ${content}, 'blog_title')`;

if(plan!=='premium'){
   if (req.demoUserId) {
       incrementDemoUsage();
   } else {
       await clerkClient.users.updateUserMetadata(userId, {
        privateMetadata:{
            free_usage: free_usage +1
        }
       })
   }
}
await deleteCache(`user_creations:${userId}`);
res.json({ success:true, content})

    } catch(error){
        console.log(error.message)
        res.json({ success:false, message:error.message})
    }
}


export const generteImage = async (req,res) => {
    try {
        const userId = getAuthUserId(req);
        const { prompt, publish } = req.body;
        const plan = req.plan;

        if(plan!=='premium'){
            return res.json({ success: false, message: "This feature is only avaiable for premium subscriptions"})
        }

       const formData = new FormData()
       formData.append('prompt', prompt)
       const  { data } = await axios.post("https://clipdrop-api.co/text-to-image/v1", formData, {
        headers: {'x-api-key': process.env.CLIPDROP_API_KEY,},
        responseType: "arraybuffer",
       })

       const base64Image = `data:image/png;base64,${Buffer.from(data, 'binary').toString('base64')}`;

       const {secure_url} = await cloudinary.uploader.upload(base64Image)

await sql` INSERT INTO creations(user_id, prompt, content, type, publish)  
VALUES (${userId}, ${prompt}, ${secure_url},'image', ${publish ?? false})`;

await deleteCache(`user_creations:${userId}`, ...(publish ? ['published_creations'] : []));
res.json({ success:true, content: secure_url})

    } catch(error){
        console.log(error.message)
        res.json({ success:false, message:error.message})
    }
}


export const removeImageBackGround = async (req,res) => {
    try {
        const userId = getAuthUserId(req);
        const image  = req.file;
        const plan = req.plan;

        if(plan!=='premium'){
            return res.json({ success: false, message: "This feature is only avaiable for premium subscriptions"})
        }

        if(!image){
            return res.json({ success: false, message: "Please upload an image" })
        }

       const {secure_url} = await cloudinary.uploader.upload(image.path, {
        transformation: [
            {
                effect: 'background_removal',
                background_removal: 'removal_the_background'
            }
        ]
       })

await sql` INSERT INTO creations(user_id, prompt, content, type)  
VALUES (${userId}, 'Remova background from image', ${secure_url},'image')`;

await deleteCache(`user_creations:${userId}`);
res.json({ success:true, content: secure_url})

    } catch(error){
        console.log(error.message)
        res.json({ success:false, message:error.message})
    }
}


export const removeImageObject = async (req,res) => {
    try {
        const userId = getAuthUserId(req);
        const { object } =req.body;
        const image = req.file;
        const plan = req.plan;


        if(plan!=='premium'){
            return res.json({ success: false, message: "This feature is only avaiable for premium subscriptions"})
        }

        if(!image){
            return res.json({ success: false, message: "Please upload an image" })
        }

       const { public_id }  = await cloudinary.uploader.upload(image.path)

        const imageUrl = cloudinary.url(public_id, {
            transformation: [{effect: `gen_remove:${object}`}],
            resource_type: 'image'
          }
       )

await sql` INSERT INTO creations(user_id, prompt, content, type)  
VALUES (${userId}, ${`Removed ${object} from image`}, ${imageUrl},'image')`;


await deleteCache(`user_creations:${userId}`);
res.json({ success:true, content: imageUrl})

    } catch(error){
        console.log(error.message)
        res.json({ success:false, message:error.message})
    }
}


export const resumeReview = async (req,res) => {
    try {
        const userId = getAuthUserId(req);
        const  resume = req.file;
        const plan = req.plan;


        if(plan!=='premium'){
            return res.json({ success: false, message: "This feature is only avaiable for premium subscriptions"})
        }

        if(!resume){
            return res.json({ success: false, message: "Please upload a PDF resume" })
        }

        if(resume.size>5*1024*1024){
            return res.json({ success:false, message: "Resume file size exceeds allowed sie (5mb)."})
        }

        const dataBuffer = fs.readFileSync(resume.path)
        const pdfData = await pdf(dataBuffer)

        const prompt = `Review the following resume and provide constructive feedback on its strenghts, weakness, and area for improvement. Resume Content:\n\n${pdfData.text}` 
        
        const content = await generateGeminiText(prompt, 2048);

await sql` INSERT INTO creations(user_id, prompt, content, type)  

VALUES (${userId}, 'Review the upload resume',${content}, 'resume-review')`;

await deleteCache(`user_creations:${userId}`);
res.json({ success:true, content: content})

    } catch(error){
        console.log(error.message)
        res.json({ success:false, message:error.message})
    }
}


