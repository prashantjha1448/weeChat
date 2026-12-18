import express from "express";
import authMiddleware from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js';
import { registerSchema, loginSchema, googleAuthSchema } from '../validations/auth.validation.js';
import {registerUser , loginUser , getCurrentUser , LogoutUser, googleAuthUser, completeAgeConsent} from '../controller/user.controller.js'

const Routes = express.Router()

Routes.post('/register' , validate(registerSchema), registerUser)
Routes.post('/login' , validate(loginSchema), loginUser )
Routes.post('/google', validate(googleAuthSchema), googleAuthUser)
Routes.post('/age-consent', authMiddleware, completeAgeConsent)
Routes.get('/get-me' ,authMiddleware , getCurrentUser)
Routes.post('/logout' , authMiddleware , LogoutUser)


export default Routes
