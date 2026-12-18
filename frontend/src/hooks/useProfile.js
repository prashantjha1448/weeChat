import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    fetchProfileApi,
    updateProfileApi,
    fetchPreferenceApi,
    updatePreferenceApi,
    fetchInterestsApi
} from '../services/profile.services';
import {
    setProfile,
    setPreference,
    setInterests,
    setProfileLoading,
    setProfileError
} from '../states/profileSlice';
import { update_user_fields } from '../states/authSlice';

/**
 * Custom Profile Hook — Step 7: Frontend Hook Layer
 */
export const useProfile = () => {
    const dispatch = useDispatch();
    const { profile, preference, interests, loading, error } = useSelector((state) => state.profile);

    const loadProfileAndPreferences = useCallback(async () => {
        dispatch(setProfileLoading(true));
        try {
            const [profileRes, prefRes, tagsRes] = await Promise.all([
                fetchProfileApi(),
                fetchPreferenceApi(),
                fetchInterestsApi()
            ]);

            dispatch(setProfile(profileRes.data));
            dispatch(setPreference(prefRes.data));
            dispatch(setInterests(tagsRes.data));

            const userSync = {};
            if (profileRes.data?.avatar !== undefined) userSync.avatar = profileRes.data.avatar;
            if (profileRes.data?.displayName) userSync.name = profileRes.data.displayName;
            if (profileRes.data?.userId && Object.prototype.hasOwnProperty.call(profileRes.data.userId, 'mobile_Number')) {
                userSync.mobile_Number = profileRes.data.userId.mobile_Number || '';
            }
            if (Object.keys(userSync).length > 0) {
                dispatch(update_user_fields(userSync));
            }
        } catch (err) {
            dispatch(setProfileError(err?.response?.data?.message || 'Failed to load profile data'));
        } finally {
            dispatch(setProfileLoading(false));
        }
    }, [dispatch]);

    const handleUpdateProfile = async (profileData) => {
        dispatch(setProfileLoading(true));
        try {
            const res = await updateProfileApi(profileData);
            dispatch(setProfile(res.data));

            const syncUser = {};
            if (res.data?.avatar !== undefined) syncUser.avatar = res.data.avatar;
            if (res.data?.displayName) syncUser.name = res.data.displayName;
            if (res.data?.userId && Object.prototype.hasOwnProperty.call(res.data.userId, 'mobile_Number')) {
                syncUser.mobile_Number = res.data.userId.mobile_Number || '';
            } else if (Object.prototype.hasOwnProperty.call(profileData, 'mobile_Number')) {
                syncUser.mobile_Number = profileData.mobile_Number || '';
            }
            if (Object.keys(syncUser).length > 0) {
                dispatch(update_user_fields(syncUser));
            }
            return res.data;
        } catch (err) {
            dispatch(setProfileError(err?.response?.data?.message || 'Failed to update profile'));
            throw err;
        } finally {
            dispatch(setProfileLoading(false));
        }
    };

    const handleUpdatePreference = async (preferenceData) => {
        dispatch(setProfileLoading(true));
        try {
            const res = await updatePreferenceApi(preferenceData);
            dispatch(setPreference(res.data));
            return res.data;
        } catch (err) {
            dispatch(setProfileError(err?.response?.data?.message || 'Failed to update match preferences'));
            throw err;
        } finally {
            dispatch(setProfileLoading(false));
        }
    };

    return {
        profile,
        preference,
        interests,
        loading,
        error,
        loadProfileAndPreferences,
        handleUpdateProfile,
        handleUpdatePreference
    };
};
