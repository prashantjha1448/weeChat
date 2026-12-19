import 'package:flutter/foundation.dart';

/// Environment and API endpoint configuration for Wizz-Me Android App.
/// Use `--dart-define=USE_LOCAL_API=true` (or `--dart-define=API_HOST=http://...`) during local testing.
class AppConfig {
  static const bool useLocalApi =
      bool.fromEnvironment('USE_LOCAL_API', defaultValue: false);

  static const String _customApiHost =
      String.fromEnvironment('API_HOST', defaultValue: '');

  static const String productionOrigin = 'https://weechat-api.onrender.com';
  static const String productionWebOrigin = 'https://wee-chat-virid.vercel.app';

  /// 10.0.2.2 maps to host machine localhost inside the Android Emulator.
  static const String localEmulatorOrigin = 'http://10.0.2.2:3002';

  static String get serverOrigin {
    if (_customApiHost.isNotEmpty) {
      return _customApiHost.replaceAll(RegExp(r'/+$'), '');
    }
    if (useLocalApi && !kReleaseMode) {
      return localEmulatorOrigin;
    }
    return productionOrigin;
  }

  static String get apiBaseUrl => '$serverOrigin/api/';

  static const String appName = 'Wizz-Me';
  static const String supportEmail = 'support@wizz-me.app';
  static const String googleWebClientId = String.fromEnvironment(
    'GOOGLE_WEB_CLIENT_ID',
    defaultValue: '688354520370-361b7iokn0jsar81er54lrvt6lmd4v56.apps.googleusercontent.com',
  );

  static const List<String> reportReasons = [
    'Nudity or sexual content',
    'Harassment or abusive behavior',
    'Hate speech or discrimination',
    'Underage user',
    'Spam or scam',
    'Something else',
  ];

  static const List<String> supportedCallLanguages = [
    'English',
    'Hindi',
    'Bengali',
    'Tamil',
    'Telugu',
    'Marathi',
    'Spanish',
    'French',
    'German',
    'Arabic',
  ];
}
