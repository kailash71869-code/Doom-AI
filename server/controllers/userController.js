import sql from "../configs/db.js"
import { deleteCache, getCache, setCache } from "../configs/redis.js"



export const getUserCreations = async(req,res) => {
    try {
        const { userId } = req.demoUserId ? { userId: req.demoUserId } : req.auth()
        const cacheKey = `user_creations:${userId}`;
        const cached = await getCache(cacheKey);
        if (cached) {
            return res.json({ success: true, creations: cached });
        }

        const creations = await sql`SELECT * FROM creations WHERE user_id = ${userId} ORDER BY created_at DESC`;
        await setCache(cacheKey, creations, 60);

        res.json({ success: true, creations});
    }catch(error){
        res.json({ success: false, message: error.message});
    }
}

export const getPublishedCreations = async(req,res) => {
    try {
        const cacheKey = 'published_creations';
        const cached = await getCache(cacheKey);
        if (cached) {
            return res.json({ success: true, creations: cached });
        }

        const creations = await sql`SELECT * FROM creations WHERE publish=true ORDER BY created_at DESC`;
        await setCache(cacheKey, creations, 60);

        res.json({ success: true, creations});
    }catch(error){
        res.json({ success: false, message: error.message});
    }
}


export const toggleLikeCreation = async(req,res) => {
    try {

        const {userId } = req.demoUserId ? { userId: req.demoUserId } : req.auth()
        const {id} = req.body

        const [ creation ] = await sql`SELECT * FROM creations WHERE id=${id}`

        if(!creation){
            return res.json({ success: false, message: "Creation not found"})
        }

        const currentLikes = creation.likes || [];
        const userIdStr = userId.toString();
        let updatedLike;
        let message;

        if(currentLikes.includes(userIdStr)){
            updatedLike = currentLikes.filter((user)=>user !== userIdStr);
            message = 'Creation Unliked'
        }else{
            updatedLike = [...currentLikes, userIdStr]
            message = 'Creation Liked'
        }

        const formattedArray = `{${updatedLike.join(',')}}`

        await sql`UPDATE creations SET likes = ${formattedArray}::text[] WHERE id= ${id}`;
        await deleteCache('published_creations', `user_creations:${creation.user_id}`);

        res.json({ success: true, message});
    }catch(error){
        res.json({ success: false, message: error.message});
    }
}