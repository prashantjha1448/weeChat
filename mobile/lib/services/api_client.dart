import 'dart:io';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:dio_cookie_manager/dio_cookie_manager.dart';
import 'package:path_provider/path_provider.dart';
import '../config/app_config.dart';

class ApiClient {
  ApiClient._();
  static final ApiClient instance = ApiClient._();

  late final Dio dio;
  late final PersistCookieJar cookieJar;
  bool _initialized = false;

  Future<void> init() async {
    if (_initialized) return;

    final dir = await getApplicationSupportDirectory();
    final cookieDir = Directory('${dir.path}/weechat_cookies');
    if (!await cookieDir.exists()) {
      await cookieDir.create(recursive: true);
    }

    cookieJar = PersistCookieJar(
      ignoreExpires: false,
      storage: FileStorage(cookieDir.path),
    );

    dio = Dio(
      BaseOptions(
        baseUrl: AppConfig.apiBaseUrl,
        connectTimeout: const Duration(seconds: 15),
        receiveTimeout: const Duration(seconds: 20),
        headers: const {
          'Content-Type': 'application/json',
          'X-Requested-With': 'weechat',
        },
      ),
    );

    dio.interceptors.add(CookieManager(cookieJar));
    _initialized = true;
  }

  /// Build raw Cookie header string for Socket.IO handshake authentication.
  Future<String> getCookieHeader() async {
    await init();
    final uri = Uri.parse(AppConfig.serverOrigin);
    final cookies = await cookieJar.loadForRequest(uri);
    if (cookies.isEmpty) return '';
    return cookies.map((c) => '${c.name}=${c.value}').join('; ');
  }

  Future<void> clearCookies() async {
    await init();
    await cookieJar.deleteAll();
  }

  Future<String?> uploadMedia(String filePath) async {
    await init();
    final formData = FormData.fromMap({
      'file': await MultipartFile.fromFile(filePath),
    });
    final res = await dio.post(
      'upload/media',
      data: formData,
      options: Options(contentType: 'multipart/form-data'),
    );
    final data = res.data;
    if (data is Map<String, dynamic>) {
      final inner = data['data'];
      if (inner is Map<String, dynamic> && inner['url'] != null) {
        return inner['url'].toString();
      }
      if (data['url'] != null) return data['url'].toString();
    }
    return null;
  }

  static String extractErrorMessage(Object error, {String fallback = 'Something went wrong'}) {
    if (error is DioException) {
      final data = error.response?.data;
      if (data is Map<String, dynamic> && data['message'] != null) {
        return data['message'].toString();
      }
      if (error.type == DioExceptionType.connectionTimeout ||
          error.type == DioExceptionType.connectionError) {
        return 'Unable to reach Wizz-Me servers. Check your internet connection.';
      }
    }
    return fallback;
  }
}
