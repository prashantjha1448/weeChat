/**
 * Media & WebRTC Video Quality Helpers (Snapchat/Instagram-grade capture & transport)
 * Gracefully probes max camera capabilities per device with progressive fallbacks.
 */

const buildAudioConstraints = (micDeviceId) => {
    const base = {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: { ideal: 1 },
        sampleRate: { ideal: 48000 }
    };
    return micDeviceId ? { ...base, deviceId: { exact: micDeviceId } } : base;
};

const enhanceVideoTrack = async (track) => {
    if (!track || track.kind !== 'video') return;
    try {
        if ('contentHint' in track) {
            track.contentHint = 'motion';
        }
        const caps = typeof track.getCapabilities === 'function' ? track.getCapabilities() : null;
        if (!caps || typeof track.applyConstraints !== 'function') return;

        const advanced = {};
        if (caps.width?.max) {
            advanced.width = { ideal: Math.min(caps.width.max, 1920) };
        }
        if (caps.height?.max) {
            advanced.height = { ideal: Math.min(caps.height.max, 1080) };
        }
        if (caps.frameRate?.max) {
            advanced.frameRate = { ideal: Math.min(caps.frameRate.max, 30) };
        }
        if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
            advanced.focusMode = 'continuous';
        }
        if (Array.isArray(caps.exposureMode) && caps.exposureMode.includes('continuous')) {
            advanced.exposureMode = 'continuous';
        }
        if (Array.isArray(caps.whiteBalanceMode) && caps.whiteBalanceMode.includes('continuous')) {
            advanced.whiteBalanceMode = 'continuous';
        }

        if (Object.keys(advanced).length > 0) {
            await track.applyConstraints({ advanced: [advanced] });
        }
    } catch {
        // Device drivers vary widely; keep active stream without failing
    }
};

export const getBestMediaStream = async ({
    video = true,
    audio = true,
    cameraDeviceId = null,
    micDeviceId = null
} = {}) => {
    if (!video && !audio) return null;

    const savedCam = cameraDeviceId ?? (typeof localStorage !== 'undefined' ? localStorage.getItem('nexus_camera_id') : null);
    const savedMic = micDeviceId ?? (typeof localStorage !== 'undefined' ? localStorage.getItem('nexus_mic_id') : null);

    const videoTiers = !video
        ? [false]
        : [
              {
                  ...(savedCam ? { deviceId: { ideal: savedCam } } : {}),
                  width: { ideal: 1920 },
                  height: { ideal: 1080 },
                  frameRate: { ideal: 30, max: 60 },
                  facingMode: 'user'
              },
              {
                  width: { ideal: 1280 },
                  height: { ideal: 720 },
                  frameRate: { ideal: 30 },
                  facingMode: 'user'
              },
              true
          ];

    const audioCandidates = !audio
        ? [false]
        : [buildAudioConstraints(savedMic), buildAudioConstraints(null), true];

    let lastError = null;
    for (const vConstraint of videoTiers) {
        for (const aConstraint of audioCandidates) {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: vConstraint,
                    audio: aConstraint
                });
                const vTrack = stream.getVideoTracks?.()[0];
                if (vTrack) {
                    await enhanceVideoTrack(vTrack);
                }
                return stream;
            } catch (err) {
                lastError = err;
            }
        }
    }

    throw lastError || new Error('Unable to access camera or microphone');
};

/**
 * Configures high-bitrate HD video encoding & modern hardware codecs on RTCPeerConnection
 */
export const optimizePeerVideoQuality = async (
    pc,
    { maxBitrate = 2500000, maxFramerate = 30 } = {}
) => {
    if (!pc) return;

    try {
        const capabilities = typeof RTCRtpSender !== 'undefined' ? RTCRtpSender.getCapabilities?.('video') : null;
        if (capabilities?.codecs?.length && typeof pc.getTransceivers === 'function') {
            const preferredOrder = ['video/h264', 'video/vp9', 'video/vp8'];
            const sortedCodecs = [...capabilities.codecs].sort((a, b) => {
                const aIdx = preferredOrder.indexOf((a.mimeType || '').toLowerCase());
                const bIdx = preferredOrder.indexOf((b.mimeType || '').toLowerCase());
                const aRank = aIdx === -1 ? 99 : aIdx;
                const bRank = bIdx === -1 ? 99 : bIdx;
                return aRank - bRank;
            });

            pc.getTransceivers().forEach((transceiver) => {
                if (
                    transceiver.sender?.track?.kind === 'video' &&
                    typeof transceiver.setCodecPreferences === 'function'
                ) {
                    try {
                        transceiver.setCodecPreferences(sortedCodecs);
                    } catch {
                        // Browser may reject specific codec order; fall back cleanly
                    }
                }
            });
        }
    } catch {
        // Ignore unsupported codec preference APIs
    }

    try {
        const senders = typeof pc.getSenders === 'function' ? pc.getSenders() : [];
        for (const sender of senders) {
            if (sender.track?.kind !== 'video') continue;
            try {
                const params = sender.getParameters ? sender.getParameters() : {};
                if (!Array.isArray(params.encodings) || params.encodings.length === 0) {
                    params.encodings = [{}];
                }
                params.encodings = params.encodings.map((enc) => ({
                    ...enc,
                    maxBitrate,
                    maxFramerate,
                    scaleResolutionDownBy: 1,
                    priority: 'high',
                    networkPriority: 'high'
                }));
                params.degradationPreference = 'maintain-resolution';
                await sender.setParameters(params);
            } catch {
                // Keep default sender params if browser blocks dynamic update
            }
        }
    } catch {
        // Ignore sender parameter errors
    }
};
