import React, { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router';
import { ExternalLink, CheckCircle2, X, Camera, RotateCcw, RotateCw, SlidersHorizontal, Trash2, Phone, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { useProfile } from '../hooks/useProfile';
import { uploadMediaService } from '../services/upload.services';

const WhatsAppIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
);

const FacebookIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
);

const InstagramIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
);

const XSocialIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
);

const SOCIAL_PLATFORMS = [
    {
        id: 'whatsapp',
        label: 'WhatsApp',
        placeholder: '+91 98765 43210 or wa.me/919876543210',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: WhatsAppIcon
    },
    {
        id: 'facebook',
        label: 'Facebook',
        placeholder: 'username or facebook.com/username',
        badgeClass: 'bg-blue-50 text-[#0071E3] border-blue-200',
        icon: FacebookIcon
    },
    {
        id: 'instagram',
        label: 'Instagram',
        placeholder: '@username or instagram.com/username',
        badgeClass: 'bg-rose-50 text-rose-600 border-rose-200',
        icon: InstagramIcon
    },
    {
        id: 'x',
        label: 'X (Twitter)',
        placeholder: '@handle or x.com/handle',
        badgeClass: 'bg-[#F2F2F7] text-[#1D1D1F] border-black/[0.08]',
        icon: XSocialIcon
    }
];

const EMPTY_SOCIAL_LINKS = {
    whatsapp: '',
    facebook: '',
    instagram: '',
    x: ''
};

const buildSafeSocialHref = (platformId, rawValue) => {
    if (!rawValue || typeof rawValue !== 'string') return null;
    const trimmed = rawValue.trim();
    if (!trimmed || /^(javascript|data|vbscript):/i.test(trimmed)) return null;

    if (/^https?:\/\//i.test(trimmed)) {
        return trimmed;
    }

    const cleanHandle = trimmed.replace(/^@+/, '').replace(/^\/+/, '');
    if (!cleanHandle) return null;

    if (platformId === 'whatsapp') {
        if (/^(wa\.me|api\.whatsapp\.com)\//i.test(cleanHandle)) {
            return `https://${cleanHandle}`;
        }
        const digits = cleanHandle.replace(/[^\d]/g, '');
        return digits.length >= 6 ? `https://wa.me/${digits}` : null;
    }
    if (platformId === 'facebook') {
        if (/^(www\.)?(facebook\.com|fb\.com)\//i.test(cleanHandle)) {
            return `https://${cleanHandle}`;
        }
        return `https://facebook.com/${encodeURIComponent(cleanHandle)}`;
    }
    if (platformId === 'instagram') {
        if (/^(www\.)?instagram\.com\//i.test(cleanHandle)) {
            return `https://${cleanHandle}`;
        }
        return `https://instagram.com/${encodeURIComponent(cleanHandle)}`;
    }
    if (platformId === 'x') {
        if (/^(www\.)?(x\.com|twitter\.com)\//i.test(cleanHandle)) {
            return `https://${cleanHandle}`;
        }
        return `https://x.com/${encodeURIComponent(cleanHandle)}`;
    }
    return null;
};

const ProfilePage = () => {
    const { user } = useSelector((state) => state.auth);
    const { profile, loadProfileAndPreferences, handleUpdateProfile } = useProfile();
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const [isEditing, setIsEditing] = useState(false);

    const [displayName, setDisplayName] = useState('');
    const [avatar, setAvatar] = useState('');
    const [bio, setBio] = useState('');
    const [city, setCity] = useState('');
    const [state, setState] = useState('');
    const [country, setCountry] = useState('India');
    const [gender, setGender] = useState('male');
    const [heightCm, setHeightCm] = useState(165);
    const [languages, setLanguages] = useState('');
    const [mobileNumber, setMobileNumber] = useState('');
    const [mobileError, setMobileError] = useState('');
    const [socialLinks, setSocialLinks] = useState(EMPTY_SOCIAL_LINKS);
    const mobileInputRef = useRef(null);

    const [saving, setSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);

    // Profile Picture Interactive States
    const [showAvatarMenu, setShowAvatarMenu] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showAdjustModal, setShowAdjustModal] = useState(false);
    const [cropSource, setCropSource] = useState('');
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [cropX, setCropX] = useState(0);
    const [cropY, setCropY] = useState(0);
    const [avatarSaving, setAvatarSaving] = useState(false);

    const menuTimeoutRef = useRef(null);

    useEffect(() => {
        loadProfileAndPreferences();
    }, []);

    useEffect(() => {
        if (profile) {
            setDisplayName(profile.displayName || user?.name || '');
            setAvatar(profile.avatar || '');
            setBio(profile.bio || '');
            setCity(profile.city || '');
            setState(profile.state || '');
            setCountry(profile.country || 'India');
            setGender(profile.gender || 'male');
            setHeightCm(profile.heightCm || 165);
            setLanguages(Array.isArray(profile.languages) ? profile.languages.join(', ') : '');
            setMobileNumber(profile.userId?.mobile_Number ?? user?.mobile_Number ?? '');
            setMobileError('');
            setSocialLinks({
                whatsapp: profile.socialLinks?.whatsapp || '',
                facebook: profile.socialLinks?.facebook || '',
                instagram: profile.socialLinks?.instagram || '',
                x: profile.socialLinks?.x || ''
            });
        }
    }, [profile, user]);

    const openCropEditor = (sourceUrl) => {
        if (!sourceUrl) return;
        setCropSource(sourceUrl);
        setZoom(1);
        setRotation(0);
        setCropX(0);
        setCropY(0);
        setShowAvatarMenu(false);
        setShowAdjustModal(true);
    };

    // Handle File Input Selection -> immediately open Crop & Rotate editor
    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                openCropEditor(reader.result);
            }
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        };
        reader.readAsDataURL(file);
    };

    // Remove Profile Picture
    const handleRemoveAvatar = async () => {
        const previousAvatar = avatar;
        setAvatar('');
        setShowAvatarMenu(false);
        try {
            await handleUpdateProfile({ avatar: '' });
            toast.success('Profile photo removed');
        } catch (err) {
            setAvatar(previousAvatar);
            toast.error(err?.response?.data?.message || 'Failed to remove profile photo');
        }
    };

    // Crop, Rotate & Persist Avatar (Cloudinary multipart primary, compact JPEG fallback)
    const handleApplyAdjustments = async () => {
        const activeSrc = cropSource || avatar;
        if (!activeSrc || avatarSaving) return;

        setAvatarSaving(true);
        try {
            // Preload as blob URL when remote so canvas export is never blocked by cached CORS headers
            let loadSrc = activeSrc;
            let tempObjectUrl = null;
            if (/^https?:\/\//i.test(activeSrc)) {
                try {
                    const resp = await fetch(activeSrc, { mode: 'cors' });
                    if (resp.ok) {
                        const blob = await resp.blob();
                        tempObjectUrl = URL.createObjectURL(blob);
                        loadSrc = tempObjectUrl;
                    }
                } catch {
                    // Fallback to direct Image with crossOrigin anonymous
                }
            }

            const img = await new Promise((resolve, reject) => {
                const imageEl = new Image();
                imageEl.crossOrigin = 'anonymous';
                imageEl.onload = () => resolve(imageEl);
                imageEl.onerror = () => reject(new Error('Could not load image for cropping'));
                imageEl.src = loadSrc;
            });

            const canvas = document.createElement('canvas');
            const size = 400;
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');

            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, size, size);

            ctx.save();
            ctx.translate(size / 2 + (cropX * size) / 256, size / 2 + (cropY * size) / 256);
            ctx.rotate((rotation * Math.PI) / 180);
            ctx.scale(zoom, zoom);

            // Cover-fit scaling preserving aspect ratio
            const scaleToCover = Math.max(size / img.naturalWidth, size / img.naturalHeight);
            const drawW = img.naturalWidth * scaleToCover;
            const drawH = img.naturalHeight * scaleToCover;
            ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.restore();

            if (tempObjectUrl) {
                URL.revokeObjectURL(tempObjectUrl);
            }

            const jpegBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
            let finalAvatarUrl = '';

            if (jpegBlob) {
                try {
                    const avatarFile = new File([jpegBlob], `avatar-${Date.now()}.jpg`, { type: 'image/jpeg' });
                    const uploadRes = await uploadMediaService(avatarFile);
                    finalAvatarUrl = uploadRes?.data?.url || uploadRes?.url || '';
                } catch {
                    // Fallback when Cloudinary credentials are unavailable locally
                    finalAvatarUrl = canvas.toDataURL('image/jpeg', 0.72);
                }
            } else {
                finalAvatarUrl = canvas.toDataURL('image/jpeg', 0.72);
            }

            await handleUpdateProfile({ avatar: finalAvatarUrl });
            setAvatar(finalAvatarUrl);
            setShowAdjustModal(false);
            setShowAvatarMenu(false);
            setCropSource('');
            setSaveSuccess(true);
            toast.success('Profile photo saved');
            setTimeout(() => setSaveSuccess(false), 3000);
        } catch (err) {
            console.error('Failed to save profile photo:', err);
            toast.error(err?.response?.data?.message || err?.message || 'Failed to save profile photo');
        } finally {
            setAvatarSaving(false);
        }
    };

    const normalizeMobileInput = (raw) => {
        if (!raw || !raw.trim()) return '';
        let cleaned = raw.trim().replace(/[\s\-().]/g, '');
        if (cleaned.startsWith('+91') && cleaned.length === 13) cleaned = cleaned.slice(3);
        else if (cleaned.startsWith('91') && cleaned.length === 12) cleaned = cleaned.slice(2);
        else if (cleaned.startsWith('0') && cleaned.length === 11) cleaned = cleaned.slice(1);
        return cleaned;
    };

    const handleOpenMobileEdit = () => {
        setIsEditing(true);
        setTimeout(() => {
            mobileInputRef.current?.focus();
        }, 60);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMobileError('');

        const normalizedMobile = normalizeMobileInput(mobileNumber);
        if (normalizedMobile && !/^[6-9]\d{9}$/.test(normalizedMobile)) {
            const msg = 'Please enter a valid 10-digit mobile number (starting with 6-9).';
            setMobileError(msg);
            toast.error(msg);
            mobileInputRef.current?.focus();
            return;
        }

        setSaving(true);
        setSaveSuccess(false);

        try {
            const langArray = languages
                .split(',')
                .map((lang) => lang.trim())
                .filter(Boolean);

            await handleUpdateProfile({
                displayName,
                avatar,
                bio,
                city,
                state,
                country,
                gender,
                heightCm: Number(heightCm),
                languages: langArray,
                mobile_Number: normalizedMobile,
                socialLinks
            });

            setMobileNumber(normalizedMobile);
            setSaveSuccess(true);
            setIsEditing(false); // Return to read-only profile view mode after saving
            toast.success('Profile updated');
            setTimeout(() => setSaveSuccess(false), 3000);
        } catch (err) {
            const errMsg = err?.response?.data?.message || 'Failed to update profile';
            if (/mobile/i.test(errMsg)) {
                setMobileError(errMsg);
            }
            toast.error(errMsg);
            console.error("Failed to update profile", err);
        } finally {
            setSaving(false);
        }
    };

    const handleSocialChange = (platformId, value) => {
        setSocialLinks((prev) => ({ ...prev, [platformId]: value }));
    };

    const handleDisconnectSocial = async (platformId) => {
        const nextSocial = { ...socialLinks, [platformId]: '' };
        setSocialLinks(nextSocial);
        try {
            await handleUpdateProfile({ socialLinks: nextSocial });
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 2500);
        } catch (err) {
            console.error('Failed to disconnect social link', err);
        }
    };

    const handleMouseEnterAvatar = () => {
        if (menuTimeoutRef.current) clearTimeout(menuTimeoutRef.current);
        setShowAvatarMenu(true);
    };

    const handleMouseLeaveAvatar = () => {
        menuTimeoutRef.current = setTimeout(() => {
            setShowAvatarMenu(false);
        }, 200);
    };

    return (
        <div className="w-full py-2 sm:py-4 pb-20 sm:pb-8 font-sans text-left selection:bg-[#1D1D1F] selection:text-white">
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
            />

            {/* Back Button */}
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-xs font-semibold text-[#52525B] hover:text-[#1D1D1F] transition-colors cursor-pointer mb-5"
                >
                    <span>←</span>
                    <span>Back</span>
                </button>

                {/* Header Profile Card */}
                <div className="w-full bg-white border border-black/[0.08] rounded-3xl p-6 sm:p-8 mb-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6 text-center sm:text-left">
                    
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                        {/* Interactive Profile Avatar Container */}
                        <div 
                            className="relative group"
                            onMouseEnter={handleMouseEnterAvatar}
                            onMouseLeave={handleMouseLeaveAvatar}
                        >
                            <div className="w-24 h-24 rounded-full bg-neutral-900 text-white font-bold text-3xl flex items-center justify-center uppercase shadow-lg overflow-hidden border-2 border-white relative cursor-pointer">
                                {avatar ? (
                                    <img src={avatar} alt={user?.name ? `${user.name}'s avatar` : 'User avatar'} className="w-full h-full object-cover" />
                                ) : (
                                    <span>{user?.name ? user.name.charAt(0) : 'U'}</span>
                                )}
                                
                                {/* Hover Camera Overlay */}
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-bold uppercase tracking-wider">
                                    <span>Edit</span>
                                </div>
                            </div>

                            {/* Avatar Hover Dropdown Menu */}
                            {showAvatarMenu && (
                                <div className="absolute left-0 mt-2 w-52 bg-white border border-neutral-200 rounded-2xl p-2 shadow-2xl z-50 flex flex-col gap-1 text-left animate-in fade-in duration-150">
                                    
                                    {/* 1. Upload Profile Picture */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowAvatarMenu(false);
                                            fileInputRef.current?.click();
                                        }}
                                        className="w-full px-3 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer text-left"
                                    >
                                        Upload Profile Picture
                                    </button>

                                    {/* 2. View Profile Picture */}
                                    {avatar && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowAvatarMenu(false);
                                                setShowViewModal(true);
                                            }}
                                            className="w-full px-3 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer text-left"
                                        >
                                            View Profile Picture
                                        </button>
                                    )}

                                    {/* 3. Adjust Profile Picture */}
                                    {avatar && (
                                        <button
                                            type="button"
                                            onClick={() => openCropEditor(avatar)}
                                            className="w-full px-3 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer text-left"
                                        >
                                            Crop &amp; Rotate Photo
                                        </button>
                                    )}

                                    {/* 4. Remove Profile Picture */}
                                    {avatar && (
                                        <button
                                            type="button"
                                            onClick={handleRemoveAvatar}
                                            className="w-full px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer text-left border-t border-neutral-100 mt-1 pt-2"
                                        >
                                            Remove Profile Picture
                                        </button>
                                    )}

                                </div>
                            )}
                        </div>

                        {/* Profile Header Details */}
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
                                {displayName || user?.name || 'User Profile'}
                            </h1>
                            <p className="text-xs text-neutral-500 mt-1">
                                @{user?.username || 'username'} • {user?.email || 'email'}
                                {mobileNumber ? ` • ${mobileNumber}` : ''}
                            </p>
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                                <span className="px-3 py-1 rounded-full bg-neutral-100 text-neutral-700 text-xs font-semibold uppercase">
                                    {gender === 'female' ? 'Female' : gender === 'male' ? 'Male' : 'Other'}
                                </span>
                                {city && (
                                    <span className="px-3 py-1 rounded-full bg-neutral-100 text-neutral-700 text-xs font-semibold">
                                        {city}{state ? `, ${state}` : ''}
                                    </span>
                                )}
                            </div>

                            {/* Visible Photo & Crop/Rotate Controls (Desktop + Mobile friendly) */}
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3.5">
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F2F2F7] hover:bg-[#E5E5EA] border border-black/[0.08] text-xs font-semibold text-[#1D1D1F] transition-colors cursor-pointer"
                                >
                                    <Camera className="w-3.5 h-3.5" />
                                    <span>{avatar ? 'Change photo' : 'Upload photo'}</span>
                                </button>

                                {avatar && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => openCropEditor(avatar)}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F2F2F7] hover:bg-[#E5E5EA] border border-black/[0.08] text-xs font-semibold text-[#1D1D1F] transition-colors cursor-pointer"
                                        >
                                            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0071E3]" />
                                            <span>Crop &amp; Rotate</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleRemoveAvatar}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-semibold text-rose-700 transition-colors cursor-pointer"
                                            aria-label="Remove profile photo"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            <span>Remove</span>
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Edit Profile Toggle Button */}
                    {!isEditing && (
                        <button
                            type="button"
                            onClick={() => setIsEditing(true)}
                            className="px-5 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs sm:text-sm font-semibold hover:bg-black transition-all active:scale-95 cursor-pointer"
                        >
                            Edit Profile
                        </button>
                    )}
                </div>

                {/* Profile Display / Edit Container */}
                <div className="w-full bg-white border border-black/[0.08] rounded-3xl p-6 sm:p-8 shadow-[0_4px_20px_rgba(0,0,0,0.03)] text-left">
                    
                    <div className="flex items-center justify-between pb-5 mb-6 border-b border-black/[0.06]">
                        <div>
                            <h2 className="text-lg font-bold text-[#1D1D1F]">
                                {isEditing ? "Edit Public Profile Details" : "Public Profile Details"}
                            </h2>
                            <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
                                {isEditing ? "Customize how your profile appears during video matching" : "Your personal profile details visible during matching"}
                            </p>
                        </div>
                        {saveSuccess && (
                            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full animate-fade-in">
                                Profile Saved
                            </span>
                        )}
                    </div>

                    {/* MODE 1: READ-ONLY PROFILE DISPLAY (DEFAULT) */}
                    {!isEditing ? (
                        <div className="flex flex-col gap-6">
                            
                            {/* Bio Display */}
                            <div>
                                <h3 className="text-[11px] font-bold text-[#52525B] uppercase tracking-[0.12em] mb-2">Bio</h3>
                                <div className="p-4 bg-[#F5F5F7] rounded-2xl border border-black/[0.06] text-sm text-[#1D1D1F] leading-relaxed font-normal">
                                    {bio ? bio : <span className="text-[#52525B]">No bio provided yet. Click &ldquo;Edit Profile&rdquo; to add one.</span>}
                                </div>
                            </div>

                            {/* Info Overview Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                                <div className="p-4 bg-[#F5F5F7] rounded-2xl border border-black/[0.06]">
                                    <p className="text-[11px] font-bold text-[#52525B] uppercase tracking-[0.12em] mb-1">Display Name</p>
                                    <p className="text-sm font-semibold text-[#1D1D1F]">{displayName || user?.name || 'Not set'}</p>
                                </div>

                                <div className="p-4 bg-[#F5F5F7] rounded-2xl border border-black/[0.06]">
                                    <p className="text-[11px] font-bold text-[#52525B] uppercase tracking-[0.12em] mb-1">Location</p>
                                    <p className="text-sm font-semibold text-[#1D1D1F]">
                                        {[city, state, country].filter(Boolean).join(', ') || 'Not set'}
                                    </p>
                                </div>

                                <div className="p-4 bg-[#F5F5F7] rounded-2xl border border-black/[0.06]">
                                    <p className="text-[11px] font-bold text-[#52525B] uppercase tracking-[0.12em] mb-1">Gender &amp; Height</p>
                                    <p className="text-sm font-semibold text-[#1D1D1F]">
                                        <span className="capitalize">{gender}</span> • {heightCm} cm
                                    </p>
                                </div>

                                <div className="p-4 bg-[#F5F5F7] rounded-2xl border border-black/[0.06]">
                                    <p className="text-[11px] font-bold text-[#52525B] uppercase tracking-[0.12em] mb-1">Languages Spoken</p>
                                    <p className="text-sm font-semibold text-[#1D1D1F]">{languages || 'English, Hindi'}</p>
                                </div>

                                <div className="p-4 bg-[#F5F5F7] rounded-2xl border border-black/[0.06]">
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                        <p className="text-[11px] font-bold text-[#52525B] uppercase tracking-[0.12em] flex items-center gap-1.5">
                                            <Mail className="w-3.5 h-3.5" />
                                            <span>Email Address</span>
                                        </p>
                                        {user?.isVerified && (
                                            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                                Verified
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-sm font-semibold text-[#1D1D1F] break-all">{user?.email || 'Not set'}</p>
                                </div>

                                <div className="p-4 bg-[#F5F5F7] rounded-2xl border border-black/[0.06] flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-bold text-[#52525B] uppercase tracking-[0.12em] mb-1 flex items-center gap-1.5">
                                            <Phone className="w-3.5 h-3.5" />
                                            <span>Mobile Number</span>
                                        </p>
                                        <p className="text-sm font-semibold text-[#1D1D1F]">
                                            {mobileNumber ? mobileNumber : <span className="text-[#52525B] font-normal">Not added</span>}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleOpenMobileEdit}
                                        className="px-3 py-1.5 rounded-full bg-white hover:bg-[#E5E5EA] border border-black/[0.08] text-xs font-semibold text-[#1D1D1F] transition-colors cursor-pointer shrink-0"
                                    >
                                        {mobileNumber ? 'Edit' : 'Add Number'}
                                    </button>
                                </div>
                            </div>

                            {/* Connected Social Media Accounts */}
                            <div className="pt-2 border-t border-neutral-100">
                                <div className="flex items-center justify-between gap-2 mb-3">
                                    <div>
                                        <h3 className="text-xs font-bold text-[#52525B] uppercase tracking-wider">
                                            Social Media Connections
                                        </h3>
                                        <p className="text-xs text-[#52525B] mt-0.5">
                                            Connect your WhatsApp, Facebook, Instagram, or X handle
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsEditing(true)}
                                        className="px-3.5 py-1.5 rounded-full bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1D1D1F] text-xs font-semibold transition-colors cursor-pointer shrink-0"
                                    >
                                        Manage links
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    {SOCIAL_PLATFORMS.map((platform) => {
                                        const Icon = platform.icon;
                                        const rawVal = socialLinks[platform.id] || '';
                                        const href = buildSafeSocialHref(platform.id, rawVal);
                                        const isConnected = Boolean(rawVal.trim());

                                        return (
                                            <div
                                                key={platform.id}
                                                className="p-4 bg-[#F5F5F7] rounded-2xl border border-black/[0.06] flex items-center justify-between gap-3"
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${platform.badgeClass}`}>
                                                        <Icon className="w-4 h-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-1.5">
                                                            <p className="text-xs font-bold text-[#1D1D1F]">{platform.label}</p>
                                                            {isConnected && (
                                                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-[#52525B] truncate mt-0.5">
                                                            {isConnected ? rawVal : 'Not connected'}
                                                        </p>
                                                    </div>
                                                </div>

                                                {isConnected ? (
                                                    <div className="flex items-center gap-1.5 shrink-0">
                                                        {href && (
                                                            <a
                                                                href={href}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-neutral-200 hover:bg-neutral-100 text-[11px] font-semibold text-[#1D1D1F] transition-colors"
                                                                title={`Open ${platform.label}`}
                                                            >
                                                                <span>Open</span>
                                                                <ExternalLink className="w-3 h-3" />
                                                            </a>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDisconnectSocial(platform.id)}
                                                            className="p-1.5 rounded-full bg-white border border-neutral-200 hover:bg-rose-50 hover:border-rose-200 text-[#52525B] hover:text-rose-600 transition-colors cursor-pointer"
                                                            title={`Disconnect ${platform.label}`}
                                                            aria-label={`Disconnect ${platform.label}`}
                                                        >
                                                            <X className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => setIsEditing(true)}
                                                        className="px-3 py-1.5 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                                                    >
                                                        Connect
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                        </div>
                    ) : (
                        /* MODE 2: EDITABLE PROFILE FORM */
                        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                            
                            {/* Display Name & Bio */}
                            <div className="grid grid-cols-1 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                                        Display Name
                                    </label>
                                    <input
                                        type="text"
                                        value={displayName}
                                        onChange={(e) => setDisplayName(e.target.value)}
                                        placeholder="Your display name"
                                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 focus:outline-none focus:border-black transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                                        Bio (Max 250 characters)
                                    </label>
                                    <textarea
                                        value={bio}
                                        onChange={(e) => setBio(e.target.value)}
                                        placeholder="Tell potential matches a little bit about yourself..."
                                        rows="3"
                                        maxLength="250"
                                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 focus:outline-none focus:border-black resize-none transition-all"
                                    />
                                </div>
                            </div>

                            {/* Contact Info: Email (Primary) & Unique Mobile Number */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-[#52525B] uppercase tracking-wider mb-2">
                                        Email Address
                                    </label>
                                    <div className="w-full px-4 py-3 bg-[#F5F5F7] border border-black/[0.08] rounded-xl text-sm text-[#1D1D1F] flex items-center justify-between gap-2">
                                        <span className="truncate font-medium">{user?.email || 'Not set'}</span>
                                        <span className="text-[10px] font-semibold text-[#52525B] bg-white border border-black/[0.08] px-2 py-0.5 rounded-full shrink-0">
                                            Unique ID
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-[#52525B] mt-1.5">Primary login email (1 account per email)</p>
                                </div>

                                <div>
                                    <label htmlFor="profile-mobile-number" className="block text-xs font-bold text-[#52525B] uppercase tracking-wider mb-2">
                                        Mobile Number
                                    </label>
                                    <div className="relative flex items-center">
                                        <input
                                            id="profile-mobile-number"
                                            ref={mobileInputRef}
                                            type="tel"
                                            inputMode="numeric"
                                            value={mobileNumber}
                                            onChange={(e) => {
                                                setMobileNumber(e.target.value);
                                                if (mobileError) setMobileError('');
                                            }}
                                            placeholder="10-digit mobile number"
                                            maxLength={14}
                                            aria-invalid={Boolean(mobileError)}
                                            className={`w-full pl-4 pr-9 py-3 bg-neutral-50 border rounded-xl text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none transition-all ${
                                                mobileError ? 'border-rose-400 focus:border-rose-600' : 'border-neutral-200 focus:border-black'
                                            }`}
                                        />
                                        {mobileNumber && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setMobileNumber('');
                                                    setMobileError('');
                                                }}
                                                aria-label="Clear mobile number"
                                                className="absolute right-2.5 p-1 rounded-full text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200 transition-colors cursor-pointer"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                    {mobileError ? (
                                        <p role="alert" className="text-xs text-rose-600 font-medium mt-1.5">{mobileError}</p>
                                    ) : (
                                        <p className="text-[11px] text-[#52525B] mt-1.5">Optional 10-digit number (1 account per mobile number)</p>
                                    )}
                                </div>
                            </div>

                            {/* Location Fields: City, State, Country */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                                        City
                                    </label>
                                    <input
                                        type="text"
                                        value={city}
                                        onChange={(e) => setCity(e.target.value)}
                                        placeholder="e.g. Mumbai"
                                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 focus:outline-none focus:border-black transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                                        State
                                    </label>
                                    <input
                                        type="text"
                                        value={state}
                                        onChange={(e) => setState(e.target.value)}
                                        placeholder="e.g. Maharashtra"
                                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 focus:outline-none focus:border-black transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                                        Country
                                    </label>
                                    <input
                                        type="text"
                                        value={country}
                                        onChange={(e) => setCountry(e.target.value)}
                                        placeholder="e.g. India"
                                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 focus:outline-none focus:border-black transition-all"
                                    />
                                </div>
                            </div>

                            {/* Gender, Height & Languages */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                                        Gender
                                    </label>
                                    <select
                                        value={gender}
                                        onChange={(e) => setGender(e.target.value)}
                                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm font-semibold text-neutral-900 focus:outline-none focus:border-black transition-all"
                                    >
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                                        Height (cm)
                                    </label>
                                    <input
                                        type="number"
                                        value={heightCm}
                                        onChange={(e) => setHeightCm(e.target.value)}
                                        placeholder="165"
                                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 focus:outline-none focus:border-black transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                                        Languages (Comma Separated)
                                    </label>
                                    <input
                                        type="text"
                                        value={languages}
                                        onChange={(e) => setLanguages(e.target.value)}
                                        placeholder="English, Hindi"
                                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 focus:outline-none focus:border-black transition-all"
                                    />
                                </div>
                            </div>

                            {/* Social Media Links Edit Grid */}
                            <div className="pt-2 border-t border-neutral-100">
                                <h3 className="text-xs font-bold text-[#52525B] uppercase tracking-wider mb-1">
                                    Social Media Connections
                                </h3>
                                <p className="text-xs text-[#52525B] mb-4">
                                    Add a handle, number, or profile URL for any platform you want to share.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {SOCIAL_PLATFORMS.map((platform) => {
                                        const Icon = platform.icon;
                                        const val = socialLinks[platform.id] || '';
                                        return (
                                            <div key={platform.id}>
                                                <label className="flex items-center gap-1.5 text-xs font-bold text-[#52525B] uppercase tracking-wider mb-2">
                                                    <Icon className="w-3.5 h-3.5" />
                                                    <span>{platform.label}</span>
                                                </label>
                                                <div className="relative flex items-center">
                                                    <input
                                                        type="text"
                                                        value={val}
                                                        onChange={(e) => handleSocialChange(platform.id, e.target.value)}
                                                        placeholder={platform.placeholder}
                                                        maxLength={180}
                                                        className="w-full pl-4 pr-9 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-black transition-all"
                                                    />
                                                    {val && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSocialChange(platform.id, '')}
                                                            aria-label={`Clear ${platform.label}`}
                                                            className="absolute right-2.5 p-1 rounded-full text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200 transition-colors cursor-pointer"
                                                        >
                                                            <X className="w-3.5 h-3.5" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="pt-4 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsEditing(false)}
                                    className="px-6 py-3 rounded-full bg-neutral-100 text-neutral-700 text-xs font-semibold hover:bg-neutral-200 transition-all cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-8 py-3 rounded-full bg-black text-white font-semibold text-xs hover:bg-neutral-800 transition-all active:scale-95 shadow-md shadow-neutral-300 cursor-pointer"
                                >
                                    {saving ? "Saving..." : "Save Changes"}
                                </button>
                            </div>

                        </form>
                    )}

                </div>

            {/* MODAL 1: View Profile Picture Lightbox */}
            {showViewModal && (
                <div className="fixed inset-0 z-50 backdrop-blur-md bg-black/60 flex items-center justify-center p-6 animate-fade-in">
                    <div className="bg-white border border-neutral-200 rounded-3xl p-6 shadow-2xl max-w-lg w-full flex flex-col items-center relative">
                        <div className="w-full flex justify-between items-center pb-4 mb-4 border-b border-neutral-100">
                            <h3 className="text-base font-bold text-neutral-900">Profile Picture</h3>
                            <button
                                onClick={() => setShowViewModal(false)}
                                className="text-neutral-400 hover:text-black font-bold text-sm cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="w-72 h-72 rounded-2xl overflow-hidden shadow-inner bg-neutral-100 flex items-center justify-center">
                            <img src={avatar} alt={user?.name ? `${user.name}'s full profile avatar` : 'User full profile avatar'} className="w-full h-full object-cover" />
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 2: Crop & Rotate Profile Picture */}
            {showAdjustModal && (
                <div className="fixed inset-0 z-50 backdrop-blur-md bg-black/60 flex items-center justify-center p-4 sm:p-6 animate-fade-in">
                    <div className="bg-white border border-neutral-200 rounded-3xl p-6 shadow-2xl max-w-md w-full flex flex-col items-center relative max-h-[92vh] overflow-y-auto">
                        <div className="w-full flex justify-between items-center pb-4 mb-4 border-b border-neutral-100">
                            <div>
                                <h3 className="text-base font-bold text-neutral-900">Crop &amp; Rotate Photo</h3>
                                <p className="text-xs text-[#52525B] mt-0.5">Adjust zoom, angle, and framing before saving</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowAdjustModal(false)}
                                aria-label="Close crop dialog"
                                className="p-1.5 rounded-full text-neutral-500 hover:text-black hover:bg-neutral-100 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Interactive Circular Crop Preview Box */}
                        <div className="w-60 h-60 sm:w-64 sm:h-64 rounded-full overflow-hidden border-4 border-neutral-200 shadow-inner bg-neutral-900 flex items-center justify-center relative mb-4 shrink-0">
                            <img
                                src={cropSource || avatar}
                                alt={user?.name ? `${user.name}'s avatar crop preview` : 'Avatar crop preview'}
                                style={{
                                    transform: `translate(${cropX}px, ${cropY}px) rotate(${rotation}deg) scale(${zoom})`,
                                    transition: 'transform 0.08s ease-out'
                                }}
                                className="w-full h-full object-cover select-none pointer-events-none"
                            />
                        </div>

                        {/* Quick Rotate & Reset Buttons */}
                        <div className="flex items-center justify-center gap-2 mb-5">
                            <button
                                type="button"
                                onClick={() => setRotation((prev) => prev - 90)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2F2F7] hover:bg-[#E5E5EA] text-xs font-semibold text-[#1D1D1F] cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>-90°</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setRotation((prev) => prev + 90)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2F2F7] hover:bg-[#E5E5EA] text-xs font-semibold text-[#1D1D1F] cursor-pointer"
                            >
                                <RotateCw className="w-3.5 h-3.5" />
                                <span>+90°</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setZoom(1);
                                    setRotation(0);
                                    setCropX(0);
                                    setCropY(0);
                                }}
                                className="px-3 py-1.5 rounded-full bg-white border border-black/[0.08] hover:bg-[#F2F2F7] text-xs font-semibold text-[#52525B] cursor-pointer"
                            >
                                Reset
                            </button>
                        </div>

                        {/* Adjustment Sliders */}
                        <div className="w-full space-y-3.5 mb-6">
                            <div>
                                <div className="flex justify-between text-xs font-bold text-[#52525B] mb-1">
                                    <span>Zoom (Crop size)</span>
                                    <span>{zoom.toFixed(2)}x</span>
                                </div>
                                <input
                                    type="range"
                                    min="1"
                                    max="3"
                                    step="0.05"
                                    value={zoom}
                                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                                    className="w-full accent-black cursor-pointer"
                                />
                            </div>

                            <div>
                                <div className="flex justify-between text-xs font-bold text-[#52525B] mb-1">
                                    <span>Rotate angle</span>
                                    <span>{rotation}°</span>
                                </div>
                                <input
                                    type="range"
                                    min="-180"
                                    max="180"
                                    step="1"
                                    value={rotation}
                                    onChange={(e) => setRotation(parseInt(e.target.value, 10))}
                                    className="w-full accent-black cursor-pointer"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <div className="flex justify-between text-[11px] font-bold text-[#52525B] mb-1">
                                        <span>Pan Left/Right</span>
                                        <span>{cropX}px</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="-80"
                                        max="80"
                                        step="2"
                                        value={cropX}
                                        onChange={(e) => setCropX(parseInt(e.target.value, 10))}
                                        className="w-full accent-black cursor-pointer"
                                    />
                                </div>

                                <div>
                                    <div className="flex justify-between text-[11px] font-bold text-[#52525B] mb-1">
                                        <span>Pan Up/Down</span>
                                        <span>{cropY}px</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="-80"
                                        max="80"
                                        step="2"
                                        value={cropY}
                                        onChange={(e) => setCropY(parseInt(e.target.value, 10))}
                                        className="w-full accent-black cursor-pointer"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Modal Action Buttons */}
                        <div className="flex gap-3 w-full">
                            <button
                                type="button"
                                disabled={avatarSaving}
                                onClick={() => setShowAdjustModal(false)}
                                className="w-1/2 py-3 rounded-full bg-neutral-100 text-neutral-700 text-xs font-semibold hover:bg-neutral-200 transition-all cursor-pointer disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={avatarSaving}
                                onClick={handleApplyAdjustments}
                                className="w-1/2 py-3 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-black transition-all cursor-pointer shadow-md shadow-neutral-300 disabled:opacity-50"
                            >
                                {avatarSaving ? 'Saving...' : 'Save Photo'}
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
};

export default ProfilePage;
