import express from "express";
import { auth } from "../Middleware/auth";
import { generteArticle } from "../controllers/aiController";

const aiRouter = express.Router();

aiRouter.post('/generate_article',auth, generteArticle)

export default aiRouter