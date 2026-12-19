import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../config/app_config.dart';
import '../../config/app_theme.dart';
import '../../providers/auth_provider.dart';

int _calculateAge(DateTime dob) {
  final now = DateTime.now();
  int age = now.year - dob.year;
  if (now.month < dob.month || (now.month == dob.month && now.day < dob.day)) {
    age--;
  }
  return age;
}

String _formatIsoDate(DateTime d) {
  final m = d.month.toString().padLeft(2, '0');
  final day = d.day.toString().padLeft(2, '0');
  return '${d.year}-$m-$day';
}

Future<void> _openWebUrl(String path) async {
  final uri = Uri.parse('${AppConfig.productionWebOrigin}$path');
  await launchUrl(uri, mode: LaunchMode.externalApplication);
}

class _OrDivider extends StatelessWidget {
  const _OrDivider();

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(child: Divider(color: AppColors.borderLight, height: 1)),
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: 12),
          child: Text(
            'OR',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              letterSpacing: 1.0,
              color: AppColors.textSecondary,
            ),
          ),
        ),
        Expanded(child: Divider(color: AppColors.borderLight, height: 1)),
      ],
    );
  }
}

class _GoogleAuthButton extends StatelessWidget {
  final String label;
  final bool busy;
  final VoidCallback onPressed;

  const _GoogleAuthButton({
    required this.label,
    required this.busy,
    required this.onPressed,
  });

  @override
  Widget build(BuildContext context) {
    return OutlinedButton(
      onPressed: busy ? null : onPressed,
      style: OutlinedButton.styleFrom(
        backgroundColor: Colors.white,
        foregroundColor: AppColors.textPrimary,
        minimumSize: const Size.fromHeight(48),
        side: const BorderSide(color: AppColors.borderLight, width: 1.2),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          CustomPaint(
            size: const Size(18, 18),
            painter: _GoogleLogoPainter(),
          ),
          const SizedBox(width: 10),
          Text(
            busy ? 'Please wait...' : label,
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w600,
              color: AppColors.textPrimary,
            ),
          ),
        ],
      ),
    );
  }
}

class _GoogleLogoPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = size.width * 0.39;
    final stroke = size.width * 0.21;
    final rect = Rect.fromCircle(center: center, radius: radius);

    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.butt;

    // Red top arc
    paint.color = const Color(0xFFEA4335);
    canvas.drawArc(rect, -math.pi * 0.85, math.pi * 0.62, false, paint);

    // Yellow left arc
    paint.color = const Color(0xFFFBBC05);
    canvas.drawArc(rect, math.pi * 0.78, math.pi * 0.39, false, paint);

    // Green bottom arc
    paint.color = const Color(0xFF34A853);
    canvas.drawArc(rect, math.pi * 0.16, math.pi * 0.63, false, paint);

    // Blue right arc
    paint.color = const Color(0xFF4285F4);
    canvas.drawArc(rect, -math.pi * 0.02, math.pi * 0.22, false, paint);

    // Blue horizontal crossbar
    final barPaint = Paint()
      ..color = const Color(0xFF4285F4)
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.butt;
    canvas.drawLine(
      Offset(center.dx, center.dy + stroke * 0.02),
      Offset(center.dx + radius + stroke * 0.45, center.dy + stroke * 0.02),
      barPaint,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _identifierController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscure = true;

  @override
  void dispose() {
    _identifierController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final identifier = _identifierController.text.trim();
    final password = _passwordController.text;
    if (identifier.isEmpty || password.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter your email/username/mobile and password.')),
      );
      return;
    }

    final auth = context.read<AuthProvider>();
    final ok = await auth.login(identifier: identifier, password: password);
    if (!ok && mounted && auth.error != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(auth.error!)),
      );
    }
  }

  Future<void> _handleGoogleSignIn() async {
    final auth = context.read<AuthProvider>();
    final ok = await auth.signInWithGoogle();
    if (!ok && mounted && auth.error != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(auth.error!)),
      );
    }
  }

  Future<void> _openForgotPassword() async {
    final typed = _identifierController.text.trim();
    final initialEmail = typed.contains('@') ? typed : '';
    final resetEmail = await Navigator.of(context).push<String>(
      MaterialPageRoute(
        builder: (_) => ForgotPasswordScreen(initialEmail: initialEmail),
      ),
    );
    if (resetEmail != null && resetEmail.isNotEmpty && mounted) {
      _identifierController.text = resetEmail;
      _passwordController.clear();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Password reset complete. Sign in with your new password.'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(26),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(12),
                            child: Image.asset(
                              'assets/images/wizz_me_logo.png',
                              width: 36,
                              height: 36,
                              fit: BoxFit.cover,
                            ),
                          ),
                          const SizedBox(width: 10),
                          const Text(
                            'Wizz-Me',
                            style: TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.5,
                              color: AppColors.textPrimary,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      const Text(
                        'Chat • Connect • Belong',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: AppColors.accentBlue,
                        ),
                      ),
                      const SizedBox(height: 14),
                      const Text(
                        'Sign In',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 26,
                          fontWeight: FontWeight.w700,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 4),
                      const Text(
                        'TO ACCESS YOUR ACCOUNT',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 1.4,
                          color: AppColors.textSecondary,
                        ),
                      ),
                      const SizedBox(height: 24),
                      const Text(
                        'Email, Username or Mobile Number',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.textPrimary),
                      ),
                      const SizedBox(height: 6),
                      TextField(
                        controller: _identifierController,
                        keyboardType: TextInputType.emailAddress,
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          hintText: 'Enter email, username or mobile number',
                        ),
                      ),
                      const SizedBox(height: 16),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text(
                            'Password',
                            style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.textPrimary),
                          ),
                          GestureDetector(
                            onTap: _openForgotPassword,
                            child: const Text(
                              'Forgot password?',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: AppColors.textSecondary,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      TextField(
                        controller: _passwordController,
                        obscureText: _obscure,
                        textInputAction: TextInputAction.done,
                        onSubmitted: (_) => _submit(),
                        decoration: InputDecoration(
                          hintText: 'Enter password',
                          suffixIcon: TextButton(
                            onPressed: () => setState(() => _obscure = !_obscure),
                            child: Text(
                              _obscure ? 'Show' : 'Hide',
                              style: const TextStyle(color: AppColors.textSecondary, fontWeight: FontWeight.w600),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 22),
                      ElevatedButton(
                        onPressed: auth.isBusy ? null : _submit,
                        child: Text(auth.isBusy ? 'Signing in...' : 'Continue'),
                      ),
                      const SizedBox(height: 16),
                      const _OrDivider(),
                      const SizedBox(height: 16),
                      _GoogleAuthButton(
                        label: 'Continue with Google',
                        busy: auth.isBusy,
                        onPressed: _handleGoogleSignIn,
                      ),
                      const SizedBox(height: 18),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Text(
                            "Don't have an account? ",
                            style: TextStyle(fontSize: 13, color: AppColors.textSecondary),
                          ),
                          GestureDetector(
                            onTap: () {
                              Navigator.of(context).push(
                                MaterialPageRoute(builder: (_) => const RegisterScreen()),
                              );
                            },
                            child: const Text(
                              'Create one now',
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                                color: AppColors.textPrimary,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _nameController = TextEditingController();
  final _usernameController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  DateTime? _dob;
  String _gender = 'male';
  bool _ageConsentAccepted = false;
  bool _obscure = true;
  String? _validationError;

  @override
  void dispose() {
    _nameController.dispose();
    _usernameController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _pickDob() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _dob ?? DateTime(now.year - 20, now.month, now.day),
      firstDate: DateTime(1920),
      lastDate: now,
    );
    if (picked != null) {
      setState(() {
        _dob = picked;
        _validationError = null;
      });
    }
  }

  Future<void> _submit() async {
    setState(() => _validationError = null);

    if (_dob == null) {
      setState(() => _validationError = 'Please enter your date of birth.');
      return;
    }
    if (_calculateAge(_dob!) < 18) {
      setState(() => _validationError = 'You must be at least 18 years old to use Wizz-Me.');
      return;
    }
    if (!_ageConsentAccepted) {
      setState(() => _validationError = 'You must accept the Terms & Privacy Policy to continue.');
      return;
    }

    if (_nameController.text.trim().length < 3 ||
        _usernameController.text.trim().length < 3 ||
        !_emailController.text.trim().contains('@') ||
        _passwordController.text.length < 6) {
      setState(() => _validationError = 'Please complete all fields (password min 6 characters).');
      return;
    }

    final auth = context.read<AuthProvider>();
    final ok = await auth.register(
      name: _nameController.text,
      username: _usernameController.text,
      email: _emailController.text,
      dob: _formatIsoDate(_dob!),
      gender: _gender,
      password: _passwordController.text,
      ageConsentAccepted: true,
    );

    if (!mounted) return;
    if (ok) {
      Navigator.of(context).popUntil((route) => route.isFirst);
    } else if (auth.error != null) {
      setState(() => _validationError = auth.error);
    }
  }

  Future<void> _handleGoogleSignUp() async {
    setState(() => _validationError = null);
    final auth = context.read<AuthProvider>();
    final ok = await auth.signInWithGoogle();
    if (!mounted) return;
    if (ok) {
      Navigator.of(context).popUntil((route) => route.isFirst);
    } else if (auth.error != null) {
      setState(() => _validationError = auth.error);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Create Account')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text(
                    'Join Wizz-Me (18+)',
                    style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: AppColors.textPrimary),
                  ),
                  const SizedBox(height: 14),
                  _GoogleAuthButton(
                    label: 'Sign up with Google',
                    busy: auth.isBusy,
                    onPressed: _handleGoogleSignUp,
                  ),
                  const SizedBox(height: 14),
                  const _OrDivider(),
                  const SizedBox(height: 16),
                  const Text('Full Name', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 6),
                  TextField(
                    controller: _nameController,
                    textInputAction: TextInputAction.next,
                    decoration: const InputDecoration(hintText: 'Full Name'),
                  ),
                  const SizedBox(height: 14),
                  const Text('Username', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 6),
                  TextField(
                    controller: _usernameController,
                    textInputAction: TextInputAction.next,
                    decoration: const InputDecoration(hintText: 'Unique username'),
                  ),
                  const SizedBox(height: 14),
                  const Text('Email Address', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 6),
                  TextField(
                    controller: _emailController,
                    keyboardType: TextInputType.emailAddress,
                    textInputAction: TextInputAction.next,
                    decoration: const InputDecoration(hintText: 'you@example.com'),
                  ),
                  const SizedBox(height: 14),
                  const Text('Date of Birth', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 6),
                  InkWell(
                    onTap: _pickDob,
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                      decoration: BoxDecoration(
                        color: AppColors.surfaceMuted,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: AppColors.borderLight),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            _dob != null ? _formatIsoDate(_dob!) : 'Select date of birth (18+ required)',
                            style: TextStyle(
                              fontSize: 14,
                              color: _dob != null ? AppColors.textPrimary : AppColors.textSecondary,
                            ),
                          ),
                          const Icon(Icons.calendar_today_outlined, size: 18, color: AppColors.textSecondary),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  const Text('Gender', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 6),
                  DropdownButtonFormField<String>(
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
                  const SizedBox(height: 14),
                  const Text('Password', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 6),
                  TextField(
                    controller: _passwordController,
                    obscureText: _obscure,
                    decoration: InputDecoration(
                      hintText: 'Minimum 6 characters',
                      suffixIcon: TextButton(
                        onPressed: () => setState(() => _obscure = !_obscure),
                        child: Text(_obscure ? 'Show' : 'Hide'),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  CheckboxListTile(
                    value: _ageConsentAccepted,
                    contentPadding: EdgeInsets.zero,
                    controlAffinity: ListTileControlAffinity.leading,
                    activeColor: AppColors.textPrimary,
                    onChanged: (val) => setState(() => _ageConsentAccepted = val == true),
                    title: const Text(
                      'I confirm I am 18 years or older and I accept the Terms & Conditions and Privacy Policy.',
                      style: TextStyle(fontSize: 12, color: AppColors.textPrimary),
                    ),
                  ),
                  Wrap(
                    spacing: 14,
                    children: [
                      TextButton(
                        onPressed: () => _openWebUrl('/terms'),
                        child: const Text('Terms & Conditions'),
                      ),
                      TextButton(
                        onPressed: () => _openWebUrl('/privacy'),
                        child: const Text('Privacy Policy'),
                      ),
                      TextButton(
                        onPressed: () => _openWebUrl('/child-safety'),
                        child: const Text('CSAE Safety Policy'),
                      ),
                    ],
                  ),
                  if (_validationError != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      _validationError!,
                      style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.danger),
                    ),
                  ],
                  const SizedBox(height: 14),
                  ElevatedButton(
                    onPressed: auth.isBusy ? null : _submit,
                    child: Text(auth.isBusy ? 'Creating account...' : 'Create Account'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class OtpVerificationScreen extends StatefulWidget {
  const OtpVerificationScreen({super.key});

  @override
  State<OtpVerificationScreen> createState() => _OtpVerificationScreenState();
}

class _OtpVerificationScreenState extends State<OtpVerificationScreen> {
  final _otpController = TextEditingController();
  bool _resending = false;

  @override
  void dispose() {
    _otpController.dispose();
    super.dispose();
  }

  Future<void> _verify() async {
    final otp = _otpController.text.trim();
    if (otp.length != 6) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter the 6-digit verification code.')),
      );
      return;
    }
    final auth = context.read<AuthProvider>();
    final ok = await auth.verifyEmailOtp(otp);
    if (!ok && mounted && auth.error != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(auth.error!)));
    }
  }

  Future<void> _resend() async {
    setState(() => _resending = true);
    final err = await context.read<AuthProvider>().resendOtp();
    if (!mounted) return;
    setState(() => _resending = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(err ?? 'Verification code sent to your email.')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Icon(Icons.mark_email_read_outlined, size: 44, color: AppColors.accentBlue),
                    const SizedBox(height: 12),
                    const Text(
                      'Verify Your Email',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Enter the 6-digit OTP sent to ${auth.user?.email ?? 'your email'}.',
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 13, color: AppColors.textSecondary),
                    ),
                    const SizedBox(height: 20),
                    TextField(
                      controller: _otpController,
                      maxLength: 6,
                      keyboardType: TextInputType.number,
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 22, letterSpacing: 8, fontWeight: FontWeight.w700),
                      decoration: const InputDecoration(hintText: '000000', counterText: ''),
                    ),
                    const SizedBox(height: 16),
                    ElevatedButton(
                      onPressed: auth.isBusy ? null : _verify,
                      child: Text(auth.isBusy ? 'Verifying...' : 'Verify Email'),
                    ),
                    const SizedBox(height: 10),
                    TextButton(
                      onPressed: _resending ? null : _resend,
                      child: Text(_resending ? 'Sending...' : 'Resend OTP'),
                    ),
                    TextButton(
                      onPressed: () => auth.logout(),
                      child: const Text('Sign out', style: TextStyle(color: AppColors.textSecondary)),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class AgeConsentScreen extends StatefulWidget {
  const AgeConsentScreen({super.key});

  @override
  State<AgeConsentScreen> createState() => _AgeConsentScreenState();
}

class _AgeConsentScreenState extends State<AgeConsentScreen> {
  DateTime? _dob;
  bool _accepted = false;
  String? _error;

  Future<void> _pickDob() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _dob ?? DateTime(now.year - 20, now.month, now.day),
      firstDate: DateTime(1920),
      lastDate: now,
    );
    if (picked != null) setState(() => _dob = picked);
  }

  Future<void> _submit() async {
    if (_dob == null) {
      setState(() => _error = 'Please enter your date of birth.');
      return;
    }
    if (_calculateAge(_dob!) < 18) {
      setState(() => _error = 'You must be at least 18 years old to use Wizz-Me.');
      return;
    }
    if (!_accepted) {
      setState(() => _error = 'You must accept the Terms & Privacy Policy to continue.');
      return;
    }
    final auth = context.read<AuthProvider>();
    final ok = await auth.completeAgeConsent(dob: _formatIsoDate(_dob!));
    if (!ok && mounted) {
      setState(() => _error = auth.error);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'Before you continue',
                      style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'We need to confirm your age to use Wizz-Me.',
                      style: TextStyle(fontSize: 14, color: AppColors.textSecondary),
                    ),
                    const SizedBox(height: 18),
                    const Text('Date of Birth', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 6),
                    InkWell(
                      onTap: _pickDob,
                      borderRadius: BorderRadius.circular(14),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                        decoration: BoxDecoration(
                          color: AppColors.surfaceMuted,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: AppColors.borderLight),
                        ),
                        child: Text(_dob != null ? _formatIsoDate(_dob!) : 'Select date of birth'),
                      ),
                    ),
                    const SizedBox(height: 12),
                    CheckboxListTile(
                      value: _accepted,
                      contentPadding: EdgeInsets.zero,
                      controlAffinity: ListTileControlAffinity.leading,
                      onChanged: (v) => setState(() => _accepted = v == true),
                      title: const Text(
                        'I confirm I am 18 years or older and I accept the Terms & Conditions and Privacy Policy.',
                        style: TextStyle(fontSize: 12),
                      ),
                    ),
                    if (_error != null) ...[
                      const SizedBox(height: 8),
                      Text(_error!, style: const TextStyle(color: AppColors.danger, fontSize: 13)),
                    ],
                    const SizedBox(height: 16),
                    ElevatedButton(
                      onPressed: auth.isBusy ? null : _submit,
                      child: Text(auth.isBusy ? 'Saving...' : 'Continue'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}


class ForgotPasswordScreen extends StatefulWidget {
  final String initialEmail;

  const ForgotPasswordScreen({super.key, this.initialEmail = ''});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _emailController = TextEditingController();
  final _otpController = TextEditingController();
  final _newPasswordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();

  int _step = 0; // 0 = email, 1 = verify OTP, 2 = new password
  String? _devOtp;
  String? _resetToken;
  String? _error;
  bool _obscureNew = true;
  bool _obscureConfirm = true;
  int _resendSeconds = 0;
  Timer? _resendTimer;

  @override
  void initState() {
    super.initState();
    _emailController.text = widget.initialEmail;
  }

  @override
  void dispose() {
    _resendTimer?.cancel();
    _emailController.dispose();
    _otpController.dispose();
    _newPasswordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  void _startResendCooldown() {
    _resendTimer?.cancel();
    setState(() => _resendSeconds = 60);
    _resendTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted || _resendSeconds <= 1) {
        timer.cancel();
        if (mounted) setState(() => _resendSeconds = 0);
      } else {
        setState(() => _resendSeconds--);
      }
    });
  }

  Future<void> _sendOtp() async {
    final email = _emailController.text.trim().toLowerCase();
    if (email.isEmpty || !email.contains('@') || !email.contains('.')) {
      setState(() => _error = 'Please enter a valid email address.');
      return;
    }

    setState(() => _error = null);
    final auth = context.read<AuthProvider>();
    final result = await auth.requestPasswordReset(email);
    if (!mounted) return;

    if (result.ok) {
      setState(() {
        _emailController.text = email;
        _devOtp = result.devOtp;
        _step = 1;
      });
      _startResendCooldown();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(result.message ?? '6-digit verification code sent to $email.'),
        ),
      );
    } else {
      setState(() => _error = result.message ?? 'Failed to send OTP.');
    }
  }

  Future<void> _verifyOtp() async {
    final otp = _otpController.text.trim();
    if (otp.length != 6 || int.tryParse(otp) == null) {
      setState(() => _error = 'Please enter the 6-digit numeric OTP sent to your email.');
      return;
    }

    setState(() => _error = null);
    final auth = context.read<AuthProvider>();
    final token = await auth.verifyPasswordResetOtp(
      email: _emailController.text.trim().toLowerCase(),
      otp: otp,
    );
    if (!mounted) return;

    if (token != null) {
      setState(() {
        _resetToken = token;
        _step = 2;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('OTP verified. Set your new password.')),
      );
    } else {
      setState(() => _error = auth.error ?? 'Invalid or expired OTP.');
    }
  }

  Future<void> _submitReset() async {
    final newPass = _newPasswordController.text;
    final confirmPass = _confirmPasswordController.text;

    if (newPass.length < 6) {
      setState(() => _error = 'Password must be at least 6 characters.');
      return;
    }
    if (newPass != confirmPass) {
      setState(() => _error = 'Passwords do not match.');
      return;
    }
    if (_resetToken == null) {
      setState(() => _error = 'Reset session expired. Please verify your OTP again.');
      return;
    }

    setState(() => _error = null);
    final auth = context.read<AuthProvider>();
    final ok = await auth.resetPassword(
      resetToken: _resetToken!,
      newPassword: newPass,
      confirmPassword: confirmPass,
    );
    if (!mounted) return;

    if (ok) {
      Navigator.of(context).pop(_emailController.text.trim().toLowerCase());
    } else {
      setState(() => _error = auth.error ?? 'Could not reset password.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Reset Password')),
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Icon(
                        _step == 0
                            ? Icons.lock_reset_rounded
                            : _step == 1
                                ? Icons.mark_email_read_outlined
                                : Icons.verified_user_outlined,
                        size: 46,
                        color: AppColors.textPrimary,
                      ),
                      const SizedBox(height: 12),
                      Text(
                        _step == 0
                            ? 'Forgot Password'
                            : _step == 1
                                ? 'Verify Email OTP'
                                : 'Set New Password',
                        textAlign: TextAlign.center,
                        style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        _step == 0
                            ? 'Enter your registered email address to receive a 6-digit password reset OTP.'
                            : _step == 1
                                ? 'Enter the 6-digit code sent to ${_emailController.text.trim().toLowerCase()}.'
                                : 'Your email is verified. Create a new password and sign in.',
                        textAlign: TextAlign.center,
                        style: const TextStyle(fontSize: 13, color: AppColors.textSecondary),
                      ),
                      const SizedBox(height: 20),
                      if (_step == 0) ...[
                        const Text('Email Address', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                        const SizedBox(height: 6),
                        TextField(
                          controller: _emailController,
                          keyboardType: TextInputType.emailAddress,
                          textInputAction: TextInputAction.done,
                          onSubmitted: (_) => _sendOtp(),
                          decoration: const InputDecoration(hintText: 'you@example.com'),
                        ),
                        const SizedBox(height: 18),
                        ElevatedButton(
                          onPressed: auth.isBusy ? null : _sendOtp,
                          child: Text(auth.isBusy ? 'Sending OTP...' : 'Send Verification OTP'),
                        ),
                      ],
                      if (_step == 1) ...[
                        if (_devOtp != null && _devOtp!.isNotEmpty) ...[
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                            margin: const EdgeInsets.only(bottom: 14),
                            decoration: BoxDecoration(
                              color: AppColors.surfaceMuted,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: AppColors.borderLight),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  'Dev OTP: $_devOtp',
                                  style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                                ),
                                TextButton(
                                  onPressed: () => setState(() => _otpController.text = _devOtp!),
                                  child: const Text('Fill OTP'),
                                ),
                              ],
                            ),
                          ),
                        ],
                        TextField(
                          controller: _otpController,
                          keyboardType: TextInputType.number,
                          maxLength: 6,
                          textAlign: TextAlign.center,
                          style: const TextStyle(fontSize: 22, letterSpacing: 8, fontWeight: FontWeight.w700),
                          decoration: const InputDecoration(hintText: '••••••', counterText: ''),
                        ),
                        const SizedBox(height: 16),
                        ElevatedButton(
                          onPressed: auth.isBusy ? null : _verifyOtp,
                          child: Text(auth.isBusy ? 'Verifying...' : 'Verify OTP & Continue'),
                        ),
                        const SizedBox(height: 8),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            TextButton(
                              onPressed: auth.isBusy
                                  ? null
                                  : () => setState(() {
                                        _step = 0;
                                        _error = null;
                                      }),
                              child: const Text('Change email'),
                            ),
                            TextButton(
                              onPressed: (auth.isBusy || _resendSeconds > 0) ? null : _sendOtp,
                              child: Text(
                                _resendSeconds > 0 ? 'Resend in ${_resendSeconds}s' : 'Resend OTP',
                              ),
                            ),
                          ],
                        ),
                      ],
                      if (_step == 2) ...[
                        const Text('New Password', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                        const SizedBox(height: 6),
                        TextField(
                          controller: _newPasswordController,
                          obscureText: _obscureNew,
                          textInputAction: TextInputAction.next,
                          decoration: InputDecoration(
                            hintText: 'Minimum 6 characters',
                            suffixIcon: TextButton(
                              onPressed: () => setState(() => _obscureNew = !_obscureNew),
                              child: Text(
                                _obscureNew ? 'Show' : 'Hide',
                                style: const TextStyle(color: AppColors.textSecondary, fontWeight: FontWeight.w600),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 14),
                        const Text('Confirm New Password', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                        const SizedBox(height: 6),
                        TextField(
                          controller: _confirmPasswordController,
                          obscureText: _obscureConfirm,
                          textInputAction: TextInputAction.done,
                          onSubmitted: (_) => _submitReset(),
                          decoration: InputDecoration(
                            hintText: 'Re-enter new password',
                            suffixIcon: TextButton(
                              onPressed: () => setState(() => _obscureConfirm = !_obscureConfirm),
                              child: Text(
                                _obscureConfirm ? 'Show' : 'Hide',
                                style: const TextStyle(color: AppColors.textSecondary, fontWeight: FontWeight.w600),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 18),
                        ElevatedButton(
                          onPressed: auth.isBusy ? null : _submitReset,
                          child: Text(auth.isBusy ? 'Updating Password...' : 'Reset Password & Login'),
                        ),
                      ],
                      if (_error != null) ...[
                        const SizedBox(height: 12),
                        Text(
                          _error!,
                          textAlign: TextAlign.center,
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.danger),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
