import 'package:flutter_webrtc/flutter_webrtc.dart';

/// Captures the highest stable camera & voice quality supported by the device.
/// Cascades from Full HD (1080p @ 30fps) -> HD (720p @ 30fps) -> device default
/// so flagship and mid-range Android cameras both deliver crisp Snapchat/IG clarity.
Future<MediaStream> captureBestCameraStream({
  required bool audio,
  required bool video,
  String facingMode = 'user',
}) async {
  final videoTiers = <dynamic>[
    if (!video)
      false
    else ...[
      <String, dynamic>{
        'facingMode': facingMode,
        'width': {'ideal': 1920},
        'height': {'ideal': 1080},
        'frameRate': {'ideal': 30, 'max': 30},
      },
      <String, dynamic>{
        'facingMode': facingMode,
        'width': {'ideal': 1280},
        'height': {'ideal': 720},
        'frameRate': {'ideal': 30},
      },
      <String, dynamic>{'facingMode': facingMode},
    ],
  ];

  final audioTiers = <dynamic>[
    if (!audio)
      false
    else ...[
      <String, dynamic>{
        'echoCancellation': true,
        'noiseSuppression': true,
        'autoGainControl': true,
      },
      true,
    ],
  ];

  Object? lastError;
  for (final vConstraint in videoTiers) {
    for (final aConstraint in audioTiers) {
      try {
        return await navigator.mediaDevices.getUserMedia({
          'audio': aConstraint,
          'video': vConstraint,
        });
      } catch (e) {
        lastError = e;
      }
    }
  }

  throw lastError ?? Exception('Unable to access device camera or microphone');
}

/// Raises WebRTC video bitrate ceiling to 2.5 Mbps and locks maintain-resolution
/// so WebRTC prioritizes razor-sharp video instead of downscaling faces.
Future<void> tunePeerVideoQuality(
  RTCPeerConnection pc, {
  int maxBitrateBps = 2500000,
  int minBitrateBps = 400000,
  int maxFramerate = 30,
}) async {
  try {
    final senders = await pc.getSenders();
    for (final sender in senders) {
      if (sender.track?.kind != 'video') continue;
      try {
        final params = sender.parameters;
        final encodings = params.encodings;
        if (encodings == null || encodings.isEmpty) {
          params.encodings = [
            RTCRtpEncoding(
              active: true,
              maxBitrate: maxBitrateBps,
              minBitrate: minBitrateBps,
              maxFramerate: maxFramerate,
              scaleResolutionDownBy: 1.0,
              priority: RTCPriorityType.high,
              networkPriority: RTCPriorityType.high,
            ),
          ];
        } else {
          for (final enc in encodings) {
            enc.active = true;
            enc.maxBitrate = maxBitrateBps;
            enc.minBitrate = minBitrateBps;
            enc.maxFramerate = maxFramerate;
            enc.scaleResolutionDownBy = 1.0;
            enc.priority = RTCPriorityType.high;
            enc.networkPriority = RTCPriorityType.high;
          }
        }
        params.degradationPreference = RTCDegradationPreference.MAINTAIN_RESOLUTION;
        await sender.setParameters(params);
      } catch (_) {}
    }
  } catch (_) {}
}
