import { insertCreation } from "../configs/store.js";
import { clerkClient } from "@clerk/express";
import cloudinary from "../configs/cloudinary.js";
import axios from "axios";
import fs from 'fs'
import * as pdfParsePkg from 'pdf-parse'
import { incrementDemoUsage } from "../Middleware/auth.js";
import { deleteCache } from "../configs/redis.js";

const removeTempFile = (filePath) => {
    if (!filePath) return;
    fs.unlink(filePath, () => {});
};

const generateGeminiText = async (prompt, maxTokens = 1024) => {
    const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
    const payload = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: 0.7,
            maxOutputTokens: Math.max(Number(maxTokens) || 1024, 1024),
            thinkingConfig: {
                thinkingLevel: "low",
            },
        },
    };

    let lastError;
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            const { data } = await axios.post(url, payload);
            return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        } catch (err) {
            lastError = err;
            const status = err.response?.status;
            if ((status === 429 || status === 503) && attempt < 2) {
                await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
                continue;
            }
            throw err;
        }
    }
    throw lastError;
};

const getAuthUserId = (req) => (req.demoUserId ? req.demoUserId : req.auth().userId);

export const generteArticle = async (req,res) => {
    try {
        const userId = getAuthUserId(req);
        const { prompt, length } = req.body;
        const plan = req.plan;
        const free_usage = req.free_usage;

        if (!prompt || !String(prompt).trim()) {
            return res.json({ success: false, message: "Prompt is required" });
        }

        if(plan!=='premium'  && free_usage>=10){
            return res.json({ success: false, message: "Limit reached. Upgrade to continue."})
        }

        const content = await generateGeminiText(prompt, length);

await insertCreation({ userId, prompt, content, type: 'article' });

if(plan!=='premium'){
   if (req.demoUserId) {
       await incrementDemoUsage();
   } else {
       await clerkClient.users.updateUserMetadata(userId, {
        privateMetadata:{
            free_usage: free_usage +1
        }
       })
       await deleteCache(`user_free_usage:${userId}`);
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

        if (!prompt || !String(prompt).trim()) {
            return res.json({ success: false, message: "Prompt is required" });
        }

        if(plan!=='premium'  && free_usage>=10){
            return res.json({ success: false, message: "Limit reached. Upgrade to continue."})
        }

        const content = await generateGeminiText(prompt, 1024);

await insertCreation({ userId, prompt, content, type: 'blog_title' });

if(plan!=='premium'){
   if (req.demoUserId) {
       await incrementDemoUsage();
   } else {
       await clerkClient.users.updateUserMetadata(userId, {
        privateMetadata:{
            free_usage: free_usage +1
        }
       })
       await deleteCache(`user_free_usage:${userId}`);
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

        if (!prompt || !String(prompt).trim()) {
            return res.json({ success: false, message: "Prompt is required" });
        }

       const formData = new FormData()
       formData.append('prompt', prompt)
       const  { data } = await axios.post("https://clipdrop-api.co/text-to-image/v1", formData, {
        headers: {'x-api-key': process.env.CLIPDROP_API_KEY,},
        responseType: "arraybuffer",
       })

       const base64Image = `data:image/png;base64,${Buffer.from(data, 'binary').toString('base64')}`;

       const {secure_url} = await cloudinary.uploader.upload(base64Image)

await insertCreation({ userId, prompt, content: secure_url, type: 'image', publish: publish ?? false });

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

await insertCreation({ userId, prompt: 'Remove background from image', content: secure_url, type: 'image' });

await deleteCache(`user_creations:${userId}`);
res.json({ success:true, content: secure_url})

    } catch(error){
        console.log(error.message)
        res.json({ success:false, message:error.message})
    } finally {
        removeTempFile(req.file?.path);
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

        const trimmedObject = String(object || '').trim();
        if (!trimmedObject) {
            return res.json({ success: false, message: "Object name is required" });
        }
        if (trimmedObject.split(/\s+/).length > 1) {
            return res.json({ success: false, message: "Please enter only one object name" });
        }

       const { public_id }  = await cloudinary.uploader.upload(image.path)

        const imageUrl = cloudinary.url(public_id, {
            transformation: [{effect: `gen_remove:${trimmedObject}`}],
            resource_type: 'image'
          }
       )

await insertCreation({ userId, prompt: `Removed ${trimmedObject} from image`, content: imageUrl, type: 'image' });


await deleteCache(`user_creations:${userId}`);
res.json({ success:true, content: imageUrl})

    } catch(error){
        console.log(error.message)
        res.json({ success:false, message:error.message})
    } finally {
        removeTempFile(req.file?.path);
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
        let pdfData
        if (typeof pdfParsePkg.PDFParse === 'function') {
            const parser = new pdfParsePkg.PDFParse({ data: dataBuffer })
            try {
                pdfData = await parser.getText()
            } finally {
                await parser.destroy()
            }
        } else if (typeof pdfParsePkg.default === 'function') {
            pdfData = await pdfParsePkg.default(dataBuffer)
        } else {
            throw new Error('Unsupported pdf-parse module format')
        }

        if (!pdfData?.text?.trim()) {
            return res.json({ success: false, message: "Could not extract text from the uploaded PDF" });
        }

        const prompt = `Review the following resume and provide constructive feedback on its strenghts, weakness, and area for improvement. Resume Content:\n\n${pdfData.text}` 
        
        const content = await generateGeminiText(prompt, 2048);

await insertCreation({ userId, prompt: 'Review the uploaded resume', content, type: 'resume-review' });

await deleteCache(`user_creations:${userId}`);
res.json({ success:true, content: content})

    } catch(error){
        console.log(error.message)
        res.json({ success:false, message:error.message})
    } finally {
        removeTempFile(req.file?.path);
    }
}


