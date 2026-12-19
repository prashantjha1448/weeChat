import 'package:flutter/foundation.dart';
import 'package:google_sign_in/google_sign_in.dart';
import '../config/app_config.dart';
import '../models/models.dart';
import '../services/api_client.dart';
import '../services/socket_service.dart';

class AuthProvider extends ChangeNotifier {
  UserAccount? _user;
  bool _initializing = true;
  bool _busy = false;
  bool _googleInitialized = false;
  String? _error;

  UserAccount? get user => _user;
  bool get isAuthenticated => _user != null;
  bool get isInitializing => _initializing;
  bool get isBusy => _busy;
  String? get error => _error;

  Future<void> bootstrapSession() async {
    _initializing = true;
    notifyListeners();
    try {
      await ApiClient.instance.init();
      final res = await ApiClient.instance.dio.get('auth/get-me');
      final payload = res.data?['data'];
      if (payload is Map<String, dynamic>) {
        _user = UserAccount.fromJson(payload);
        await SocketService.instance.connect();
      } else {
        _user = null;
      }
    } catch (_) {
      _user = null;
    } finally {
      _initializing = false;
      notifyListeners();
    }
  }

  Future<bool> login({required String identifier, required String password}) async {
    _busy = true;
    _error = null;
    notifyListeners();

    try {
      final res = await ApiClient.instance.dio.post(
        'auth/login',
        data: {
          'usernameOrEmail': identifier.trim(),
          'password': password,
        },
      );
      final userMap = res.data?['data']?['user'];
      if (userMap is Map<String, dynamic>) {
        _user = UserAccount.fromJson(userMap);
        await SocketService.instance.connect();
        return true;
      }
      _error = 'Unexpected server response';
      return false;
    } catch (e) {
      _error = ApiClient.extractErrorMessage(e, fallback: 'Login failed');
      return false;
    } finally {
      _busy = false;
      notifyListeners();
    }
  }

  Future<bool> register({
    required String name,
    required String username,
    required String email,
    required String dob,
    required String gender,
    required String password,
    required bool ageConsentAccepted,
  }) async {
    _busy = true;
    _error = null;
    notifyListeners();

    try {
      final res = await ApiClient.instance.dio.post(
        'auth/register',
        data: {
          'name': name.trim(),
          'username': username.trim(),
          'email': email.trim(),
          'dob': dob,
          'gender': gender,
          'password': password,
          'ageConsentAccepted': ageConsentAccepted,
        },
      );
      final userMap = res.data?['data']?['user'];
      if (userMap is Map<String, dynamic>) {
        _user = UserAccount.fromJson(userMap);
        await SocketService.instance.connect();
        return true;
      }
      _error = 'Unexpected registration response';
      return false;
    } catch (e) {
      _error = ApiClient.extractErrorMessage(e, fallback: 'Registration failed');
      return false;
    } finally {
      _busy = false;
      notifyListeners();
    }
  }

  Future<bool> verifyEmailOtp(String otp) async {
    _busy = true;
    _error = null;
    notifyListeners();

    try {
      final res = await ApiClient.instance.dio.post(
        'auth/verify-email',
        data: {'otp': otp.trim()},
      );
      final userMap = res.data?['data']?['user'];
      if (userMap is Map<String, dynamic>) {
        _user = UserAccount.fromJson(userMap);
      } else if (_user != null) {
        _user = _user!.copyWith(isVerified: true);
      }
      return true;
    } catch (e) {
      _error = ApiClient.extractErrorMessage(e, fallback: 'Invalid or expired OTP');
      return false;
    } finally {
      _busy = false;
      notifyListeners();
    }
  }

  Future<String?> resendOtp() async {
    try {
      await ApiClient.instance.dio.post(
        'auth/resend-otp',
        data: {'type': 'email_verify'},
      );
      return null;
    } catch (e) {
      return ApiClient.extractErrorMessage(e, fallback: 'Failed to resend OTP');
    }
  }

  Future<({bool ok, String? devOtp, String? message})> requestPasswordReset(String email) async {
    _busy = true;
    _error = null;
    notifyListeners();
    try {
      final res = await ApiClient.instance.dio.post(
        'auth/forgot-password',
        data: {'email': email.trim().toLowerCase()},
      );
      final data = res.data?['data'];
      final devOtp = data is Map<String, dynamic> ? data['devOtp']?.toString() : null;
      final message = res.data?['message']?.toString();
      return (ok: true, devOtp: devOtp, message: message);
    } catch (e) {
      _error = ApiClient.extractErrorMessage(e, fallback: 'Failed to send reset OTP');
      return (ok: false, devOtp: null, message: _error);
    } finally {
      _busy = false;
      notifyListeners();
    }
  }

  Future<String?> verifyPasswordResetOtp({required String email, required String otp}) async {
    _busy = true;
    _error = null;
    notifyListeners();
    try {
      final res = await ApiClient.instance.dio.post(
        'auth/verify-reset-otp',
        data: {
          'email': email.trim().toLowerCase(),
          'otp': otp.trim(),
        },
      );
      final resetToken = res.data?['data']?['resetToken']?.toString();
      if (resetToken == null || resetToken.isEmpty) {
        _error = 'Invalid server response while verifying OTP';
        return null;
      }
      return resetToken;
    } catch (e) {
      _error = ApiClient.extractErrorMessage(e, fallback: 'Invalid or expired OTP');
      return null;
    } finally {
      _busy = false;
      notifyListeners();
    }
  }

  Future<bool> resetPassword({
    required String resetToken,
    required String newPassword,
    required String confirmPassword,
  }) async {
    _busy = true;
    _error = null;
    notifyListeners();
    try {
      await ApiClient.instance.dio.post(
        'auth/reset-password',
        data: {
          'resetToken': resetToken,
          'newPassword': newPassword,
          'confirmPassword': confirmPassword,
        },
      );
      SocketService.instance.disconnect();
      await ApiClient.instance.clearCookies();
      _user = null;
      return true;
    } catch (e) {
      _error = ApiClient.extractErrorMessage(e, fallback: 'Failed to reset password');
      return false;
    } finally {
      _busy = false;
      notifyListeners();
    }
  }

  Future<bool> completeAgeConsent({required String dob}) async {
    _busy = true;
    _error = null;
    notifyListeners();
    try {
      final res = await ApiClient.instance.dio.post(
        'auth/age-consent',
        data: {'dob': dob, 'ageConsentAccepted': true},
      );
      final userMap = res.data?['data']?['user'];
      if (userMap is Map<String, dynamic>) {
        _user = UserAccount.fromJson(userMap);
      }
      return true;
    } catch (e) {
      _error = ApiClient.extractErrorMessage(e, fallback: 'Could not verify age');
      return false;
    } finally {
      _busy = false;
      notifyListeners();
    }
  }

  void syncUserFromProfile({String? name, String? avatar, String? mobileNumber}) {
    if (_user == null) return;
    _user = _user!.copyWith(
      name: (name != null && name.isNotEmpty) ? name : null,
      avatar: avatar,
      mobileNumber: mobileNumber,
    );
    notifyListeners();
  }

  Future<void> _ensureGoogleInitialized() async {
    if (_googleInitialized) return;
    await GoogleSignIn.instance.initialize(
      serverClientId: AppConfig.googleWebClientId,
    );
    _googleInitialized = true;
  }

  Future<bool> signInWithGoogle() async {
    _busy = true;
    _error = null;
    notifyListeners();

    try {
      await _ensureGoogleInitialized();
      if (!GoogleSignIn.instance.supportsAuthenticate()) {
        _error = 'Google Sign-In is not supported on this device.';
        return false;
      }

      final GoogleSignInAccount account = await GoogleSignIn.instance.authenticate(
        scopeHint: const ['email', 'profile'],
      );
      final String? idToken = account.authentication.idToken;
      String? accessToken;
      if (idToken == null || idToken.isEmpty) {
        final authz = await account.authorizationClient.authorizationForScopes(
          const ['email', 'profile'],
        );
        accessToken = authz?.accessToken;
      }

      if ((idToken == null || idToken.isEmpty) && (accessToken == null || accessToken.isEmpty)) {
        _error = 'Google did not return a valid token. Please check OAuth configuration.';
        return false;
      }

      final payload = <String, dynamic>{};
      if (idToken != null && idToken.isNotEmpty) {
        payload['credential'] = idToken;
      }
      if (accessToken != null && accessToken.isNotEmpty) {
        payload['accessToken'] = accessToken;
      }

      final res = await ApiClient.instance.dio.post('auth/google', data: payload);
      final userMap = res.data?['data']?['user'];
      if (userMap is Map<String, dynamic>) {
        _user = UserAccount.fromJson(userMap);
        await SocketService.instance.connect();
        return true;
      }
      _error = 'Unexpected Google sign-in response';
      return false;
    } on GoogleSignInException catch (e) {
      if (e.code == GoogleSignInExceptionCode.canceled) {
        _error = null;
        return false;
      }
      if (e.code == GoogleSignInExceptionCode.clientConfigurationError) {
        _error = 'Google Sign-In is not configured for this Android build (check Android OAuth SHA-1).';
        return false;
      }
      final detail = e.description?.trim();
      _error = (detail != null && detail.isNotEmpty)
          ? detail
          : 'Google Sign-In failed (${e.code.name})';
      return false;
    } catch (e) {
      _error = ApiClient.extractErrorMessage(e, fallback: 'Google Sign-In failed');
      return false;
    } finally {
      _busy = false;
      notifyListeners();
    }
  }

  Future<void> logout() async {
    try {
      await ApiClient.instance.dio.post('auth/logout');
    } catch (_) {}
    try {
      await _ensureGoogleInitialized();
      await GoogleSignIn.instance.signOut();
    } catch (_) {}
    SocketService.instance.disconnect();
    await ApiClient.instance.clearCookies();
    _user = null;
    _error = null;
    notifyListeners();
  }

  Future<String?> deleteAccount({String? password}) async {
    try {
      await ApiClient.instance.dio.delete(
        'profile',
        data: password != null && password.isNotEmpty ? {'password': password} : {},
      );
      try {
        await _ensureGoogleInitialized();
        await GoogleSignIn.instance.signOut();
      } catch (_) {}
      SocketService.instance.disconnect();
      await ApiClient.instance.clearCookies();
      _user = null;
      notifyListeners();
      return null;
    } catch (e) {
      return ApiClient.extractErrorMessage(e, fallback: 'Failed to delete account');
    }
  }
}
