import 'package:flutter/material.dart';
import '../config/app_theme.dart';
import 'home/home_screen.dart';
import 'match/random_match_screen.dart';
import 'messages/messages_screen.dart';
import 'profile/profile_screen.dart';
import 'rooms/rooms_screen.dart';

class MainShell extends StatefulWidget {
  const MainShell({super.key});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _selectedIndex = 0;

  void _switchTab(int index) {
    setState(() => _selectedIndex = index);
  }

  @override
  Widget build(BuildContext context) {
    Widget body;
    switch (_selectedIndex) {
      case 0:
        body = HomeScreen(onSwitchTab: _switchTab);
      case 1:
        // Mounted only while Random tab is selected so Android camera releases cleanly when leaving
        body = const RandomMatchScreen();
      case 2:
        body = const RoomsScreen();
      case 3:
        body = const MessagesScreen();
      case 4:
        body = const ProfileScreen();
      default:
        body = HomeScreen(onSwitchTab: _switchTab);
    }

    return Scaffold(
      body: SafeArea(child: body),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: _switchTab,
        backgroundColor: Colors.white,
        indicatorColor: AppColors.surfaceMuted,
        elevation: 0,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home, color: AppColors.accentBlue),
            label: 'Home',
          ),
          NavigationDestination(
            icon: Icon(Icons.public_outlined),
            selectedIcon: Icon(Icons.public, color: AppColors.accentBlue),
            label: 'Random',
          ),
          NavigationDestination(
            icon: Icon(Icons.live_tv_outlined),
            selectedIcon: Icon(Icons.live_tv, color: AppColors.accentBlue),
            label: 'Rooms',
          ),
          NavigationDestination(
            icon: Icon(Icons.chat_bubble_outline),
            selectedIcon: Icon(Icons.chat_bubble, color: AppColors.accentBlue),
            label: 'Messages',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person, color: AppColors.accentBlue),
            label: 'Profile',
          ),
        ],
      ),
    );
  }
}
