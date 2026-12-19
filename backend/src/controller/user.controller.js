
import bcrypt from 'bcryptjs'
import { OAuth2Client } from 'google-auth-library';
import ApiError from '../utils/ApiError.js'
import ApiResponse from '../utils/ApiResponse.js'
import UserModel from '../models/user.model.js'
import ProfileModel from '../models/profile.model.js'
import AuthSessionModel from '../models/authSession.model.js'
import { generateAccessAndRefreshTokens } from '../utils/generateTokens.js'
import { generateVerificationOtpService } from '../services/verification.service.js'
import { sendEmailVerificationOtpEmail } from '../services/email.service.js'
import { env } from '../config/env.js';
import { validateAgeAndConsent } from '../utils/ageValidation.js';
import { normalizeAndValidateMobile } from '../utils/mobileValidation.js';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const googleAuthUser = async (req, res) => {
    const { token, credential, idToken, accessToken, access_token } = req.body;
    const tokenToUse = credential || idToken || token;
    const accToken = accessToken || access_token;

    if (!tokenToUse && !accToken) {
        throw new ApiError(400, 'Google token is required for authentication');
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
        throw new ApiError(500, 'Google Client ID is not configured on server');
    }

    let googleUser = null;

    // 1. Verify Google ID Token cryptographically if provided
    if (tokenToUse) {
        try {
            const ticket = await googleClient.verifyIdToken({
                idToken: tokenToUse,
                audience: clientId
            });
            const payload = ticket.getPayload();

            if (payload && payload.email) {
                if (payload.email_verified === false) {
                    throw new ApiError(403, 'Google account email is not verified by Google');
                }
                googleUser = {
                    sub: payload.sub,
                    email: payload.email.toLowerCase().trim(),
                    name: payload.name || 'Google User',
                    picture: payload.picture || ''
                };
            }
        } catch (err) {
            console.warn('[GOOGLE ID_TOKEN VERIFICATION FAILED]', err.message);
            if (!accToken) {
                throw new ApiError(401, 'Invalid or expired Google authentication credential');
            }
        }
    }

    // 2. If ID Token was not provided or failed, verify OAuth2 access token with Google endpoints
    if (!googleUser && accToken) {
        try {
            // First verify token info with Google to validate audience & prevent token substitution (5s timeout)
            const tokenInfoRes = await fetch(
                `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accToken)}`,
                { signal: AbortSignal.timeout(5000) }
            );
            if (!tokenInfoRes.ok) {
                throw new ApiError(401, 'Invalid or expired Google access token');
            }
            const tokenInfo = await tokenInfoRes.json();

            // Validate that token was issued for our Google Client ID (Confused Deputy defense)
            if (tokenInfo.aud && tokenInfo.aud !== clientId && tokenInfo.issued_to !== clientId) {
                throw new ApiError(401, 'Google token audience mismatch');
            }

            // Fetch verified profile from userinfo (5s timeout)
            const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${accToken}` },
                signal: AbortSignal.timeout(5000)
            });

            if (!userInfoRes.ok) {
                throw new ApiError(401, 'Failed to fetch verified user profile from Google');
            }

            const userInfo = await userInfoRes.json();
            if (userInfo && userInfo.email) {
                if (userInfo.email_verified === false) {
                    throw new ApiError(403, 'Google account email is not verified by Google');
                }
                googleUser = {
                    sub: userInfo.sub,
                    email: userInfo.email.toLowerCase().trim(),
                    name: userInfo.name || 'Google User',
                    picture: userInfo.picture || ''
                };
            }
        } catch (err) {
            if (err instanceof ApiError) throw err;
            console.warn('[GOOGLE ACCESS_TOKEN VERIFICATION FAILED]', err.message);
            throw new ApiError(401, 'Google access token verification failed');
        }
    }

    // Strict validation: Reject if user information could not be cryptographically verified
    if (!googleUser || !googleUser.email || !googleUser.sub) {
        throw new ApiError(401, 'Google authentication failed: Could not verify user identity');
    }

    // 3. Check for existing user by googleId or verified email
    let user = await UserModel.findOne({
        $or: [{ googleId: googleUser.sub }, { email: googleUser.email }]
    });

    // Check account ban status
    if (user && user.isBanned) {
        throw new ApiError(403, 'Your account has been banned due to Terms of Service violations.');
    }

    if (!user) {
        let baseUsername = (googleUser.email.split('@')[0] || 'user').replace(/[^a-zA-Z0-9_]/g, '');
        if (baseUsername.length < 3) baseUsername += '_user';
        let username = baseUsername;
        let count = 1;
        while (await UserModel.findOne({ username })) {
            username = `${baseUsername}_${count}`;
            count++;
        }

        user = await UserModel.create({
            name: googleUser.name,
            email: googleUser.email,
            username,
            googleId: googleUser.sub,
            avatar: googleUser.picture,
            gender: 'other',
            isVerified: true
        });
    } else {
        const updateFields = {};
        if (!user.googleId) updateFields.googleId = googleUser.sub;
        if (!user.avatar && googleUser.picture) updateFields.avatar = googleUser.picture;
        if (!user.isVerified) updateFields.isVerified = true;

        if (Object.keys(updateFields).length > 0) {
            user = await UserModel.findByIdAndUpdate(
                user._id,
                updateFields,
                { new: true }
            );
        }
    }

    const { accessToken: accessTok, refreshToken: refreshTok } = await generateAccessAndRefreshTokens(user._id, req);

    const loggedInUser = await UserModel.findById(user._id).select('-password -refreshToken');
    const needsAgeConsent = !loggedInUser.dob || !loggedInUser.ageConsentAccepted;
    const options = getCookieOptions();

    return res
        .status(200)
        .cookie('accessToken', accessTok, { ...options, maxAge: 15 * 60 * 1000 })
        .cookie('refreshToken', refreshTok, { ...options, maxAge: 7 * 24 * 60 * 60 * 1000 })
        .json(
            new ApiResponse(
                200,
                { user: loggedInUser, needsAgeConsent },
                'Google authentication successful'
            )
        );
};


const getCookieOptions = () => {
    const isProd = env.NODE_ENV === "production";
    const opts = {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : (env.COOKIE_SAMESITE || "lax"),
        path: "/"
    };
    if (env.COOKIE_DOMAIN) {
        opts.domain = env.COOKIE_DOMAIN;
    }
    return opts;
};

const registerUser = async(req , res) => {

   const {name , username , email , mobile_Number , dob , gender , password, ageConsentAccepted} = req.body;

   // Enforce mandatory DOB (>= 18) and Terms/Privacy consent in strict order
   const ageCheck = validateAgeAndConsent({ dob, ageConsentAccepted }, { requireConsent: true });
   if (!ageCheck.valid) {
    throw new ApiError(400, ageCheck.message);
   }

   if(!name || !username || !email || !password || !gender ){
    throw new ApiError(400 , "All required fields must be provided");
   }

   const mobileCheck = normalizeAndValidateMobile(mobile_Number);
   if (!mobileCheck.valid) {
    throw new ApiError(400, mobileCheck.message);
   }

   const normalizedEmail = email.toLowerCase().trim();
   const normalizedUsername = username.toLowerCase().trim();
   const uniquenessOr = [
    { email: normalizedEmail },
    { username: normalizedUsername }
   ];
   if (mobileCheck.value) {
    uniquenessOr.push({ mobile_Number: mobileCheck.value });
   }

   const IsAlreadyUSerExisted = await UserModel.findOne({ $or: uniquenessOr });

   if(IsAlreadyUSerExisted){
    if (IsAlreadyUSerExisted.email === normalizedEmail) {
     throw new ApiError(409, "An account with this email already exists");
    }
    if (IsAlreadyUSerExisted.username === normalizedUsername) {
     throw new ApiError(409, "An account with this username already exists");
    }
    throw new ApiError(409, "An account with this mobile number already exists");
   }

   const HashPassword = await bcrypt.hash(password, 12);

   const NewUser = await UserModel.create({
    name,
    email: normalizedEmail,
    username: normalizedUsername,
    ...(mobileCheck.value ? { mobile_Number: mobileCheck.value } : {}),
    dob: ageCheck.parsedDob,
    ageConsentAccepted: true,
    gender,
    password : HashPassword,
    isVerified: false
   });

   const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(NewUser._id, req);

   const { otp: emailOtp } = await generateVerificationOtpService(NewUser._id, "email_verify", 15);
   let emailResult = null;
   try {
       emailResult = await sendEmailVerificationOtpEmail({
           to: NewUser.email,
           name: NewUser.name,
           otp: emailOtp,
           expiresMinutes: 15
       });
   } catch (mailErr) {
       console.warn(`[EMAIL OTP SEND WARNING] ${mailErr.message}`);
   }

   const createdUser = await UserModel.findById(NewUser._id).select("-password -refreshToken");

   const options = getCookieOptions();
   const registerPayload = { user: createdUser };
   if (env.NODE_ENV !== 'production' && emailResult?.devFallback) {
       registerPayload.devOtp = emailOtp;
   }

   return res
    .status(201)
    .cookie("accessToken", accessToken, { ...options, maxAge: 15 * 60 * 1000 })
    .cookie("refreshToken", refreshToken, { ...options, maxAge: 7 * 24 * 60 * 60 * 1000 })
    .json(
        new ApiResponse(201, registerPayload, "User registered successfully. Please verify your email OTP.")
    );
};

const loginUser = async (req , res)=> {

  const { usernameOrEmail ,email , username  ,mobile_Number  , password} = req.body;
  const identifier = usernameOrEmail || email || username || mobile_Number;

  if(!identifier || !password){
    throw new ApiError(400 , "Invalid email or password");
  }

  const mobileLoginCheck = normalizeAndValidateMobile(identifier);
  const loginOr = [
    {email : identifier.toLowerCase() },
    {username : identifier.toLowerCase()} ,
    {mobile_Number : mobileLoginCheck.valid && mobileLoginCheck.value ? mobileLoginCheck.value : identifier}
  ];

  const User = await UserModel.findOne({
    isDeleted: { $ne: true },
    deletedAt: null,
    $or : loginOr
  }).select("+password");

  if (!User) {
    // Constant time dummy compare
    await bcrypt.compare(password, "$2a$12$eImiTXuWVxfM37uY4JANj.1824f8/tUa1k6P/8W2m.x0kK.p.c1O6");
    throw new ApiError(401, "Invalid email or password");
  }

  // Account Lockout Check
  if (User.lockUntil && User.lockUntil > new Date()) {
    const remainingMins = Math.ceil((User.lockUntil - new Date()) / 60000);
    throw new ApiError(429, `Account is locked due to multiple failed login attempts. Try again in ${remainingMins} minutes.`);
  }

  if (!User.password) {
    throw new ApiError(401, "This account uses Google Sign-In. Sign in with Google or use Forgot Password to set a password.");
  }

  const isValidPassword = await bcrypt.compare(password, User.password);

  if (!isValidPassword) {
    User.failedLoginAttempts = (User.failedLoginAttempts || 0) + 1;
    if (User.failedLoginAttempts >= 5) {
      User.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
    }
    await User.save({ validateBeforeSave: false });
    throw new ApiError(401, "Invalid email or password");
  }

  // Reset Lockout Counters on success
  if (User.failedLoginAttempts > 0 || User.lockUntil) {
    User.failedLoginAttempts = 0;
    User.lockUntil = null;
    await User.save({ validateBeforeSave: false });
  }

  const {accessToken , refreshToken} = await generateAccessAndRefreshTokens(User._id, req);

  const logInUser = await UserModel.findById(User._id).select("-password -refreshToken");

  const options = getCookieOptions();

  return res
      .status(200)
      .cookie("accessToken", accessToken, { ...options, maxAge: 15 * 60 * 1000 })
      .cookie("refreshToken", refreshToken, { ...options, maxAge: 7 * 24 * 60 * 60 * 1000 })
      .json(
          new ApiResponse(200, { user: logInUser }, "User logged in successfully")
      );
};

const getCurrentUser = async (req , res)=>{
  return res
        .status(200)
        .json(new ApiResponse(200, req.user, "Current user fetched successfully"));
}

const completeAgeConsent = async (req, res) => {
  const { dob, ageConsentAccepted } = req.body;

  const ageCheck = validateAgeAndConsent({ dob, ageConsentAccepted }, { requireConsent: true });
  if (!ageCheck.valid) {
    throw new ApiError(400, ageCheck.message);
  }

  const updatedUser = await UserModel.findByIdAndUpdate(
    req.user._id,
    {
      dob: ageCheck.parsedDob,
      ageConsentAccepted: true
    },
    { new: true }
  ).select('-password -refreshToken');

  if (!updatedUser) {
    throw new ApiError(404, 'User not found');
  }

  // Keep linked profile DOB in sync if a profile already exists
  await ProfileModel.findOneAndUpdate(
    { userId: req.user._id },
    { $set: { dob: ageCheck.parsedDob } }
  );

  return res.status(200).json(
    new ApiResponse(200, { user: updatedUser, needsAgeConsent: false }, 'Age and consent confirmed successfully')
  );
};

const LogoutUser = async (req , res)=>{
  if (req.user?._id) {
    await UserModel.findByIdAndUpdate(req.user._id, { $unset: { refreshToken: 1 } }, { new: true });
    await AuthSessionModel.updateMany({ userId: req.user._id, revokedAt: null }, { revokedAt: new Date() });
  }

  const options = getCookieOptions();

  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "User logged out successfully"));
}



export { registerUser, loginUser, getCurrentUser, LogoutUser, googleAuthUser, completeAgeConsent }