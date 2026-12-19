import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../config/app_theme.dart';
import '../../models/models.dart';
import '../../providers/auth_provider.dart';
import '../../providers/profile_provider.dart';
import '../../services/api_client.dart';
import '../safety/safety_center_screen.dart';
import '../settings/settings_screen.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  bool _isEditing = false;
  bool _saving = false;
  bool _uploadingAvatar = false;

  final _nameCtrl = TextEditingController();
  final _mobileCtrl = TextEditingController();
  final _bioCtrl = TextEditingController();
  final _cityCtrl = TextEditingController();
  final _stateCtrl = TextEditingController();
  final _countryCtrl = TextEditingController();
  final _languagesCtrl = TextEditingController();
  final _whatsappCtrl = TextEditingController();
  final _facebookCtrl = TextEditingController();
  final _instagramCtrl = TextEditingController();
  final _xCtrl = TextEditingController();
  String _gender = 'male';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _loadProfile();
    });
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _mobileCtrl.dispose();
    _bioCtrl.dispose();
    _cityCtrl.dispose();
    _stateCtrl.dispose();
    _countryCtrl.dispose();
    _languagesCtrl.dispose();
    _whatsappCtrl.dispose();
    _facebookCtrl.dispose();
    _instagramCtrl.dispose();
    _xCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadProfile() async {
    final profileProv = context.read<ProfileProvider>();
    final authProv = context.read<AuthProvider>();
    await profileProv.loadAll();
    if (!mounted) return;
    _syncControllers(profileProv.profile, authProv.user);
    if (profileProv.profile != null) {
      authProv.syncUserFromProfile(
        name: profileProv.profile!.displayName,
        avatar: profileProv.profile!.avatar,
        mobileNumber: profileProv.profile!.mobileNumber,
      );
    }
  }

  void _syncControllers(UserProfile? prof, UserAccount? user) {
    _nameCtrl.text = prof?.displayName.isNotEmpty == true ? prof!.displayName : (user?.name ?? '');
    _mobileCtrl.text = prof?.mobileNumber.isNotEmpty == true ? prof!.mobileNumber : (user?.mobileNumber ?? '');
    _bioCtrl.text = prof?.bio ?? '';
    _cityCtrl.text = prof?.city ?? '';
    _stateCtrl.text = prof?.state ?? '';
    _countryCtrl.text = prof?.country.isNotEmpty == true ? prof!.country : 'India';
    _languagesCtrl.text = prof?.languages.join(', ') ?? 'English, Hindi';
    _gender = prof?.gender ?? user?.gender ?? 'other';
    _whatsappCtrl.text = prof?.socialLinks.whatsapp ?? '';
    _facebookCtrl.text = prof?.socialLinks.facebook ?? '';
    _instagramCtrl.text = prof?.socialLinks.instagram ?? '';
    _xCtrl.text = prof?.socialLinks.x ?? '';
  }

  String _normalizeMobile(String raw) {
    var cleaned = raw.trim().replaceAll(RegExp(r'[\s\-().]'), '');
    if (cleaned.startsWith('+91') && cleaned.length == 13) {
      cleaned = cleaned.substring(3);
    } else if (cleaned.startsWith('91') && cleaned.length == 12) {
      cleaned = cleaned.substring(2);
    } else if (cleaned.startsWith('0') && cleaned.length == 11) {
      cleaned = cleaned.substring(1);
    }
    return cleaned;
  }

  Future<void> _pickAndUploadAvatar() async {
    final picker = ImagePicker();
    final picked = await picker.pickImage(source: ImageSource.gallery, maxWidth: 800, imageQuality: 85);
    if (picked == null || !mounted) return;

    setState(() => _uploadingAvatar = true);
    try {
      final uploadedUrl = await ApiClient.instance.uploadMedia(picked.path);
      if (uploadedUrl == null || uploadedUrl.isEmpty) {
        throw Exception('Upload failed');
      }
      if (!mounted) return;
      final err = await context.read<ProfileProvider>().updateProfile({'avatar': uploadedUrl});
      if (!mounted) return;
      if (err != null) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err)));
      } else {
        context.read<AuthProvider>().syncUserFromProfile(avatar: uploadedUrl);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Profile photo updated')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(ApiClient.extractErrorMessage(e, fallback: 'Failed to upload photo'))),
        );
      }
    } finally {
      if (mounted) setState(() => _uploadingAvatar = false);
    }
  }

  Future<void> _saveProfile() async {
    final mobile = _normalizeMobile(_mobileCtrl.text);
    if (mobile.isNotEmpty && !RegExp(r'^[6-9]\d{9}$').hasMatch(mobile)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter a valid 10-digit mobile number (starting with 6-9).')),
      );
      return;
    }

    setState(() => _saving = true);
    final langs = _languagesCtrl.text
        .split(',')
        .map((s) => s.trim())
        .where((s) => s.isNotEmpty)
        .toList();

    final err = await context.read<ProfileProvider>().updateProfile({
      'displayName': _nameCtrl.text.trim(),
      'bio': _bioCtrl.text.trim(),
      'city': _cityCtrl.text.trim(),
      'state': _stateCtrl.text.trim(),
      'country': _countryCtrl.text.trim(),
      'gender': _gender,
      'languages': langs,
      'mobile_Number': mobile,
      'socialLinks': {
        'whatsapp': _whatsappCtrl.text.trim(),
        'facebook': _facebookCtrl.text.trim(),
        'instagram': _instagramCtrl.text.trim(),
        'x': _xCtrl.text.trim(),
      },
    });

    if (!mounted) return;
    setState(() => _saving = false);

    if (err != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err)));
    } else {
      context.read<AuthProvider>().syncUserFromProfile(
            name: _nameCtrl.text.trim(),
            mobileNumber: mobile,
          );
      setState(() => _isEditing = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profile saved')),
      );
    }
  }

  Future<void> _openSocial(String platform, String raw) async {
    final clean = raw.trim().replaceAll(RegExp(r'^@+'), '');
    if (clean.isEmpty) return;
    String url;
    if (clean.startsWith('http://') || clean.startsWith('https://')) {
      url = clean;
    } else if (platform == 'whatsapp') {
      final digits = clean.replaceAll(RegExp(r'[^\d]'), '');
      url = 'https://wa.me/$digits';
    } else if (platform == 'facebook') {
      url = 'https://facebook.com/$clean';
    } else if (platform == 'instagram') {
      url = 'https://instagram.com/$clean';
    } else {
      url = 'https://x.com/$clean';
    }
    await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final profProv = context.watch<ProfileProvider>();
    final user = auth.user;
    final prof = profProv.profile;

    final avatarUrl = (prof?.avatar.isNotEmpty == true) ? prof!.avatar : (user?.avatar ?? '');
    final displayName = (prof?.displayName.isNotEmpty == true) ? prof!.displayName : (user?.name ?? 'User');
    final mobileNumber = (prof?.mobileNumber.isNotEmpty == true)
        ? prof!.mobileNumber
        : (user?.mobileNumber ?? '');

    return RefreshIndicator(
      onRefresh: _loadProfile,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
        children: [
          Row(
            children: [
              const Expanded(
                child: Text(
                  'Profile',
                  style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700, color: AppColors.textPrimary),
                ),
              ),
              IconButton(
                tooltip: 'Safety Center',
                onPressed: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const SafetyCenterScreen()),
                ),
                icon: const Icon(Icons.shield_outlined),
              ),
              IconButton(
                tooltip: 'Settings',
                onPressed: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const SettingsScreen()),
                ),
                icon: const Icon(Icons.settings_outlined),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Header Card
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  Row(
                    children: [
                      Stack(
                        children: [
                          CircleAvatar(
                            radius: 38,
                            backgroundColor: AppColors.textPrimary,
                            backgroundImage: avatarUrl.isNotEmpty ? NetworkImage(avatarUrl) : null,
                            child: avatarUrl.isEmpty
                                ? Text(
                                    displayName.isNotEmpty ? displayName[0].toUpperCase() : 'U',
                                    style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w700, color: Colors.white),
                                  )
                                : null,
                          ),
                          Positioned(
                            right: 0,
                            bottom: 0,
                            child: GestureDetector(
                              onTap: _uploadingAvatar ? null : _pickAndUploadAvatar,
                              child: Container(
                                width: 28,
                                height: 28,
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  shape: BoxShape.circle,
                                  border: Border.all(color: AppColors.borderLight),
                                ),
                                child: _uploadingAvatar
                                    ? const Padding(
                                        padding: EdgeInsets.all(6),
                                        child: CircularProgressIndicator(strokeWidth: 2),
                                      )
                                    : const Icon(Icons.camera_alt_outlined, size: 15, color: AppColors.textPrimary),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              displayName,
                              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              '@${user?.username ?? ''} · ${user?.email ?? ''}',
                              style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                            ),
                            if (mobileNumber.isNotEmpty) ...[
                              const SizedBox(height: 2),
                              Text(
                                mobileNumber,
                                style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: _uploadingAvatar ? null : _pickAndUploadAvatar,
                          icon: const Icon(Icons.photo_library_outlined, size: 16),
                          label: Text(avatarUrl.isEmpty ? 'Upload photo' : 'Change photo'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: ElevatedButton(
                          onPressed: () {
                            _syncControllers(prof, user);
                            setState(() => _isEditing = !_isEditing);
                          },
                          child: Text(_isEditing ? 'Cancel Edit' : 'Edit Profile'),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),

          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: !_isEditing
                  ? Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Public Profile Details',
                          style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 14),
                        _InfoBox(label: 'BIO', value: prof?.bio.isNotEmpty == true ? prof!.bio : 'No bio added yet.'),
                        const SizedBox(height: 10),
                        _InfoBox(label: 'EMAIL ADDRESS', value: user?.email ?? 'Not set'),
                        const SizedBox(height: 10),
                        _InfoBox(
                          label: 'MOBILE NUMBER (UNIQUE)',
                          value: mobileNumber.isNotEmpty ? mobileNumber : 'Not added — tap Edit Profile to link',
                        ),
                        const SizedBox(height: 10),
                        _InfoBox(
                          label: 'LOCATION',
                          value: [prof?.city ?? '', prof?.state ?? '', prof?.country ?? '']
                              .where((e) => e.isNotEmpty)
                              .join(', '),
                        ),
                        const SizedBox(height: 10),
                        _InfoBox(
                          label: 'LANGUAGES SPOKEN',
                          value: prof?.languages.join(', ') ?? 'English',
                        ),
                        const SizedBox(height: 16),
                        const Text(
                          'SOCIAL MEDIA CONNECTIONS',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.1,
                            color: AppColors.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 10),
                        _SocialRow(
                          label: 'WhatsApp',
                          value: prof?.socialLinks.whatsapp ?? '',
                          onOpen: () => _openSocial('whatsapp', prof?.socialLinks.whatsapp ?? ''),
                        ),
                        _SocialRow(
                          label: 'Facebook',
                          value: prof?.socialLinks.facebook ?? '',
                          onOpen: () => _openSocial('facebook', prof?.socialLinks.facebook ?? ''),
                        ),
                        _SocialRow(
                          label: 'Instagram',
                          value: prof?.socialLinks.instagram ?? '',
                          onOpen: () => _openSocial('instagram', prof?.socialLinks.instagram ?? ''),
                        ),
                        _SocialRow(
                          label: 'X (Twitter)',
                          value: prof?.socialLinks.x ?? '',
                          onOpen: () => _openSocial('x', prof?.socialLinks.x ?? ''),
                        ),
                      ],
                    )
                  : Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Text(
                          'Edit Profile Details',
                          style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 14),
                        const Text('Display Name', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                        const SizedBox(height: 6),
                        TextField(controller: _nameCtrl, decoration: const InputDecoration(hintText: 'Your display name')),
                        const SizedBox(height: 12),
                        const Text('Mobile Number (10-digit unique)', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                        const SizedBox(height: 6),
                        TextField(
                          controller: _mobileCtrl,
                          keyboardType: TextInputType.phone,
                          maxLength: 14,
                          decoration: const InputDecoration(hintText: 'e.g. 9876543210', counterText: ''),
                        ),
                        const SizedBox(height: 12),
                        const Text('Bio', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                        const SizedBox(height: 6),
                        TextField(
                          controller: _bioCtrl,
                          maxLines: 3,
                          maxLength: 250,
                          decoration: const InputDecoration(hintText: 'About you...'),
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: TextField(
                                controller: _cityCtrl,
                                decoration: const InputDecoration(labelText: 'City'),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: TextField(
                                controller: _stateCtrl,
                                decoration: const InputDecoration(labelText: 'State'),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: TextField(
                                controller: _countryCtrl,
                                decoration: const InputDecoration(labelText: 'Country'),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: DropdownButtonFormField<String>(
                                initialValue: _gender,
                                items: const [
                                  DropdownMenuItem(value: 'male', child: Text('Male')),
                                  DropdownMenuItem(value: 'female', child: Text('Female')),
                                  DropdownMenuItem(value: 'other', child: Text('Other')),
                                ],
                                onChanged: (v) {
                                  if (v != null) setState(() => _gender = v);
                                },
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: _languagesCtrl,
                          decoration: const InputDecoration(labelText: 'Languages (comma separated)'),
                        ),
                        const SizedBox(height: 16),
                        const Text('Social Links', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                        const SizedBox(height: 8),
                        TextField(controller: _whatsappCtrl, decoration: const InputDecoration(labelText: 'WhatsApp (+91...)')),
                        const SizedBox(height: 10),
                        TextField(controller: _facebookCtrl, decoration: const InputDecoration(labelText: 'Facebook handle/URL')),
                        const SizedBox(height: 10),
                        TextField(controller: _instagramCtrl, decoration: const InputDecoration(labelText: 'Instagram @handle')),
                        const SizedBox(height: 10),
                        TextField(controller: _xCtrl, decoration: const InputDecoration(labelText: 'X (@handle)')),
                        const SizedBox(height: 18),
                        ElevatedButton(
                          onPressed: _saving ? null : _saveProfile,
                          child: Text(_saving ? 'Saving...' : 'Save Changes'),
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

class _InfoBox extends StatelessWidget {
  final String label;
  final String value;

  const _InfoBox({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.background,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.borderSubtle),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: const TextStyle(
              fontSize: 10.5,
              fontWeight: FontWeight.w700,
              letterSpacing: 1.1,
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            value.isNotEmpty ? value : 'Not set',
            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.textPrimary),
          ),
        ],
      ),
    );
  }
}

class _SocialRow extends StatelessWidget {
  final String label;
  final String value;
  final VoidCallback onOpen;

  const _SocialRow({required this.label, required this.value, required this.onOpen});

  @override
  Widget build(BuildContext context) {
    final connected = value.trim().isNotEmpty;
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: AppColors.background,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.borderSubtle),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                Text(
                  connected ? value : 'Not connected',
                  style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                ),
              ],
            ),
          ),
          if (connected)
            OutlinedButton(
              onPressed: onOpen,
              child: const Text('Open'),
            ),
        ],
      ),
    );
  }
}
