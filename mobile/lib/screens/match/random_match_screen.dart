import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart';
import 'package:permission_handler/permission_handler.dart';
import '../../config/app_theme.dart';
import '../../services/api_client.dart';
import '../../services/socket_service.dart';
import '../../widgets/report_sheet.dart';

class RandomMatchScreen extends StatefulWidget {
  const RandomMatchScreen({super.key});

  @override
  State<RandomMatchScreen> createState() => _RandomMatchScreenState();
}

class _RandomMatchScreenState extends State<RandomMatchScreen> {
  final RTCVideoRenderer _localRenderer = RTCVideoRenderer();
  final RTCVideoRenderer _remoteRenderer = RTCVideoRenderer();

  MediaStream? _localStream;
  MediaStream? _fallbackRemoteStream;
  RTCPeerConnection? _peerConnection;
  final List<RTCIceCandidate> _pendingIce = [];
  Map<String, dynamic>? _pendingOffer;
  Map<String, dynamic>? _pendingAnswer;
  bool _remoteDescReady = false;
  bool _hasRemoteVideo = false;
  int _callEpoch = 0;
  Future<void> _signalingQueue = Future.value();

  bool _renderersReady = false;
  bool _isCameraOn = true;
  bool _isMicOn = true;
  bool _isPreviewMinimized = false;
  bool _permissionDenied = false;

  String _queueState = 'idle'; // 'idle' | 'waiting' | 'matched'
  String? _roomId;
  Map<String, dynamic>? _matchedPeer;
  String _iceStateLabel = 'Connecting...';

  final List<_InCallMessage> _messages = [];
  final TextEditingController _chatCtrl = TextEditingController();
  bool _showChat = false;
  int _elapsedSeconds = 0;
  Timer? _callTimer;

  @override
  void initState() {
    super.initState();
    _initScreen();
  }

  Future<void> _initScreen() async {
    await _localRenderer.initialize();
    await _remoteRenderer.initialize();
    if (!mounted) return;
    setState(() => _renderersReady = true);

    await _requestAndStartPreview();
    await _attachSocketListeners();
  }

  Future<void> _requestAndStartPreview() async {
    final statuses = await [Permission.camera, Permission.microphone].request();
    final camOk = statuses[Permission.camera]?.isGranted == true;
    final micOk = statuses[Permission.microphone]?.isGranted == true;

    if (!camOk && !micOk) {
      if (mounted) {
        setState(() {
          _permissionDenied = true;
          _isCameraOn = false;
          _isMicOn = false;
        });
      }
      return;
    }

    try {
      final stream = await navigator.mediaDevices.getUserMedia({
        'audio': micOk,
        'video': camOk
            ? {
                'facingMode': 'user',
                'width': {'ideal': 640},
                'height': {'ideal': 480},
                'frameRate': {'ideal': 24},
              }
            : false,
      });

      if (!mounted) {
        _disposeMediaStream(stream);
        return;
      }

      _disposeMediaStream(_localStream);
      _localStream = stream;
      _localRenderer.srcObject = stream;
      setState(() {
        _permissionDenied = false;
        _isCameraOn = camOk && stream.getVideoTracks().isNotEmpty;
        _isMicOn = micOk && stream.getAudioTracks().isNotEmpty;
      });
    } catch (_) {
      if (mounted) {
        setState(() {
          _isCameraOn = false;
          _isMicOn = false;
        });
      }
    }
  }

  Future<void> _attachSocketListeners() async {
    final socket = await SocketService.instance.connect();
    if (socket == null) return;

    socket.off('queue:status');
    socket.off('match:found');
    socket.off('queue:error');
    socket.off('webrtc:offer');
    socket.off('webrtc:answer');
    socket.off('webrtc:ice');
    socket.off('call:peer_skipped');
    socket.off('call:ended');
    socket.off('chat:receive');

    socket.on('queue:status', (data) {
      if (!mounted || data is! Map) return;
      final status = (data['status'] ?? 'idle').toString();
      if (_queueState != 'matched') {
        setState(() => _queueState = status);
      }
    });

    socket.on('queue:error', (data) {
      if (!mounted) return;
      final msg = data is Map ? (data['message'] ?? 'Queue error').toString() : 'Queue error';
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
      setState(() => _queueState = 'idle');
    });

    socket.on('match:found', (data) {
      if (!mounted || data is! Map) return;
      final roomId = data['roomId']?.toString();
      if (roomId == null) return;

      // Reset signaling state synchronously BEFORE awaiting anything so early offer/ICE aren't wiped
      final myEpoch = ++_callEpoch;
      _remoteDescReady = false;
      _hasRemoteVideo = false;
      _pendingIce.clear();
      _pendingOffer = null;
      _pendingAnswer = null;
      _messages.clear();
      _startCallTimer();
      setState(() {
        _queueState = 'matched';
        _roomId = roomId;
        _matchedPeer = data['peer'] is Map ? Map<String, dynamic>.from(data['peer'] as Map) : null;
        _iceStateLabel = 'Connecting...';
        _showChat = false;
      });

      _enqueueSignaling(() => _startPeerConnection(roomId, isCaller: data['isCaller'] == true, epoch: myEpoch));
    });

    socket.on('webrtc:offer', (data) {
      if (!mounted || data is! Map || data['offer'] is! Map) return;
      final packetRoom = data['roomId']?.toString();
      if (packetRoom != null && _roomId != null && packetRoom != _roomId) return;
      final offerMap = Map<String, dynamic>.from(data['offer'] as Map);
      final myEpoch = _callEpoch;
      _enqueueSignaling(() async {
        if (!mounted || _callEpoch != myEpoch) return;
        final pc = _peerConnection;
        if (pc == null) {
          _pendingOffer = offerMap;
          return;
        }
        await _handleRemoteOffer(pc, offerMap, myEpoch);
      });
    });

    socket.on('webrtc:answer', (data) {
      if (!mounted || data is! Map || data['answer'] is! Map) return;
      final packetRoom = data['roomId']?.toString();
      if (packetRoom != null && _roomId != null && packetRoom != _roomId) return;
      final ansMap = Map<String, dynamic>.from(data['answer'] as Map);
      final myEpoch = _callEpoch;
      _enqueueSignaling(() async {
        if (!mounted || _callEpoch != myEpoch) return;
        final pc = _peerConnection;
        if (pc == null) {
          _pendingAnswer = ansMap;
          return;
        }
        await _handleRemoteAnswer(pc, ansMap, myEpoch);
      });
    });

    socket.on('webrtc:ice', (data) {
      if (!mounted || data is! Map || data['candidate'] is! Map) return;
      final packetRoom = data['roomId']?.toString();
      if (packetRoom != null && _roomId != null && packetRoom != _roomId) return;
      final candMap = Map<String, dynamic>.from(data['candidate'] as Map);
      final candStr = candMap['candidate']?.toString() ?? '';
      if (candStr.trim().isEmpty) return;

      final cand = RTCIceCandidate(
        candStr,
        candMap['sdpMid']?.toString(),
        (candMap['sdpMLineIndex'] is num) ? (candMap['sdpMLineIndex'] as num).toInt() : 0,
      );
      final myEpoch = _callEpoch;
      _enqueueSignaling(() async {
        if (!mounted || _callEpoch != myEpoch) return;
        final pc = _peerConnection;
        if (pc == null || !_remoteDescReady) {
          _pendingIce.add(cand);
          return;
        }
        try {
          await pc.addCandidate(cand);
        } catch (_) {}
      });
    });

    socket.on('call:peer_skipped', (_) {
      if (!mounted) return;
      _teardownPeerOnly();
      _joinQueue();
    });

    socket.on('call:ended', (_) {
      if (!mounted) return;
      _teardownPeerOnly();
      setState(() {
        _queueState = 'idle';
        _roomId = null;
        _matchedPeer = null;
      });
    });

    socket.on('chat:receive', (data) {
      if (!mounted || data is! Map) return;
      setState(() {
        _messages.add(
          _InCallMessage(
            senderName: (data['senderName'] ?? 'Stranger').toString(),
            text: (data['text'] ?? '').toString(),
            isMe: false,
          ),
        );
      });
    });
  }

  void _enqueueSignaling(Future<void> Function() task) {
    _signalingQueue = _signalingQueue.then((_) => task()).catchError((_) {});
  }

  Future<Map<String, dynamic>> _fetchIceConfig() async {
    try {
      final res = await ApiClient.instance.dio.get('calls/ice-servers');
      if (res.data is Map && res.data['iceServers'] is List) {
        return Map<String, dynamic>.from(res.data as Map);
      }
    } catch (_) {}
    return {
      'iceServers': [
        {'urls': 'stun:stun.l.google.com:19302'},
        {'urls': 'stun:stun1.l.google.com:19302'},
        {'urls': 'stun:stun2.l.google.com:19302'},
      ],
    };
  }

  Future<void> _startPeerConnection(
    String roomId, {
    required bool isCaller,
    required int epoch,
  }) async {
    await _closePeerObjectsOnly();
    if (!mounted || _callEpoch != epoch) return;

    if (_localStream == null) {
      await _requestAndStartPreview();
      if (!mounted || _callEpoch != epoch) return;
    }

    try {
      await Helper.setSpeakerphoneOn(true);
    } catch (_) {}

    final iceConfig = await _fetchIceConfig();
    if (!mounted || _callEpoch != epoch) return;

    final pcConfig = <String, dynamic>{
      ...iceConfig,
      'sdpSemantics': 'unified-plan',
      'iceCandidatePoolSize': 4,
    };

    final pc = await createPeerConnection(pcConfig);
    if (!mounted || _callEpoch != epoch) {
      await pc.close();
      return;
    }
    _peerConnection = pc;

    final stream = _localStream;
    if (stream != null && stream.getTracks().isNotEmpty) {
      for (final track in stream.getTracks()) {
        await pc.addTrack(track, stream);
      }
      if (stream.getAudioTracks().isEmpty) {
        await pc.addTransceiver(
          kind: RTCRtpMediaType.RTCRtpMediaTypeAudio,
          init: RTCRtpTransceiverInit(direction: TransceiverDirection.RecvOnly),
        );
      }
      if (stream.getVideoTracks().isEmpty) {
        await pc.addTransceiver(
          kind: RTCRtpMediaType.RTCRtpMediaTypeVideo,
          init: RTCRtpTransceiverInit(direction: TransceiverDirection.RecvOnly),
        );
      }
    } else {
      await pc.addTransceiver(
        kind: RTCRtpMediaType.RTCRtpMediaTypeAudio,
        init: RTCRtpTransceiverInit(direction: TransceiverDirection.RecvOnly),
      );
      await pc.addTransceiver(
        kind: RTCRtpMediaType.RTCRtpMediaTypeVideo,
        init: RTCRtpTransceiverInit(direction: TransceiverDirection.RecvOnly),
      );
    }

    pc.onTrack = (RTCTrackEvent event) async {
      if (!mounted || _callEpoch != epoch) return;
      MediaStream? remoteStream;
      if (event.streams.isNotEmpty) {
        remoteStream = event.streams.first;
      } else {
        _fallbackRemoteStream ??= await createLocalMediaStream('remote_$roomId');
        await _fallbackRemoteStream!.addTrack(event.track);
        remoteStream = _fallbackRemoteStream;
      }
      if (!mounted || _callEpoch != epoch || remoteStream == null) return;
      setState(() {
        _remoteRenderer.srcObject = remoteStream;
        if (event.track.kind == 'video') {
          _hasRemoteVideo = true;
        }
        _iceStateLabel = 'Connected';
      });
    };

    pc.onIceCandidate = (RTCIceCandidate candidate) {
      if (_callEpoch != epoch || _roomId != roomId) return;
      final candStr = candidate.candidate?.trim() ?? '';
      if (candStr.isEmpty) return;
      SocketService.instance.socket?.emit('webrtc:ice', {
        'roomId': roomId,
        'candidate': {
          'candidate': candStr,
          'sdpMid': candidate.sdpMid,
          'sdpMLineIndex': candidate.sdpMLineIndex,
        },
      });
    };

    pc.onIceConnectionState = (state) {
      if (!mounted || _callEpoch != epoch) return;
      if (state == RTCIceConnectionState.RTCIceConnectionStateConnected ||
          state == RTCIceConnectionState.RTCIceConnectionStateCompleted) {
        setState(() => _iceStateLabel = 'Connected');
      } else if (state == RTCIceConnectionState.RTCIceConnectionStateChecking) {
        setState(() => _iceStateLabel = 'Checking ICE...');
      } else if (state == RTCIceConnectionState.RTCIceConnectionStateFailed) {
        setState(() => _iceStateLabel = 'ICE Failed');
      } else if (state == RTCIceConnectionState.RTCIceConnectionStateDisconnected) {
        setState(() => _iceStateLabel = 'Reconnecting...');
      }
    };

    if (_pendingOffer != null) {
      final offer = _pendingOffer!;
      _pendingOffer = null;
      await _handleRemoteOffer(pc, offer, epoch);
    } else if (isCaller) {
      final offer = await pc.createOffer({
        'offerToReceiveAudio': true,
        'offerToReceiveVideo': true,
      });
      await pc.setLocalDescription(offer);
      SocketService.instance.socket?.emit('webrtc:offer', {
        'roomId': roomId,
        'offer': {'sdp': offer.sdp, 'type': offer.type},
      });
      if (_pendingAnswer != null) {
        final ans = _pendingAnswer!;
        _pendingAnswer = null;
        await _handleRemoteAnswer(pc, ans, epoch);
      }
    }
  }

  Future<void> _handleRemoteOffer(
    RTCPeerConnection pc,
    Map<String, dynamic> offer,
    int epoch,
  ) async {
    if (_callEpoch != epoch) return;
    await pc.setRemoteDescription(
      RTCSessionDescription(offer['sdp']?.toString(), offer['type']?.toString()),
    );
    _remoteDescReady = true;
    await _drainPendingIce(pc, epoch);
    if (_callEpoch != epoch) return;

    final answer = await pc.createAnswer({
      'offerToReceiveAudio': true,
      'offerToReceiveVideo': true,
    });
    await pc.setLocalDescription(answer);
    if (_roomId != null && _callEpoch == epoch) {
      SocketService.instance.socket?.emit('webrtc:answer', {
        'roomId': _roomId,
        'answer': {'sdp': answer.sdp, 'type': answer.type},
      });
    }
  }

  Future<void> _handleRemoteAnswer(
    RTCPeerConnection pc,
    Map<String, dynamic> ans,
    int epoch,
  ) async {
    if (_callEpoch != epoch) return;
    await pc.setRemoteDescription(
      RTCSessionDescription(ans['sdp']?.toString(), ans['type']?.toString()),
    );
    _remoteDescReady = true;
    await _drainPendingIce(pc, epoch);
  }

  Future<void> _drainPendingIce(RTCPeerConnection pc, int epoch) async {
    while (_pendingIce.isNotEmpty) {
      if (_callEpoch != epoch) return;
      final c = _pendingIce.removeAt(0);
      try {
        await pc.addCandidate(c);
      } catch (_) {}
    }
  }

  void _startCallTimer() {
    _callTimer?.cancel();
    _elapsedSeconds = 0;
    _callTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() => _elapsedSeconds++);
    });
  }

  Future<void> _closePeerObjectsOnly() async {
    _remoteRenderer.srcObject = null;
    await _fallbackRemoteStream?.dispose();
    _fallbackRemoteStream = null;
    await _peerConnection?.close();
    _peerConnection = null;
  }

  Future<void> _teardownPeerOnly() async {
    _callEpoch++;
    _callTimer?.cancel();
    _remoteDescReady = false;
    _hasRemoteVideo = false;
    _pendingIce.clear();
    _pendingOffer = null;
    _pendingAnswer = null;
    await _closePeerObjectsOnly();
  }

  Future<void> _joinQueue() async {
    await _attachSocketListeners();
    final socket = SocketService.instance.socket;
    if (socket == null || !socket.connected) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              SocketService.instance.lastError ??
                  'Could not connect to matchmaking server. Try signing out and back in.',
            ),
          ),
        );
      }
      return;
    }
    setState(() {
      _queueState = 'waiting';
      _matchedPeer = null;
    });
    socket.emit('queue:join');
  }

  void _leaveQueueOrEndCall() {
    if (_roomId != null) {
      SocketService.instance.socket?.emit('call:end', {'roomId': _roomId});
    }
    SocketService.instance.socket?.emit('queue:leave');
    _teardownPeerOnly();
    setState(() {
      _queueState = 'idle';
      _roomId = null;
      _matchedPeer = null;
    });
  }

  void _skipStranger() {
    if (_roomId != null) {
      SocketService.instance.socket?.emit('call:skip', {'roomId': _roomId});
    }
    _teardownPeerOnly();
    _joinQueue();
  }

  Future<void> _toggleMic() async {
    final track = _localStream?.getAudioTracks().firstOrNull;
    if (track != null) {
      track.enabled = !_isMicOn;
      setState(() => _isMicOn = track.enabled);
    } else {
      await _requestAndStartPreview();
    }
  }

  Future<void> _toggleCamera() async {
    final track = _localStream?.getVideoTracks().firstOrNull;
    if (track != null) {
      track.enabled = !_isCameraOn;
      setState(() => _isCameraOn = track.enabled);
    } else {
      await _requestAndStartPreview();
    }
  }

  Future<void> _switchCamera() async {
    final track = _localStream?.getVideoTracks().firstOrNull;
    if (track != null) {
      await Helper.switchCamera(track);
    }
  }

  void _sendInCallMessage() {
    final text = _chatCtrl.text.trim();
    if (text.isEmpty || _roomId == null) return;
    SocketService.instance.socket?.emit('chat:send', {'roomId': _roomId, 'text': text});
    setState(() {
      _messages.add(_InCallMessage(senderName: 'You', text: text, isMe: true));
    });
    _chatCtrl.clear();
  }

  Future<void> _handleReportCall() async {
    final peerId = _matchedPeer?['userId']?.toString();
    final peerName = (_matchedPeer?['name'] ?? 'Stranger').toString();
    final callRoomId = _roomId;

    // Immediately disconnect call for safety before completing modal
    _leaveQueueOrEndCall();
    if (peerId == null || peerId.isEmpty || !mounted) return;

    final submitted = await showReportUserSheet(
      context,
      reportedUserId: peerId,
      reportedName: peerName,
      callSessionId: callRoomId,
    );
    if (submitted && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Thank you. We've received your report and will review it.")),
      );
    }
  }

  Future<void> _handleBlockCall() async {
    final peerId = _matchedPeer?['userId']?.toString();
    _leaveQueueOrEndCall();
    if (peerId == null || peerId.isEmpty) return;
    try {
      await ApiClient.instance.dio.post('blocks/', data: {'blockedUserId': peerId});
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text("This user has been blocked. You won't be matched with them again.")),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(ApiClient.extractErrorMessage(e))),
        );
      }
    }
  }

  void _disposeMediaStream(MediaStream? stream) {
    if (stream == null) return;
    for (final track in stream.getTracks()) {
      track.stop();
    }
    stream.dispose();
  }

  @override
  void dispose() {
    _callEpoch++;
    final sock = SocketService.instance.socket;
    if (_roomId != null) {
      sock?.emit('call:end', {'roomId': _roomId});
    }
    sock?.emit('queue:leave');
    sock?.off('queue:status');
    sock?.off('match:found');
    sock?.off('queue:error');
    sock?.off('webrtc:offer');
    sock?.off('webrtc:answer');
    sock?.off('webrtc:ice');
    sock?.off('call:peer_skipped');
    sock?.off('call:ended');
    sock?.off('chat:receive');
    _callTimer?.cancel();
    _chatCtrl.dispose();
    _peerConnection?.close();
    _fallbackRemoteStream?.dispose();
    _disposeMediaStream(_localStream);
    _localRenderer.dispose();
    _remoteRenderer.dispose();
    super.dispose();
  }

  String _formatTimer(int secs) {
    final m = (secs ~/ 60).toString().padLeft(2, '0');
    final s = (secs % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    if (_queueState == 'matched' && _roomId != null) {
      return _buildLiveCallView();
    }
    if (_queueState == 'waiting') {
      return _buildWaitingView();
    }
    return _buildSetupView();
  }

  Widget _buildSetupView() {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
      children: [
        const Text(
          'Ready to meet someone?',
          style: TextStyle(
            fontSize: 28,
            fontWeight: FontWeight.w700,
            letterSpacing: -0.6,
            color: AppColors.textPrimary,
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Check your video and mic below before entering the live queue.',
          style: TextStyle(fontSize: 13.5, color: AppColors.textSecondary),
        ),
        const SizedBox(height: 16),

        // Preview Stage
        Container(
          height: _isPreviewMinimized ? 130 : 380,
          decoration: BoxDecoration(
            color: _isPreviewMinimized ? Colors.white : AppColors.textPrimary,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: AppColors.borderLight),
          ),
          clipBehavior: Clip.antiAlias,
          child: _isPreviewMinimized
              ? Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 18),
                  child: Row(
                    children: [
                      const Icon(Icons.videocam_outlined, color: AppColors.emeraldText),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          'Self preview minimized\nCamera ${_isCameraOn ? 'on' : 'off'} · Mic ${_isMicOn ? 'on' : 'off'}',
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                        ),
                      ),
                      ElevatedButton(
                        onPressed: () => setState(() => _isPreviewMinimized = false),
                        child: const Text('Maximize'),
                      ),
                    ],
                  ),
                )
              : Stack(
                  fit: StackFit.expand,
                  children: [
                    if (_renderersReady && _localStream != null && _isCameraOn)
                      RTCVideoView(
                        _localRenderer,
                        mirror: true,
                        objectFit: RTCVideoViewObjectFit.RTCVideoViewObjectFitCover,
                      )
                    else
                      Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                Icons.videocam_off_outlined,
                                size: 40,
                                color: _permissionDenied ? AppColors.danger : Colors.white70,
                              ),
                              const SizedBox(height: 10),
                              Text(
                                _permissionDenied ? 'Camera permission required' : 'Camera is off',
                                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600, fontSize: 15),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                _permissionDenied
                                    ? 'Grant camera & mic permission to use Random video chat.'
                                    : 'Tap the camera button below to turn your video back on.',
                                textAlign: TextAlign.center,
                                style: const TextStyle(color: Colors.white70, fontSize: 12),
                              ),
                            ],
                          ),
                        ),
                      ),
                    Positioned(
                      top: 12,
                      left: 12,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                        decoration: BoxDecoration(
                          color: Colors.black54,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: const Text(
                          'PREVIEW ONLY',
                          style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                    Positioned(
                      top: 10,
                      right: 10,
                      child: TextButton.icon(
                        style: TextButton.styleFrom(
                          backgroundColor: Colors.black54,
                          foregroundColor: Colors.white,
                          shape: const StadiumBorder(),
                        ),
                        onPressed: () => setState(() => _isPreviewMinimized = true),
                        icon: const Icon(Icons.close_fullscreen, size: 14),
                        label: const Text('Minimize', style: TextStyle(fontSize: 12)),
                      ),
                    ),
                  ],
                ),
        ),
        const SizedBox(height: 14),

        // Google Meet Style Controls + Dark Green Start Matching CTA
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                _CircleControlBtn(
                  icon: _isMicOn ? Icons.mic : Icons.mic_off,
                  isOff: !_isMicOn,
                  onTap: _toggleMic,
                ),
                const SizedBox(width: 10),
                _CircleControlBtn(
                  icon: _isCameraOn ? Icons.videocam : Icons.videocam_off,
                  isOff: !_isCameraOn,
                  onTap: _toggleCamera,
                ),
                const SizedBox(width: 10),
                if (_isCameraOn)
                  _CircleControlBtn(
                    icon: Icons.cameraswitch_outlined,
                    isOff: false,
                    onTap: _switchCamera,
                  ),
                const Spacer(),
                ElevatedButton.icon(
                  onPressed: _joinQueue,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.emeraldDark,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
                  ),
                  icon: const Icon(Icons.public, size: 18),
                  label: const Text('Start matching'),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildWaitingView() {
    return Padding(
      padding: const EdgeInsets.all(20),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 72,
            height: 72,
            decoration: BoxDecoration(
              color: const Color(0xFFEEF2FF),
              borderRadius: BorderRadius.circular(20),
            ),
            child: const Icon(Icons.public, size: 36, color: AppColors.accentBlue),
          ),
          const SizedBox(height: 16),
          const Text(
            'Looking for someone...',
            style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: AppColors.textPrimary),
          ),
          const SizedBox(height: 6),
          const Text(
            'Connecting you to the next available stranger worldwide.',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 13.5, color: AppColors.textSecondary),
          ),
          const SizedBox(height: 24),
          OutlinedButton(
            onPressed: _leaveQueueOrEndCall,
            child: const Text('Cancel search'),
          ),
        ],
      ),
    );
  }

  Widget _buildLiveCallView() {
    final peerName = (_matchedPeer?['name'] ?? 'Stranger').toString();

    return Stack(
      children: [
        // Remote Video Fullscreen
        Container(
          color: const Color(0xFF111216),
          child: RTCVideoView(
            _remoteRenderer,
            objectFit: RTCVideoViewObjectFit.RTCVideoViewObjectFitCover,
          ),
        ),
        if (!_hasRemoteVideo)
          Positioned.fill(
            child: IgnorePointer(
              child: Container(
                color: const Color(0xFF111216),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const SizedBox(
                      width: 36,
                      height: 36,
                      child: CircularProgressIndicator(color: Colors.white70, strokeWidth: 2.5),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      '$_iceStateLabel ($peerName)',
                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600, fontSize: 14),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'Establishing encrypted WebRTC video stream',
                      style: TextStyle(color: Colors.white54, fontSize: 12),
                    ),
                  ],
                ),
              ),
            ),
          ),

        // Top Bar (Peer name, Timer, Report, Block)
        Positioned(
          top: 12,
          left: 12,
          right: 12,
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                decoration: BoxDecoration(
                  color: Colors.black54,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      peerName,
                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      '${_formatTimer(_elapsedSeconds)} · $_iceStateLabel',
                      style: const TextStyle(color: Colors.white70, fontSize: 11),
                    ),
                  ],
                ),
              ),
              const Spacer(),
              IconButton.filled(
                style: IconButton.styleFrom(backgroundColor: Colors.black54),
                onPressed: _handleReportCall,
                tooltip: 'Report',
                icon: const Icon(Icons.flag_outlined, color: Colors.amberAccent, size: 20),
              ),
              const SizedBox(width: 6),
              IconButton.filled(
                style: IconButton.styleFrom(backgroundColor: Colors.black54),
                onPressed: _handleBlockCall,
                tooltip: 'Block',
                icon: const Icon(Icons.block, color: Colors.redAccent, size: 20),
              ),
            ],
          ),
        ),

        // Self Video PIP
        Positioned(
          top: 68,
          right: 12,
          child: Container(
            width: 108,
            height: 152,
            decoration: BoxDecoration(
              color: Colors.black,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: Colors.white30, width: 1.5),
            ),
            clipBehavior: Clip.antiAlias,
            child: _isCameraOn && _localStream != null
                ? RTCVideoView(
                    _localRenderer,
                    mirror: true,
                    objectFit: RTCVideoViewObjectFit.RTCVideoViewObjectFitCover,
                  )
                : const Center(child: Icon(Icons.videocam_off, color: Colors.white54)),
          ),
        ),

        // Optional In-Call Chat Drawer
        if (_showChat)
          Positioned(
            left: 12,
            right: 12,
            bottom: 92,
            child: Container(
              height: 230,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.94),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Column(
                children: [
                  Expanded(
                    child: _messages.isEmpty
                        ? const Center(
                            child: Text('Say hello!', style: TextStyle(color: AppColors.textSecondary)),
                          )
                        : ListView.builder(
                            itemCount: _messages.length,
                            itemBuilder: (_, i) {
                              final m = _messages[i];
                              return Padding(
                                padding: const EdgeInsets.symmetric(vertical: 3),
                                child: Text(
                                  '${m.senderName}: ${m.text}',
                                  style: TextStyle(
                                    fontSize: 13,
                                    fontWeight: m.isMe ? FontWeight.w600 : FontWeight.w400,
                                    color: AppColors.textPrimary,
                                  ),
                                ),
                              );
                            },
                          ),
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _chatCtrl,
                          onSubmitted: (_) => _sendInCallMessage(),
                          decoration: const InputDecoration(hintText: 'Type message...'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      IconButton.filled(
                        onPressed: _sendInCallMessage,
                        icon: const Icon(Icons.send, size: 18),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

        // Bottom Controls Bar
        Positioned(
          left: 12,
          right: 12,
          bottom: 16,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: Colors.black.withValues(alpha: 0.72),
              borderRadius: BorderRadius.circular(999),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                IconButton(
                  onPressed: _toggleMic,
                  icon: Icon(_isMicOn ? Icons.mic : Icons.mic_off, color: _isMicOn ? Colors.white : Colors.redAccent),
                ),
                IconButton(
                  onPressed: _toggleCamera,
                  icon: Icon(
                    _isCameraOn ? Icons.videocam : Icons.videocam_off,
                    color: _isCameraOn ? Colors.white : Colors.redAccent,
                  ),
                ),
                IconButton(
                  onPressed: _switchCamera,
                  icon: const Icon(Icons.cameraswitch_outlined, color: Colors.white),
                ),
                IconButton(
                  onPressed: () => setState(() => _showChat = !_showChat),
                  icon: Icon(
                    Icons.chat_bubble_outline,
                    color: _showChat ? AppColors.accentBlue : Colors.white,
                  ),
                ),
                ElevatedButton(
                  onPressed: _skipStranger,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: AppColors.textPrimary,
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  ),
                  child: const Text('Next'),
                ),
                IconButton.filled(
                  style: IconButton.styleFrom(backgroundColor: AppColors.danger),
                  onPressed: _leaveQueueOrEndCall,
                  icon: const Icon(Icons.call_end, color: Colors.white),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _CircleControlBtn extends StatelessWidget {
  final IconData icon;
  final bool isOff;
  final VoidCallback onTap;

  const _CircleControlBtn({
    required this.icon,
    required this.isOff,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      customBorder: const CircleBorder(),
      child: Container(
        width: 46,
        height: 46,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: isOff ? AppColors.danger : AppColors.surfaceMuted,
          border: Border.all(color: isOff ? AppColors.danger : AppColors.borderLight),
        ),
        child: Icon(icon, size: 20, color: isOff ? Colors.white : AppColors.textPrimary),
      ),
    );
  }
}

class _InCallMessage {
  final String senderName;
  final String text;
  final bool isMe;

  const _InCallMessage({
    required this.senderName,
    required this.text,
    required this.isMe,
  });
}
