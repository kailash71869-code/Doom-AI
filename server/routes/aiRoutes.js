import express from "express";
import { auth } from "../Middleware/auth.js";
import { rateLimit } from "../Middleware/rateLimit.js";
import { upload } from "../configs/multer.js";
import { generteArticle, generteBlogTitle, generteImage, removeImageBackGround, removeImageObject, resumeReview } from "../controllers/aiController.js";

const aiRouter = express.Router();

aiRouter.use(rateLimit({ windowSeconds: 60, maxRequests: 30 }));

aiRouter.post('/generate-article', auth, generteArticle)
aiRouter.post('/generate-blog-title', auth, generteBlogTitle)
aiRouter.post('/generate-image', auth, generteImage)
aiRouter.post('/remove-image-background', upload.single('image'), auth, removeImageBackGround)
aiRouter.post('/remove-image-object', upload.single('image'), auth, removeImageObject)
aiRouter.post('/resume-review', upload.single('resume'), auth, resumeReview)

export default aiRouter