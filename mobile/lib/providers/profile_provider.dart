import 'package:flutter/foundation.dart';
import '../models/models.dart';
import '../services/api_client.dart';

class ProfileProvider extends ChangeNotifier {
  UserProfile? _profile;
  MatchPreference _preference = const MatchPreference();
  bool _loading = false;
  String? _error;

  UserProfile? get profile => _profile;
  MatchPreference get preference => _preference;
  bool get loading => _loading;
  String? get error => _error;

  Future<void> loadAll() async {
    _loading = true;
    _error = null;
    notifyListeners();

    try {
      final results = await Future.wait([
        ApiClient.instance.dio.get('user/profile'),
        ApiClient.instance.dio.get('user/preferences'),
      ]);

      final profData = results[0].data?['data'];
      if (profData is Map<String, dynamic>) {
        _profile = UserProfile.fromJson(profData);
      }
      final prefData = results[1].data?['data'];
      if (prefData is Map<String, dynamic>) {
        _preference = MatchPreference.fromJson(prefData);
      }
    } catch (e) {
      _error = ApiClient.extractErrorMessage(e, fallback: 'Failed to load profile');
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  Future<String?> updateProfile(Map<String, dynamic> payload) async {
    _loading = true;
    notifyListeners();

    try {
      final res = await ApiClient.instance.dio.put('user/profile', data: payload);
      final data = res.data?['data'];
      if (data is Map<String, dynamic>) {
        _profile = UserProfile.fromJson(data);
      }
      return null;
    } catch (e) {
      return ApiClient.extractErrorMessage(e, fallback: 'Failed to update profile');
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  Future<String?> updatePreference(Map<String, dynamic> payload) async {
    _loading = true;
    notifyListeners();

    try {
      final res = await ApiClient.instance.dio.put('user/preferences', data: payload);
      final data = res.data?['data'];
      if (data is Map<String, dynamic>) {
        _preference = MatchPreference.fromJson(data);
      }
      return null;
    } catch (e) {
      return ApiClient.extractErrorMessage(e, fallback: 'Failed to update preferences');
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  void clear() {
    _profile = null;
    _preference = const MatchPreference();
    _error = null;
    notifyListeners();
  }
}
