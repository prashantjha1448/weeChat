class UserAccount {
  final String id;
  final String name;
  final String username;
  final String email;
  final String mobileNumber;
  final String gender;
  final String avatar;
  final bool isVerified;
  final DateTime? dob;
  final bool ageConsentAccepted;

  const UserAccount({
    required this.id,
    required this.name,
    required this.username,
    required this.email,
    this.mobileNumber = '',
    this.gender = 'other',
    this.avatar = '',
    this.isVerified = false,
    this.dob,
    this.ageConsentAccepted = false,
  });

  factory UserAccount.fromJson(Map<String, dynamic> json) {
    return UserAccount(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      username: (json['username'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      mobileNumber: (json['mobile_Number'] ?? '').toString(),
      gender: (json['gender'] ?? 'other').toString(),
      avatar: (json['avatar'] ?? '').toString(),
      isVerified: json['isVerified'] == true || json['emailVerified'] == true,
      dob: json['dob'] != null ? DateTime.tryParse(json['dob'].toString()) : null,
      ageConsentAccepted: json['ageConsentAccepted'] == true,
    );
  }

  UserAccount copyWith({
    String? name,
    String? username,
    String? email,
    String? mobileNumber,
    String? gender,
    String? avatar,
    bool? isVerified,
    DateTime? dob,
    bool? ageConsentAccepted,
  }) {
    return UserAccount(
      id: id,
      name: name ?? this.name,
      username: username ?? this.username,
      email: email ?? this.email,
      mobileNumber: mobileNumber ?? this.mobileNumber,
      gender: gender ?? this.gender,
      avatar: avatar ?? this.avatar,
      isVerified: isVerified ?? this.isVerified,
      dob: dob ?? this.dob,
      ageConsentAccepted: ageConsentAccepted ?? this.ageConsentAccepted,
    );
  }

  bool get needsAgeConsent => dob == null || !ageConsentAccepted;
}

class SocialLinks {
  final String whatsapp;
  final String facebook;
  final String instagram;
  final String x;

  const SocialLinks({
    this.whatsapp = '',
    this.facebook = '',
    this.instagram = '',
    this.x = '',
  });

  factory SocialLinks.fromJson(Map<String, dynamic>? json) {
    if (json == null) return const SocialLinks();
    return SocialLinks(
      whatsapp: (json['whatsapp'] ?? '').toString(),
      facebook: (json['facebook'] ?? '').toString(),
      instagram: (json['instagram'] ?? '').toString(),
      x: (json['x'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'whatsapp': whatsapp,
        'facebook': facebook,
        'instagram': instagram,
        'x': x,
      };
}

class UserProfile {
  final String id;
  final String displayName;
  final String avatar;
  final String bio;
  final String city;
  final String state;
  final String country;
  final String gender;
  final int heightCm;
  final List<String> languages;
  final SocialLinks socialLinks;
  final String mobileNumber;

  const UserProfile({
    this.id = '',
    this.displayName = '',
    this.avatar = '',
    this.bio = '',
    this.city = '',
    this.state = '',
    this.country = 'India',
    this.gender = 'other',
    this.heightCm = 165,
    this.languages = const ['English'],
    this.socialLinks = const SocialLinks(),
    this.mobileNumber = '',
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    final userObj = json['userId'] is Map<String, dynamic>
        ? json['userId'] as Map<String, dynamic>
        : null;
    final rawLangs = json['languages'];
    final langs = rawLangs is List
        ? rawLangs.map((e) => e.toString()).where((e) => e.isNotEmpty).toList()
        : <String>['English'];

    return UserProfile(
      id: (json['_id'] ?? '').toString(),
      displayName: (json['displayName'] ?? userObj?['name'] ?? '').toString(),
      avatar: (json['avatar'] ?? userObj?['avatar'] ?? '').toString(),
      bio: (json['bio'] ?? '').toString(),
      city: (json['city'] ?? '').toString(),
      state: (json['state'] ?? '').toString(),
      country: (json['country'] ?? 'India').toString(),
      gender: (json['gender'] ?? userObj?['gender'] ?? 'other').toString(),
      heightCm: (json['heightCm'] is num) ? (json['heightCm'] as num).toInt() : 165,
      languages: langs.isNotEmpty ? langs : const ['English'],
      socialLinks: SocialLinks.fromJson(
        json['socialLinks'] is Map<String, dynamic>
            ? json['socialLinks'] as Map<String, dynamic>
            : null,
      ),
      mobileNumber: (userObj?['mobile_Number'] ?? '').toString(),
    );
  }
}

class MatchPreference {
  final String gender;
  final String targetLocationMode;
  final List<String> languages;
  final int minAge;
  final int maxAge;

  const MatchPreference({
    this.gender = 'any',
    this.targetLocationMode = 'anywhere',
    this.languages = const ['English'],
    this.minAge = 18,
    this.maxAge = 65,
  });

  factory MatchPreference.fromJson(Map<String, dynamic> json) {
    final ageObj = json['ageRange'] is Map<String, dynamic>
        ? json['ageRange'] as Map<String, dynamic>
        : <String, dynamic>{};
    final rawLangs = json['languages'];
    final langs = rawLangs is List
        ? rawLangs.map((e) => e.toString()).where((e) => e.isNotEmpty).toList()
        : <String>['English'];

    return MatchPreference(
      gender: (json['gender'] ?? 'any').toString(),
      targetLocationMode: (json['targetLocationMode'] ?? 'anywhere').toString(),
      languages: langs.isNotEmpty ? langs : const ['English'],
      minAge: (ageObj['minAge'] is num) ? (ageObj['minAge'] as num).toInt() : 18,
      maxAge: (ageObj['maxAge'] is num) ? (ageObj['maxAge'] as num).toInt() : 65,
    );
  }
}

class CustomRoomItem {
  final String roomId;
  final String title;
  final String description;
  final String roomType;
  final bool isPrivate;
  final int maxParticipants;
  final int participantCount;
  final String hostId;
  final String hostName;

  const CustomRoomItem({
    required this.roomId,
    required this.title,
    this.description = '',
    this.roomType = 'video',
    this.isPrivate = false,
    this.maxParticipants = 50,
    this.participantCount = 0,
    this.hostId = '',
    this.hostName = 'Host',
  });

  factory CustomRoomItem.fromJson(Map<String, dynamic> json) {
    final participants = json['participants'];
    final hostObj = json['hostId'] is Map<String, dynamic>
        ? json['hostId'] as Map<String, dynamic>
        : null;
    final hostObjAlt = json['host'] is Map<String, dynamic>
        ? json['host'] as Map<String, dynamic>
        : null;

    return CustomRoomItem(
      roomId: (json['roomId'] ?? json['_id'] ?? '').toString(),
      title: (json['title'] ?? 'Untitled Room').toString(),
      description: (json['description'] ?? '').toString(),
      roomType: (json['roomType'] ?? 'video').toString(),
      isPrivate: json['isPrivate'] == true,
      maxParticipants: (json['maxParticipants'] is num)
          ? (json['maxParticipants'] as num).toInt()
          : 50,
      participantCount: participants is List
          ? participants.length
          : ((json['participantCount'] is num)
              ? (json['participantCount'] as num).toInt()
              : 0),
      hostId: (hostObj?['_id'] ?? json['hostId'] ?? '').toString(),
      hostName: (hostObj?['name'] ?? hostObjAlt?['name'] ?? 'Host').toString(),
    );
  }
}
