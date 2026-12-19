import 'dart:async';
import 'package:socket_io_client/socket_io_client.dart' as io;
import '../config/app_config.dart';
import 'api_client.dart';

class SocketService {
  SocketService._();
  static final SocketService instance = SocketService._();

  io.Socket? _socket;
  Future<io.Socket?>? _pendingConnect;
  String? _lastError;

  io.Socket? get socket => _socket;
  bool get isConnected => _socket?.connected == true;
  String? get lastError => _lastError;

  String? _extractAccessToken(String cookieHeader) {
    for (final part in cookieHeader.split(';')) {
      final trimmed = part.trim();
      if (trimmed.startsWith('accessToken=')) {
        return trimmed.substring('accessToken='.length).trim();
      }
    }
    return null;
  }

  Future<io.Socket?> connect({Duration timeout = const Duration(seconds: 10)}) async {
    if (_socket != null && _socket!.connected) {
      _lastError = null;
      return _socket;
    }
    if (_pendingConnect != null) {
      return _pendingConnect;
    }

    _pendingConnect = _doConnect(timeout);
    try {
      return await _pendingConnect;
    } finally {
      _pendingConnect = null;
    }
  }

  Future<io.Socket?> _doConnect(Duration timeout) async {
    _lastError = null;
    final cookieHeader = await ApiClient.instance.getCookieHeader();
    final headers = <String, String>{};
    if (cookieHeader.isNotEmpty) {
      headers['cookie'] = cookieHeader;
    }
    final accessToken = _extractAccessToken(cookieHeader);

    _socket?.dispose();
    final builder = io.OptionBuilder()
        .setTransports(['websocket', 'polling'])
        .enableForceNew()
        .disableAutoConnect()
        .setExtraHeaders(headers);

    if (accessToken != null && accessToken.isNotEmpty) {
      builder.setAuth({'token': accessToken});
    }

    final sock = io.io(AppConfig.serverOrigin, builder.build());
    _socket = sock;

    final completer = Completer<io.Socket?>();
    late void Function(dynamic) onConnected;
    late void Function(dynamic) onConnectErr;

    onConnected = (_) {
      _lastError = null;
      sock.off('connect', onConnected);
      sock.off('connect_error', onConnectErr);
      if (!completer.isCompleted) completer.complete(sock);
    };

    onConnectErr = (dynamic err) {
      _lastError = err?.toString() ?? 'Socket connection error';
      sock.off('connect', onConnected);
      sock.off('connect_error', onConnectErr);
      if (!completer.isCompleted) completer.complete(sock);
    };

    sock.on('connect', onConnected);
    sock.on('connect_error', onConnectErr);
    sock.connect();

    return completer.future.timeout(
      timeout,
      onTimeout: () {
        sock.off('connect', onConnected);
        sock.off('connect_error', onConnectErr);
        _lastError ??= 'Timed out connecting to realtime server';
        return sock;
      },
    );
  }

  void disconnect() {
    _pendingConnect = null;
    _lastError = null;
    _socket?.disconnect();
    _socket?.dispose();
    _socket = null;
  }
}
