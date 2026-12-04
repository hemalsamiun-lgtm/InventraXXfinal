import {Router} from "express";import {protect} from "../middleware/auth.js";import {chat} from "../controllers/chatController.js";const r=Router();r.post("/",protect,chat);export default r;
