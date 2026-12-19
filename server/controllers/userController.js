import { getPublishedCreationsList, getUserCreationsList, toggleCreationLike } from "../configs/store.js"
import { deleteCache, getCache, setCache } from "../configs/redis.js"



export const getUserCreations = async(req,res) => {
    try {
        const { userId } = req.demoUserId ? { userId: req.demoUserId } : req.auth()
        const cacheKey = `user_creations:${userId}`;
        const cached = await getCache(cacheKey);
        if (cached) {
            return res.json({ success: true, creations: cached });
        }

        const creations = await getUserCreationsList(userId);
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

        const creations = await getPublishedCreationsList();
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
        if (!id) {
            return res.json({ success: false, message: "Creation id is required" });
        }

        const result = await toggleCreationLike(id, userId);
        if (!result.found) {
            return res.json({ success: false, message: "Creation not found" });
        }

        await deleteCache('published_creations', `user_creations:${result.ownerId}`);

        res.json({ success: true, message: result.message });
    }catch(error){
        res.json({ success: false, message: error.message});
    }
}