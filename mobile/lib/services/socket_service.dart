import 'package:socket_io_client/socket_io_client.dart' as io;
import '../config/app_config.dart';
import 'api_client.dart';

class SocketService {
  SocketService._();
  static final SocketService instance = SocketService._();

  io.Socket? _socket;
  bool _connecting = false;

  io.Socket? get socket => _socket;
  bool get isConnected => _socket?.connected == true;

  Future<io.Socket?> connect() async {
    if (_socket != null && _socket!.connected) {
      return _socket;
    }
    if (_connecting && _socket != null) {
      return _socket;
    }

    _connecting = true;
    try {
      final cookieHeader = await ApiClient.instance.getCookieHeader();
      final headers = <String, String>{};
      if (cookieHeader.isNotEmpty) {
        headers['cookie'] = cookieHeader;
      }

      _socket?.dispose();
      _socket = io.io(
        AppConfig.serverOrigin,
        io.OptionBuilder()
            .setTransports(['websocket'])
            .enableForceNew()
            .disableAutoConnect()
            .setExtraHeaders(headers)
            .build(),
      );

      _socket!.connect();
      return _socket;
    } finally {
      _connecting = false;
    }
  }

  void disconnect() {
    _socket?.disconnect();
    _socket?.dispose();
    _socket = null;
  }
}
