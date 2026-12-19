import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../providers/auth_provider.dart';
import '../../services/api_client.dart';
import '../../widgets/report_sheet.dart';

class MessagesScreen extends StatefulWidget {
  const MessagesScreen({super.key});

  @override
  State<MessagesScreen> createState() => _MessagesScreenState();
}

class _MessagesScreenState extends State<MessagesScreen> {
  List<dynamic> _sessions = const [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadHistory();
  }

  Future<void> _loadHistory() async {
    setState(() => _loading = true);
    try {
      final res = await ApiClient.instance.dio.get('calls/history');
      final list = res.data?['data'];
      if (list is List && mounted) {
        setState(() => _sessions = list);
      }
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _reportPeer(String peerId, String peerName, String sessionId) async {
    final submitted = await showReportUserSheet(
      context,
      reportedUserId: peerId,
      reportedName: peerName,
      callSessionId: sessionId,
    );
    if (submitted && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Thank you. We've received your report and will review it.")),
      );
    }
  }

  Future<void> _blockPeer(String peerId) async {
    try {
      await ApiClient.instance.dio.post('blocks/', data: {'blockedUserId': peerId});
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text("This user has been blocked. You won't be matched with them again.")),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(ApiClient.extractErrorMessage(e))));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final myId = context.watch<AuthProvider>().user?.id ?? '';

    return RefreshIndicator(
      onRefresh: _loadHistory,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
        children: [
          const Text(
            'Messages',
            style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700, color: AppColors.textPrimary),
          ),
          const SizedBox(height: 4),
          const Text(
            'Recent random chats & connections',
            style: TextStyle(fontSize: 13, color: AppColors.textSecondary),
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Padding(
              padding: EdgeInsets.all(32),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_sessions.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Column(
                  children: [
                    Icon(Icons.chat_bubble_outline, size: 36, color: AppColors.textSecondary),
                    SizedBox(height: 8),
                    Text('No chats yet', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
                    SizedBox(height: 4),
                    Text(
                      'Your recent 1-on-1 matches and option to report users appear here.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 13, color: AppColors.textSecondary),
                    ),
                  ],
                ),
              ),
            )
          else
            ..._sessions.map((raw) {
              final s = raw as Map<String, dynamic>;
              final u1 = s['user1'] is Map<String, dynamic> ? s['user1'] as Map<String, dynamic> : null;
              final u2 = s['user2'] is Map<String, dynamic> ? s['user2'] as Map<String, dynamic> : null;
              final peer = (u1 != null && u1['_id']?.toString() != myId) ? u1 : u2;
              final peerId = (peer?['_id'] ?? '').toString();
              final peerName = (peer?['name'] ?? 'Stranger').toString();
              final peerUsername = (peer?['username'] ?? '').toString();
              final sessionId = (s['_id'] ?? '').toString();

              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Card(
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: AppColors.textPrimary,
                      child: Text(
                        peerName.isNotEmpty ? peerName[0].toUpperCase() : 'S',
                        style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700),
                      ),
                    ),
                    title: Text(peerName, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                    subtitle: Text(
                      peerUsername.isNotEmpty ? '@$peerUsername' : 'Recent match',
                      style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                    ),
                    trailing: peerId.isEmpty
                        ? null
                        : PopupMenuButton<String>(
                            onSelected: (action) {
                              if (action == 'report') {
                                _reportPeer(peerId, peerName, sessionId);
                              } else if (action == 'block') {
                                _blockPeer(peerId);
                              }
                            },
                            itemBuilder: (_) => const [
                              PopupMenuItem(value: 'report', child: Text('Report user')),
                              PopupMenuItem(value: 'block', child: Text('Block user')),
                            ],
                          ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }
}
