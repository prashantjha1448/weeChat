import MatchPreferenceModel from '../models/matchPreference.model.js';

/**
 * Match Preference Service — Step 3: Service Layer (Decoupled Business Logic)
 */

// Fetch User Match Preferences
export const getUserPreferenceService = async (userId) => {
    let preference = await MatchPreferenceModel.findOne({ userId });

    if (!preference) {
        preference = await MatchPreferenceModel.create({
            userId,
            gender: "any",
            targetLocationMode: "anywhere",
            languages: ["English"],
            interests: ["interest_tech", "interest_gaming"]
        });
    }

    return preference;
};

// Create or Update Match Preferences (Mass-Assignment Protected)
export const createOrUpdatePreferenceService = async (userId, preferenceData = {}) => {
    const safePayload = {};
    const allowedKeys = [
        'gender',
        'targetLocationMode',
        'locationText',
        'city',
        'state',
        'pincode',
        'lat',
        'lng',
        'ageRange',
        'languages',
        'interests'
    ];

    for (const key of allowedKeys) {
        if (preferenceData[key] !== undefined) {
            safePayload[key] = preferenceData[key];
        }
    }

    if (Array.isArray(safePayload.languages)) {
        safePayload.languages = safePayload.languages
            .map((lang) => (typeof lang === 'string' ? lang.trim().slice(0, 40) : ''))
            .filter(Boolean)
            .slice(0, 10);
    }

    const updatedPreference = await MatchPreferenceModel.findOneAndUpdate(
        { userId },
        { $set: safePayload },
        { new: true, upsert: true, runValidators: true }
    );

    return updatedPreference;
};
