import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:weechat_mobile/main.dart';

void main() {
  testWidgets('weeChat app boots and renders loading shell', (WidgetTester tester) async {
    await tester.pumpWidget(const WeeChatApp());
    expect(find.byType(MaterialApp), findsOneWidget);
  });
}
