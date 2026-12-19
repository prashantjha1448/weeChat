import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../config/app_config.dart';
import '../../config/app_theme.dart';
import '../settings/settings_screen.dart';

class SafetyCenterScreen extends StatelessWidget {
  const SafetyCenterScreen({super.key});

  Future<void> _openPolicy(String path) async {
    final uri = Uri.parse('${AppConfig.productionWebOrigin}$path');
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Safety Center')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(
                      color: AppColors.emeraldLight,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: const Text(
                      'TRUST & SAFETY / 18+',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 1.1,
                        color: AppColors.emeraldText,
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    "You're in control",
                    style: TextStyle(
                      fontSize: 26,
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Leave, block, or report at any time. Every report immediately disconnects the call and prevents future matching with that person.',
                    style: TextStyle(fontSize: 14, color: AppColors.textSecondary, height: 1.4),
                  ),
                  const SizedBox(height: 16),
                  Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: [
                      ElevatedButton.icon(
                        onPressed: () => Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => const MyReportsScreen()),
                        ),
                        icon: const Icon(Icons.flag_outlined, size: 18),
                        label: const Text('My Reports'),
                      ),
                      OutlinedButton.icon(
                        onPressed: () => Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => const BlockedUsersScreen()),
                        ),
                        icon: const Icon(Icons.block, size: 18, color: AppColors.danger),
                        label: const Text('Blocked Accounts'),
                      ),
                      OutlinedButton.icon(
                        onPressed: () => Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => const SupportTicketsScreen()),
                        ),
                        icon: const Icon(Icons.support_agent, size: 18, color: AppColors.accentBlue),
                        label: const Text('Contact Support'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          _SafetyCard(
            kicker: '01 / EXPECTATIONS',
            title: '18+ & respectful conduct',
            body:
                'Wizz-Me is strictly for adults 18 and older. Harassment, hate speech, non-consensual nudity, scams, and underage accounts are zero-tolerance violations.',
            actionLabel: 'View CSAE Child Safety Policy →',
            onAction: () => _openPolicy('/child-safety'),
          ),
          const SizedBox(height: 12),
          _SafetyCard(
            kicker: '02 / PRIVACY & CONTROL',
            title: 'Camera, mic & privacy',
            body:
                'Preview your video before matching, mute or disable your camera anytime, and disconnect from any 1-on-1 call or group room with one tap.',
            actionLabel: 'View Privacy Policy →',
            onAction: () => _openPolicy('/privacy'),
          ),
          const SizedBox(height: 12),
          _SafetyCard(
            kicker: '03 / DATA & COMPLIANCE',
            title: 'Community terms & data deletion',
            body:
                'You can permanently delete your account inside Settings at any time, or submit a data deletion request directly.',
            actionLabel: 'Request Data Deletion →',
            onAction: () => _openPolicy('/data-deletion'),
          ),
        ],
      ),
    );
  }
}

class _SafetyCard extends StatelessWidget {
  final String kicker;
  final String title;
  final String body;
  final String actionLabel;
  final VoidCallback onAction;

  const _SafetyCard({
    required this.kicker,
    required this.title,
    required this.body,
    required this.actionLabel,
    required this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              kicker,
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                letterSpacing: 1.1,
                color: AppColors.textSecondary,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              title,
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.textPrimary),
            ),
            const SizedBox(height: 6),
            Text(
              body,
              style: const TextStyle(fontSize: 13, color: AppColors.textSecondary, height: 1.4),
            ),
            const SizedBox(height: 10),
            TextButton(
              onPressed: onAction,
              style: TextButton.styleFrom(padding: EdgeInsets.zero),
              child: Text(actionLabel, style: const TextStyle(color: AppColors.accentBlue, fontWeight: FontWeight.w600)),
            ),
          ],
        ),
      ),
    );
  }
}
