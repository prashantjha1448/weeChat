import BlockModel from '../models/block.model.js';
import ApiError from '../utils/ApiError.js';
import { addBlockedPairToCache, removeBlockedPairFromCache } from './matchmaking.service.js';

/**
 * Block Service — User Block List Logic + Matchmaking Block Cache Sync
 */

export const blockUserService = async (blockerId, blockedUserId) => {
    if (!blockedUserId) {
        throw new ApiError(400, "Blocked user ID is required");
    }

    if (blockerId.toString() === blockedUserId.toString()) {
        throw new ApiError(400, "You cannot block yourself");
    }

    const block = await BlockModel.findOneAndUpdate(
        { blocker: blockerId, blockedUser: blockedUserId },
        { blocker: blockerId, blockedUser: blockedUserId },
        { upsert: true, new: true }
    );

    addBlockedPairToCache(blockerId, blockedUserId);

    return block;
};

export const unblockUserService = async (blockerId, blockedUserId) => {
    await BlockModel.findOneAndDelete({ blocker: blockerId, blockedUser: blockedUserId });
    removeBlockedPairFromCache(blockerId, blockedUserId);
    return { success: true };
};

export const getMyBlockedUsersService = async (blockerId) => {
    const blocked = await BlockModel.find({ blocker: blockerId })
        .populate('blockedUser', 'name username avatar');

    return blocked;
};
