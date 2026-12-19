import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../models/models.dart';
import '../../providers/auth_provider.dart';
import '../../services/api_client.dart';
import '../safety/safety_center_screen.dart';
import '../settings/settings_screen.dart';

class HomeScreen extends StatefulWidget {
  final ValueChanged<int> onSwitchTab;

  const HomeScreen({super.key, required this.onSwitchTab});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<CustomRoomItem> _liveRooms = const [];
  bool _loadingRooms = true;

  @override
  void initState() {
    super.initState();
    _loadLiveRooms();
  }

  Future<void> _loadLiveRooms() async {
    try {
      final res = await ApiClient.instance.dio.get('rooms/active');
      final list = res.data?['data'];
      if (list is List && mounted) {
        setState(() {
          _liveRooms = list
              .whereType<Map<String, dynamic>>()
              .map(CustomRoomItem.fromJson)
              .take(3)
              .toList();
        });
      }
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loadingRooms = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;

    return RefreshIndicator(
      onRefresh: _loadLiveRooms,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
        children: [
          // Top Greeting Header
          Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: Image.asset(
                  'assets/images/weechat_logo.png',
                  width: 30,
                  height: 30,
                  fit: BoxFit.cover,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Wizz-Me',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.4,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    Text(
                      'Hi, ${user?.name.split(' ').first ?? 'there'}',
                      style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const SafetyCenterScreen()),
                  );
                },
                tooltip: 'Safety Center',
                icon: const Icon(Icons.shield_outlined, color: AppColors.textPrimary),
              ),
              IconButton(
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const SettingsScreen()),
                  );
                },
                tooltip: 'Settings',
                icon: const Icon(Icons.settings_outlined, color: AppColors.textPrimary),
              ),
            ],
          ),
          const SizedBox(height: 16),

          // Hero Banner Card
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color(0xFFEFEAFF), Color(0xFFF4F1FF), Color(0xFFE6F0FF)],
              ),
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: AppColors.borderLight),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: AppColors.textPrimary,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.videocam_outlined, size: 14, color: Color(0xFFC8B6FF)),
                      SizedBox(width: 6),
                      Text(
                        'THE SOCIAL VIDEO CLUB',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.7,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                const Text(
                  'Good chats start with a hello.',
                  style: TextStyle(
                    fontSize: 28,
                    height: 1.08,
                    fontWeight: FontWeight.w700,
                    letterSpacing: -0.9,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Meet someone new face to face, or drop into a room that feels like your kind of crowd.',
                  style: TextStyle(fontSize: 13.5, color: AppColors.textSecondary, height: 1.4),
                ),
                const SizedBox(height: 16),
                ElevatedButton.icon(
                  onPressed: () => widget.onSwitchTab(1),
                  icon: const Icon(Icons.public, size: 18),
                  label: const Text('Find a match'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 22),

          const Text(
            'Find your kind of chat',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w700,
              letterSpacing: -0.4,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'Start with a format that feels right for you.',
            style: TextStyle(fontSize: 13, color: AppColors.textSecondary),
          ),
          const SizedBox(height: 12),

          // Random Card + Rooms Card
          Row(
            children: [
              Expanded(
                child: _ModeCard(
                  icon: Icons.public,
                  iconBg: AppColors.emeraldLight,
                  iconColor: AppColors.emeraldText,
                  tag: 'RANDOM',
                  title: 'Random',
                  subtitle: 'One new person. Live video & chat.',
                  ctaColor: AppColors.emeraldText,
                  onTap: () => widget.onSwitchTab(1),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _ModeCard(
                  icon: Icons.live_tv_outlined,
                  iconBg: const Color(0xFFEFF6FF),
                  iconColor: AppColors.accentBlue,
                  tag: '02 / VIDEO ROOMS',
                  title: 'Rooms',
                  subtitle: 'Group lounges up to 100 members.',
                  ctaColor: AppColors.accentBlue,
                  onTap: () => widget.onSwitchTab(2),
                ),
              ),
            ],
          ),
          const SizedBox(height: 22),

          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Live Rooms',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: AppColors.textPrimary),
              ),
              TextButton(
                onPressed: () => widget.onSwitchTab(2),
                child: const Text('See all →'),
              ),
            ],
          ),
          const SizedBox(height: 6),
          if (_loadingRooms)
            const Padding(
              padding: EdgeInsets.all(20),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_liveRooms.isEmpty)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Row(
                  children: [
                    const Icon(Icons.live_tv_outlined, color: AppColors.textSecondary),
                    const SizedBox(width: 12),
                    const Expanded(
                      child: Text(
                        'No active group rooms right now. Start one from the Rooms tab!',
                        style: TextStyle(fontSize: 13, color: AppColors.textSecondary),
                      ),
                    ),
                  ],
                ),
              ),
            )
          else
            ..._liveRooms.map(
              (room) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Card(
                  child: ListTile(
                    onTap: () => widget.onSwitchTab(2),
                    leading: CircleAvatar(
                      backgroundColor: AppColors.surfaceMuted,
                      child: Icon(
                        room.isPrivate ? Icons.lock_outline : Icons.groups_outlined,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    title: Text(
                      room.title,
                      style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
                    ),
                    subtitle: Text(
                      'Host: ${room.hostName} · ${room.participantCount}/${room.maxParticipants} live',
                      style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                    ),
                    trailing: const Icon(Icons.chevron_right),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ModeCard extends StatelessWidget {
  final IconData icon;
  final Color iconBg;
  final Color iconColor;
  final String tag;
  final String title;
  final String subtitle;
  final Color ctaColor;
  final VoidCallback onTap;

  const _ModeCard({
    required this.icon,
    required this.iconBg,
    required this.iconColor,
    required this.tag,
    required this.title,
    required this.subtitle,
    required this.ctaColor,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(20),
      child: Ink(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: AppColors.borderLight),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: iconBg,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, color: iconColor, size: 20),
            ),
            const SizedBox(height: 10),
            Text(
              tag,
              style: const TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.8,
                color: AppColors.textTertiary,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              title,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w700,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              subtitle,
              style: const TextStyle(fontSize: 12, color: AppColors.textSecondary, height: 1.3),
            ),
            const SizedBox(height: 10),
            Text(
              'Explore →',
              style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: ctaColor),
            ),
          ],
        ),
      ),
    );
  }
}
