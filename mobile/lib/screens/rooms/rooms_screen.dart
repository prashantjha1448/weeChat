import 'package:flutter/material.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../models/models.dart';
import '../../providers/auth_provider.dart';
import '../../services/api_client.dart';
import '../../services/socket_service.dart';
import '../../utils/media_quality.dart';

class RoomsScreen extends StatefulWidget {
  const RoomsScreen({super.key});

  @override
  State<RoomsScreen> createState() => _RoomsScreenState();
}

class _RoomsScreenState extends State<RoomsScreen> {
  List<CustomRoomItem> _rooms = const [];
  bool _loading = true;
  String _search = '';

  @override
  void initState() {
    super.initState();
    _fetchRooms();
  }

  Future<void> _fetchRooms() async {
    setState(() => _loading = true);
    try {
      final res = await ApiClient.instance.dio.get('rooms/active');
      final list = res.data?['data'];
      if (list is List && mounted) {
        setState(() {
          _rooms = list.whereType<Map<String, dynamic>>().map(CustomRoomItem.fromJson).toList();
        });
      }
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _showCreateRoomDialog() async {
    final titleCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    final passCtrl = TextEditingController();
    String roomType = 'video';
    bool isPrivate = false;

    final createdRoom = await showDialog<CustomRoomItem>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => AlertDialog(
          title: const Text('Create Group Room'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: titleCtrl,
                  decoration: const InputDecoration(hintText: 'Room title (e.g. Late Night Chill)'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: descCtrl,
                  decoration: const InputDecoration(hintText: 'Topic / description (optional)'),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: roomType,
                  items: const [
                    DropdownMenuItem(value: 'video', child: Text('Video + Voice + Chat')),
                    DropdownMenuItem(value: 'audio', child: Text('Audio Stage + Chat')),
                    DropdownMenuItem(value: 'text', child: Text('Text Lounge')),
                  ],
                  onChanged: (v) {
                    if (v != null) setModalState(() => roomType = v);
                  },
                ),
                const SizedBox(height: 8),
                SwitchListTile(
                  value: isPrivate,
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Private room (passcode)', style: TextStyle(fontSize: 13)),
                  onChanged: (v) => setModalState(() => isPrivate = v),
                ),
                if (isPrivate)
                  TextField(
                    controller: passCtrl,
                    decoration: const InputDecoration(hintText: 'Enter room passcode'),
                  ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            ElevatedButton(
              onPressed: () async {
                if (titleCtrl.text.trim().isEmpty) return;
                try {
                  final res = await ApiClient.instance.dio.post(
                    'rooms/create',
                    data: {
                      'title': titleCtrl.text.trim(),
                      'description': descCtrl.text.trim(),
                      'roomType': roomType,
                      'isPrivate': isPrivate,
                      if (isPrivate) 'passcode': passCtrl.text.trim(),
                    },
                  );
                  final item = CustomRoomItem.fromJson(res.data['data'] as Map<String, dynamic>);
                  if (ctx.mounted) Navigator.pop(ctx, item);
                } catch (e) {
                  if (ctx.mounted) {
                    ScaffoldMessenger.of(ctx).showSnackBar(
                      SnackBar(content: Text(ApiClient.extractErrorMessage(e))),
                    );
                  }
                }
              },
              child: const Text('Create'),
            ),
          ],
        ),
      ),
    );

    titleCtrl.dispose();
    descCtrl.dispose();
    passCtrl.dispose();

    if (createdRoom != null && mounted) {
      await _openRoom(createdRoom, passcode: isPrivate ? passCtrl.text.trim() : null);
      _fetchRooms();
    }
  }

  Future<void> _joinRoomPrompt(CustomRoomItem room) async {
    String? passcode;
    if (room.isPrivate) {
      final passCtrl = TextEditingController();
      passcode = await showDialog<String>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text('Join ${room.title}'),
          content: TextField(
            controller: passCtrl,
            obscureText: true,
            decoration: const InputDecoration(hintText: 'Enter room passcode'),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            ElevatedButton(
              onPressed: () => Navigator.pop(ctx, passCtrl.text.trim()),
              child: const Text('Join'),
            ),
          ],
        ),
      );
      passCtrl.dispose();
      if (passcode == null || passcode.isEmpty) return;
    }

    try {
      await ApiClient.instance.dio.post(
        'rooms/${room.roomId}/join',
        data: passcode != null ? {'passcode': passcode} : {},
      );
      if (mounted) {
        await _openRoom(room, passcode: passcode);
        _fetchRooms();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(ApiClient.extractErrorMessage(e, fallback: 'Unable to join room'))),
        );
      }
    }
  }

  Future<void> _openRoom(CustomRoomItem room, {String? passcode}) async {
    await Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => LiveRoomScreen(room: room, passcode: passcode),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _rooms.where((r) {
      if (_search.isEmpty) return true;
      final q = _search.toLowerCase();
      return r.title.toLowerCase().contains(q) ||
          r.roomId.toLowerCase().contains(q) ||
          r.hostName.toLowerCase().contains(q);
    }).toList();

    return RefreshIndicator(
      onRefresh: _fetchRooms,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
        children: [
          Row(
            children: [
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Rooms',
                      style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700, color: AppColors.textPrimary),
                    ),
                    Text(
                      'Join group lounges up to 100 members',
                      style: TextStyle(fontSize: 13, color: AppColors.textSecondary),
                    ),
                  ],
                ),
              ),
              ElevatedButton.icon(
                onPressed: _showCreateRoomDialog,
                icon: const Icon(Icons.add, size: 18),
                label: const Text('Create'),
              ),
            ],
          ),
          const SizedBox(height: 14),
          TextField(
            onChanged: (v) => setState(() => _search = v.trim()),
            decoration: const InputDecoration(
              prefixIcon: Icon(Icons.search),
              hintText: 'Search rooms by title, code, or host...',
            ),
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Padding(
              padding: EdgeInsets.all(32),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (filtered.isEmpty)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: [
                    const Icon(Icons.live_tv_outlined, size: 36, color: AppColors.textSecondary),
                    const SizedBox(height: 8),
                    const Text(
                      'No live rooms found',
                      style: TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'Tap Create above to open your own public or passcode room.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 13, color: AppColors.textSecondary),
                    ),
                  ],
                ),
              ),
            )
          else
            ...filtered.map(
              (room) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            color: AppColors.surfaceMuted,
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Icon(
                            room.isPrivate ? Icons.lock_outline : Icons.groups_outlined,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                room.title,
                                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '${room.roomType.toUpperCase()} · ${room.participantCount}/${room.maxParticipants} live · Host: ${room.hostName}',
                                style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                              ),
                            ],
                          ),
                        ),
                        ElevatedButton(
                          onPressed: () => _joinRoomPrompt(room),
                          child: const Text('Join'),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class LiveRoomScreen extends StatefulWidget {
  final CustomRoomItem room;
  final String? passcode;

  const LiveRoomScreen({super.key, required this.room, this.passcode});

  @override
  State<LiveRoomScreen> createState() => _LiveRoomScreenState();
}

class _LiveRoomScreenState extends State<LiveRoomScreen> {
  final RTCVideoRenderer _localRenderer = RTCVideoRenderer();
  MediaStream? _localStream;
  bool _isMuted = false;
  bool _isCameraOff = false;
  List<dynamic> _participants = const [];
  final List<Map<String, dynamic>> _chatMessages = [];
  final _msgCtrl = TextEditingController();
  String _hostId = '';

  @override
  void initState() {
    super.initState();
    _hostId = widget.room.hostId;
    _initRoom();
  }

  Future<void> _initRoom() async {
    await _localRenderer.initialize();
    if (widget.room.roomType != 'text') {
      await [Permission.camera, Permission.microphone].request();
      try {
        final stream = await captureBestCameraStream(
          audio: true,
          video: widget.room.roomType == 'video',
          facingMode: 'user',
        );
        if (mounted) {
          _localStream = stream;
          _localRenderer.srcObject = stream;
          setState(() {});
        } else {
          for (final t in stream.getTracks()) {
            t.stop();
          }
          await stream.dispose();
        }
      } catch (_) {}
    }

    final socket = await SocketService.instance.connect();
    if (socket == null) return;

    socket.off('room:participants-updated');
    socket.off('room:new-message');
    socket.off('room:error');
    socket.off('room:kicked');
    socket.off('room:ended');

    socket.on('room:participants-updated', (data) {
      if (!mounted || data is! Map) return;
      setState(() {
        _participants = (data['participants'] as List?) ?? const [];
        if (data['hostId'] != null) _hostId = data['hostId'].toString();
      });
    });

    socket.on('room:new-message', (data) {
      if (!mounted || data is! Map) return;
      setState(() {
        _chatMessages.add(Map<String, dynamic>.from(data));
      });
    });

    socket.on('room:error', (data) {
      if (!mounted) return;
      final msg = data is Map ? (data['message'] ?? 'Room error').toString() : 'Room error';
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
    });

    socket.on('room:ended', (_) {
      if (mounted) Navigator.of(context).pop();
    });

    socket.on('room:kicked', (_) {
      if (mounted) Navigator.of(context).pop();
    });

    socket.emit('room:join', {
      'roomId': widget.room.roomId,
      if (widget.passcode != null) 'passcode': widget.passcode,
    });
  }

  void _sendMessage() {
    final text = _msgCtrl.text.trim();
    if (text.isEmpty) return;
    SocketService.instance.socket?.emit('room:send-message', {
      'roomId': widget.room.roomId,
      'message': text,
    });
    _msgCtrl.clear();
  }

  void _toggleMic() {
    final track = _localStream?.getAudioTracks().firstOrNull;
    if (track != null) {
      track.enabled = _isMuted;
    }
    setState(() => _isMuted = !_isMuted);
    SocketService.instance.socket?.emit('room:media-state-toggle', {
      'roomId': widget.room.roomId,
      'isMuted': _isMuted,
      'isCameraOff': _isCameraOff,
      'isSharingScreen': false,
    });
  }

  void _toggleCamera() {
    final track = _localStream?.getVideoTracks().firstOrNull;
    if (track != null) {
      track.enabled = _isCameraOff;
    }
    setState(() => _isCameraOff = !_isCameraOff);
    SocketService.instance.socket?.emit('room:media-state-toggle', {
      'roomId': widget.room.roomId,
      'isMuted': _isMuted,
      'isCameraOff': _isCameraOff,
      'isSharingScreen': false,
    });
  }

  @override
  void dispose() {
    SocketService.instance.socket?.emit('room:leave', {'roomId': widget.room.roomId});
    _msgCtrl.dispose();
    if (_localStream != null) {
      for (final t in _localStream!.getTracks()) {
        t.stop();
      }
      _localStream!.dispose();
    }
    _localRenderer.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final currentUserId = context.watch<AuthProvider>().user?.id ?? '';
    final isHost = currentUserId.isNotEmpty && currentUserId == _hostId;

    return Scaffold(
      appBar: AppBar(
        title: Text(widget.room.title),
        actions: [
          if (isHost)
            TextButton(
              onPressed: () {
                SocketService.instance.socket?.emit('room:end-room', {'roomId': widget.room.roomId});
                Navigator.of(context).pop();
              },
              child: const Text('End Room', style: TextStyle(color: AppColors.danger, fontWeight: FontWeight.w700)),
            ),
        ],
      ),
      body: Column(
        children: [
          if (_localStream != null && widget.room.roomType == 'video')
            Container(
              height: 180,
              margin: const EdgeInsets.fromLTRB(16, 4, 16, 8),
              decoration: BoxDecoration(
                color: AppColors.textPrimary,
                borderRadius: BorderRadius.circular(20),
              ),
              clipBehavior: Clip.antiAlias,
              child: !_isCameraOff
                  ? RTCVideoView(
                      _localRenderer,
                      mirror: true,
                      objectFit: RTCVideoViewObjectFit.RTCVideoViewObjectFitCover,
                    )
                  : const Center(child: Icon(Icons.videocam_off, color: Colors.white54, size: 34)),
            ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
            child: Row(
              children: [
                Text(
                  'Participants (${_participants.length})',
                  style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                ),
                const Spacer(),
                if (widget.room.roomType != 'text') ...[
                  IconButton(
                    onPressed: _toggleMic,
                    icon: Icon(_isMuted ? Icons.mic_off : Icons.mic, color: _isMuted ? AppColors.danger : AppColors.textPrimary),
                  ),
                  if (widget.room.roomType == 'video')
                    IconButton(
                      onPressed: _toggleCamera,
                      icon: Icon(_isCameraOff ? Icons.videocam_off : Icons.videocam, color: _isCameraOff ? AppColors.danger : AppColors.textPrimary),
                    ),
                ],
              ],
            ),
          ),
          if (_participants.isNotEmpty)
            SizedBox(
              height: 44,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: _participants.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (_, i) {
                  final p = _participants[i] as Map<String, dynamic>;
                  return Chip(
                    label: Text((p['name'] ?? 'Member').toString(), style: const TextStyle(fontSize: 12)),
                  );
                },
              ),
            ),
          const Divider(),
          Expanded(
            child: _chatMessages.isEmpty
                ? const Center(child: Text('No room messages yet. Say hi!', style: TextStyle(color: AppColors.textSecondary)))
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: _chatMessages.length,
                    itemBuilder: (_, i) {
                      final m = _chatMessages[i];
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: Card(
                          child: Padding(
                            padding: const EdgeInsets.all(12),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  (m['senderName'] ?? 'User').toString(),
                                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                                ),
                                const SizedBox(height: 2),
                                Text((m['text'] ?? '').toString(), style: const TextStyle(fontSize: 13.5)),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 6, 16, 12),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _msgCtrl,
                      onSubmitted: (_) => _sendMessage(),
                      decoration: const InputDecoration(hintText: 'Message room...'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  IconButton.filled(
                    onPressed: _sendMessage,
                    icon: const Icon(Icons.send),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
