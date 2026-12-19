import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../config/app_config.dart';
import '../../config/app_theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/profile_provider.dart';
import '../../services/api_client.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  Future<void> _openPolicy(String path) async {
    await launchUrl(Uri.parse('${AppConfig.productionWebOrigin}$path'), mode: LaunchMode.externalApplication);
  }

  Future<void> _confirmLogoutAll() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Log out of all devices?'),
        content: const Text('You will need to sign in again on all web and mobile sessions.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Log out all')),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    try {
      await ApiClient.instance.dio.post('sessions/logout-all');
      if (!mounted) return;
      await context.read<AuthProvider>().logout();
      if (mounted) Navigator.of(context).popUntil((r) => r.isFirst);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(ApiClient.extractErrorMessage(e))),
        );
      }
    }
  }

  Future<void> _confirmDeleteAccount() async {
    final passCtrl = TextEditingController();
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete your account?'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'This will permanently delete your profile, chat history, and all associated data. This action cannot be undone.',
              style: TextStyle(fontSize: 13),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: passCtrl,
              obscureText: true,
              decoration: const InputDecoration(hintText: 'Enter password (if applicable)'),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.danger),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Yes, delete my account'),
          ),
        ],
      ),
    );
    final password = passCtrl.text;
    passCtrl.dispose();
    if (confirmed != true || !mounted) return;

    final err = await context.read<AuthProvider>().deleteAccount(password: password);
    if (!mounted) return;
    if (err != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err)));
    } else {
      context.read<ProfileProvider>().clear();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Your account has been deleted.')),
      );
      Navigator.of(context).popUntil((r) => r.isFirst);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;

    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _SectionCard(
            header: 'ACCOUNT CREDENTIALS',
            children: [
              ListTile(
                title: const Text('Email Address', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                subtitle: Text(user?.email ?? 'Not set', style: const TextStyle(fontSize: 12)),
                trailing: Chip(
                  label: Text(user?.isVerified == true ? 'Verified' : 'Unverified', style: const TextStyle(fontSize: 11)),
                ),
              ),
              const Divider(height: 1),
              ListTile(
                title: const Text('Mobile Number', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                subtitle: Text(
                  user?.mobileNumber.isNotEmpty == true ? user!.mobileNumber : 'Add in Profile',
                  style: const TextStyle(fontSize: 12),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          _SectionCard(
            header: 'MATCHING & PRIVACY',
            children: [
              ListTile(
                leading: const Icon(Icons.tune),
                title: const Text('Match Preferences'),
                subtitle: const Text('Gender & call languages'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const MatchPreferencesScreen()),
                ),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.block, color: AppColors.danger),
                title: const Text('Blocked Users'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const BlockedUsersScreen()),
                ),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.flag_outlined),
                title: const Text('My Reports'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const MyReportsScreen()),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          _SectionCard(
            header: 'HELP & LEGAL',
            children: [
              ListTile(
                leading: const Icon(Icons.support_agent),
                title: const Text('Support Tickets'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const SupportTicketsScreen()),
                ),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.policy_outlined),
                title: const Text('Privacy Policy'),
                onTap: () => _openPolicy('/privacy'),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.description_outlined),
                title: const Text('Terms & Conditions'),
                onTap: () => _openPolicy('/terms'),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.shield_outlined),
                title: const Text('Child Safety & CSAE Policy'),
                onTap: () => _openPolicy('/child-safety'),
              ),
            ],
          ),
          const SizedBox(height: 14),
          _SectionCard(
            header: 'SESSIONS & ACCOUNT',
            children: [
              ListTile(
                leading: const Icon(Icons.devices_outlined),
                title: const Text('Log out of all devices'),
                onTap: _confirmLogoutAll,
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.logout),
                title: const Text('Sign Out'),
                onTap: () async {
                  await context.read<AuthProvider>().logout();
                  if (context.mounted) {
                    context.read<ProfileProvider>().clear();
                    Navigator.of(context).popUntil((r) => r.isFirst);
                  }
                },
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.delete_forever_outlined, color: AppColors.danger),
                title: const Text('Delete account', style: TextStyle(color: AppColors.danger, fontWeight: FontWeight.w600)),
                onTap: _confirmDeleteAccount,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _SectionCard extends StatelessWidget {
  final String header;
  final List<Widget> children;

  const _SectionCard({required this.header, required this.children});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 6, bottom: 6),
          child: Text(
            header,
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              letterSpacing: 1.1,
              color: AppColors.textSecondary,
            ),
          ),
        ),
        Card(child: Column(children: children)),
      ],
    );
  }
}

class MatchPreferencesScreen extends StatefulWidget {
  const MatchPreferencesScreen({super.key});

  @override
  State<MatchPreferencesScreen> createState() => _MatchPreferencesScreenState();
}

class _MatchPreferencesScreenState extends State<MatchPreferencesScreen> {
  late String _gender;
  late List<String> _languages;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final pref = context.read<ProfileProvider>().preference;
    _gender = pref.gender;
    _languages = List<String>.from(pref.languages);
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    final err = await context.read<ProfileProvider>().updatePreference({
      'gender': _gender,
      'languages': _languages.isEmpty ? ['English'] : _languages,
    });
    if (!mounted) return;
    setState(() => _saving = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(err ?? 'Match preferences saved')),
    );
    if (err == null) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Match Preferences')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Interested Gender', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  DropdownButtonFormField<String>(
                    initialValue: _gender,
                    items: const [
                      DropdownMenuItem(value: 'any', child: Text('Anyone')),
                      DropdownMenuItem(value: 'male', child: Text('Male')),
                      DropdownMenuItem(value: 'female', child: Text('Female')),
                      DropdownMenuItem(value: 'other', child: Text('Other')),
                    ],
                    onChanged: (v) {
                      if (v != null) setState(() => _gender = v);
                    },
                  ),
                  const SizedBox(height: 18),
                  const Text('Call Languages (multiple allowed)', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: AppConfig.supportedCallLanguages.map((lang) {
                      final selected = _languages.contains(lang);
                      return FilterChip(
                        label: Text(lang),
                        selected: selected,
                        onSelected: (val) {
                          setState(() {
                            if (val) {
                              if (_languages.length < 10) _languages.add(lang);
                            } else if (_languages.length > 1) {
                              _languages.remove(lang);
                            }
                          });
                        },
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 20),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: _saving ? null : _save,
                      child: Text(_saving ? 'Saving...' : 'Save Preferences'),
                    ),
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

class BlockedUsersScreen extends StatefulWidget {
  const BlockedUsersScreen({super.key});

  @override
  State<BlockedUsersScreen> createState() => _BlockedUsersScreenState();
}

class _BlockedUsersScreenState extends State<BlockedUsersScreen> {
  List<dynamic> _items = const [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await ApiClient.instance.dio.get('blocks/my-blocked');
      if (mounted) setState(() => _items = (res.data?['data'] as List?) ?? const []);
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _unblock(String userId) async {
    try {
      await ApiClient.instance.dio.delete('blocks/$userId');
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(ApiClient.extractErrorMessage(e))));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Blocked Users')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _items.isEmpty
              ? const Center(child: Text('No blocked accounts.'))
              : ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: _items.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 10),
                  itemBuilder: (ctx, i) {
                    final item = _items[i] as Map<String, dynamic>;
                    final blocked = item['blockedUser'] is Map<String, dynamic>
                        ? item['blockedUser'] as Map<String, dynamic>
                        : <String, dynamic>{};
                    final targetId = (blocked['_id'] ?? item['blockedUser'] ?? '').toString();
                    return Card(
                      child: ListTile(
                        title: Text((blocked['name'] ?? 'User').toString(), style: const TextStyle(fontWeight: FontWeight.w600)),
                        subtitle: Text('@${blocked['username'] ?? ''}'),
                        trailing: TextButton(
                          onPressed: targetId.isEmpty ? null : () => _unblock(targetId),
                          child: const Text('Unblock'),
                        ),
                      ),
                    );
                  },
                ),
    );
  }
}

class MyReportsScreen extends StatefulWidget {
  const MyReportsScreen({super.key});

  @override
  State<MyReportsScreen> createState() => _MyReportsScreenState();
}

class _MyReportsScreenState extends State<MyReportsScreen> {
  List<dynamic> _reports = const [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await ApiClient.instance.dio.get('reports/my-reports');
      if (mounted) setState(() => _reports = (res.data?['data'] as List?) ?? const []);
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('My Reports')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _reports.isEmpty
              ? const Center(child: Text('You have not submitted any reports.'))
              : ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: _reports.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 10),
                  itemBuilder: (_, i) {
                    final r = _reports[i] as Map<String, dynamic>;
                    return Card(
                      child: ListTile(
                        title: Text((r['reason'] ?? 'Report').toString(), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                        subtitle: Text((r['details'] ?? '').toString().isNotEmpty ? r['details'].toString() : 'Submitted for safety review'),
                        trailing: Chip(label: Text((r['status'] ?? 'pending').toString(), style: const TextStyle(fontSize: 11))),
                      ),
                    );
                  },
                ),
    );
  }
}

class SupportTicketsScreen extends StatefulWidget {
  const SupportTicketsScreen({super.key});

  @override
  State<SupportTicketsScreen> createState() => _SupportTicketsScreenState();
}

class _SupportTicketsScreenState extends State<SupportTicketsScreen> {
  List<dynamic> _tickets = const [];
  bool _loading = true;
  final _subjectCtrl = TextEditingController();
  final _messageCtrl = TextEditingController();
  String _category = 'other';

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _subjectCtrl.dispose();
    _messageCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final res = await ApiClient.instance.dio.get('support/my-tickets');
      if (mounted) setState(() => _tickets = (res.data?['data'] as List?) ?? const []);
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _submitTicket() async {
    if (_subjectCtrl.text.trim().isEmpty || _messageCtrl.text.trim().isEmpty) return;
    try {
      await ApiClient.instance.dio.post(
        'support/ticket',
        data: {
          'subject': _subjectCtrl.text.trim(),
          'message': _messageCtrl.text.trim(),
          'category': _category,
        },
      );
      _subjectCtrl.clear();
      _messageCtrl.clear();
      await _load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Support query sent')));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(ApiClient.extractErrorMessage(e))));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Help & Support')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('Submit a Query', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    initialValue: _category,
                    items: const [
                      DropdownMenuItem(value: 'account', child: Text('Account')),
                      DropdownMenuItem(value: 'bug', child: Text('Bug Report')),
                      DropdownMenuItem(value: 'safety', child: Text('Safety Concern')),
                      DropdownMenuItem(value: 'other', child: Text('Other')),
                    ],
                    onChanged: (v) {
                      if (v != null) setState(() => _category = v);
                    },
                  ),
                  const SizedBox(height: 10),
                  TextField(controller: _subjectCtrl, decoration: const InputDecoration(hintText: 'Subject')),
                  const SizedBox(height: 10),
                  TextField(
                    controller: _messageCtrl,
                    maxLines: 3,
                    decoration: const InputDecoration(hintText: 'Describe your question or issue...'),
                  ),
                  const SizedBox(height: 12),
                  ElevatedButton(onPressed: _submitTicket, child: const Text('Send Query')),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          const Text('Your Queries', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          if (_loading)
            const Center(child: Padding(padding: EdgeInsets.all(20), child: CircularProgressIndicator()))
          else if (_tickets.isEmpty)
            const Text('No queries submitted yet.', style: TextStyle(color: AppColors.textSecondary))
          else
            ..._tickets.map((raw) {
              final t = raw as Map<String, dynamic>;
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text((t['subject'] ?? '').toString(), style: const TextStyle(fontWeight: FontWeight.w700)),
                            ),
                            Chip(label: Text((t['status'] ?? 'open').toString(), style: const TextStyle(fontSize: 11))),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text((t['message'] ?? '').toString(), style: const TextStyle(fontSize: 13, color: AppColors.textSecondary)),
                        if ((t['adminReply'] ?? '').toString().isNotEmpty) ...[
                          const Divider(height: 16),
                          Text(
                            'Admin reply: ${t['adminReply']}',
                            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.emeraldText),
                          ),
                        ],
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
