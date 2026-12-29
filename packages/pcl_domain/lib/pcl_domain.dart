enum UserRole {
  superAdmin('SUPER_ADMIN'),
  tournamentAdmin('TOURNAMENT_ADMIN');

  const UserRole(this.wire);
  final String wire;

  static UserRole fromWire(String raw) => switch (raw) {
        'SUPER_ADMIN' => UserRole.superAdmin,
        'TOURNAMENT_ADMIN' => UserRole.tournamentAdmin,
        _ => throw FormatException('Unknown UserRole: $raw'),
      };
}

enum UserStatus {
  active('ACTIVE'),
  suspended('SUSPENDED'),
  deactivated('DEACTIVATED');

  const UserStatus(this.wire);
  final String wire;

  static UserStatus fromWire(String raw) => switch (raw) {
        'ACTIVE' => UserStatus.active,
        'SUSPENDED' => UserStatus.suspended,
        'DEACTIVATED' => UserStatus.deactivated,
        _ => UserStatus.active,
      };
}

enum TournamentStatus {
  upcoming('UPCOMING'),
  ongoing('ONGOING'),
  completed('COMPLETED'),
  archived('ARCHIVED');

  const TournamentStatus(this.wire);
  final String wire;

  static TournamentStatus fromWire(String raw) => switch (raw) {
        'UPCOMING' => TournamentStatus.upcoming,
        'ONGOING' => TournamentStatus.ongoing,
        'COMPLETED' => TournamentStatus.completed,
        'ARCHIVED' => TournamentStatus.archived,
        _ => TournamentStatus.upcoming,
      };
}

enum MatchStatus {
  upcoming('UPCOMING'),
  live('LIVE'),
  completed('COMPLETED'),
  abandoned('ABANDONED'),
  cancelled('CANCELLED');

  const MatchStatus(this.wire);
  final String wire;

  static MatchStatus fromWire(String raw) => switch (raw) {
        'UPCOMING' => MatchStatus.upcoming,
        'LIVE' => MatchStatus.live,
        'COMPLETED' => MatchStatus.completed,
        'ABANDONED' => MatchStatus.abandoned,
        'CANCELLED' => MatchStatus.cancelled,
        _ => MatchStatus.upcoming,
      };
}

class AuthenticatedUser {
  const AuthenticatedUser({
    required this.id,
    required this.email,
    required this.fullName,
    required this.role,
  });

  final String id;
  final String email;
  final String fullName;
  final UserRole role;

  factory AuthenticatedUser.fromJson(Map<String, dynamic> json) => AuthenticatedUser(
        id: json['id'] as String,
        email: json['email'] as String,
        fullName: json['fullName'] as String,
        role: UserRole.fromWire(json['role'] as String),
      );
}

class AuthSession {
  const AuthSession({
    required this.accessToken,
    required this.refreshToken,
    required this.expiresInSeconds,
    required this.user,
  });

  final String accessToken;
  final String refreshToken;
  final int expiresInSeconds;
  final AuthenticatedUser user;

  factory AuthSession.fromJson(Map<String, dynamic> json) => AuthSession(
        accessToken: json['accessToken'] as String,
        refreshToken: json['refreshToken'] as String,
        expiresInSeconds: (json['expiresInSeconds'] as num).toInt(),
        user: AuthenticatedUser.fromJson(json['user'] as Map<String, dynamic>),
      );
}

class TournamentSummary {
  const TournamentSummary({
    required this.id,
    required this.name,
    required this.slug,
    required this.status,
    required this.isPublic,
    required this.defaultOvers,
    this.organizerName,
    this.description,
    this.teamCount = 0,
    this.matchCount = 0,
    this.startDate,
    this.endDate,
    this.venues = const [],
    this.format = 'GROUP_KNOCKOUT_FINAL',
    this.defaultInningsCount = 2,
    this.logoUrl,
    this.coverImageUrl,
    this.rulesJson = const {},
    this.assignedAdminCount = 0,
  });

  final String id;
  final String name;
  final String slug;
  final TournamentStatus status;
  final bool isPublic;
  final int defaultOvers;
  final String? organizerName;
  final String? description;
  final int teamCount;
  final int matchCount;
  final DateTime? startDate;
  final DateTime? endDate;
  final List<String> venues;
  final String format;
  final int defaultInningsCount;
  final String? logoUrl;
  final String? coverImageUrl;
  final Map<String, dynamic> rulesJson;
  final int assignedAdminCount;

  factory TournamentSummary.fromJson(Map<String, dynamic> json) {
    final counts = json['_count'] as Map<String, dynamic>?;
    final rawVenues = json['venuesJson'] ?? json['venues'];
    final venues = rawVenues is List
        ? rawVenues
            .where((e) => e != null && e.toString().trim().isNotEmpty)
            .map((e) => e.toString())
            .toList(growable: false)
        : const <String>[];
    final rawRules = json['rulesJson'];
    final rules = rawRules is Map
        ? Map<String, dynamic>.from(rawRules)
        : const <String, dynamic>{};
    final rawStart = json['startDate'];
    final rawEnd = json['endDate'];
    return TournamentSummary(
      id: json['id'] as String,
      name: json['name'] as String,
      slug: json['slug'] as String,
      status: TournamentStatus.fromWire(json['status'] as String),
      isPublic: (json['isPublic'] as bool?) ?? true,
      defaultOvers: (json['defaultOvers'] as num?)?.toInt() ?? 20,
      organizerName: json['organizerName'] as String?,
      description: json['description'] as String?,
      teamCount: (counts?['teams'] as num?)?.toInt() ?? 0,
      matchCount: (counts?['matches'] as num?)?.toInt() ?? 0,
      startDate: rawStart is String ? DateTime.tryParse(rawStart) : null,
      endDate: rawEnd is String ? DateTime.tryParse(rawEnd) : null,
      venues: venues,
      format: (json['format'] as String?) ?? 'GROUP_KNOCKOUT_FINAL',
      defaultInningsCount: (json['defaultInningsCount'] as num?)?.toInt() ?? 2,
      logoUrl: json['logoUrl'] as String?,
      coverImageUrl: json['coverImageUrl'] as String?,
      rulesJson: rules,
      assignedAdminCount: (counts?['adminAssignments'] as num?)?.toInt() ?? 0,
    );
  }
}

class TournamentAssignmentSummary {
  const TournamentAssignmentSummary({
    required this.id,
    required this.tournamentId,
    required this.isActive,
    required this.permissionKeys,
  });

  final String id;
  final String tournamentId;
  final bool isActive;
  final List<String> permissionKeys;

  factory TournamentAssignmentSummary.fromJson(Map<String, dynamic> json) {
    final rawPerms = (json['permissions'] as List<dynamic>?) ?? const [];
    final keys = rawPerms
        .map((e) => ((e as Map<String, dynamic>)['permission'] as Map<String, dynamic>)['key'] as String)
        .toList(growable: false);
    return TournamentAssignmentSummary(
      id: json['id'] as String,
      tournamentId: json['tournamentId'] as String,
      isActive: (json['isActive'] as bool?) ?? false,
      permissionKeys: keys,
    );
  }
}

class AdminSummary {
  const AdminSummary({
    required this.id,
    required this.email,
    required this.fullName,
    required this.role,
    required this.status,
    this.assignments = const [],
  });

  final String id;
  final String email;
  final String fullName;
  final UserRole role;
  final UserStatus status;
  final List<TournamentAssignmentSummary> assignments;

  factory AdminSummary.fromJson(Map<String, dynamic> json) {
    final rawAssignments = (json['tournamentAssignments'] as List<dynamic>?) ?? const [];
    return AdminSummary(
      id: json['id'] as String,
      email: json['email'] as String,
      fullName: json['fullName'] as String,
      role: UserRole.fromWire(json['role'] as String),
      status: UserStatus.fromWire(json['status'] as String),
      assignments: rawAssignments
          .map((e) => TournamentAssignmentSummary.fromJson(e as Map<String, dynamic>))
          .toList(growable: false),
    );
  }
}

class PermissionItem {
  const PermissionItem({
    required this.id,
    required this.key,
    required this.description,
  });

  final String id;
  final String key;
  final String description;

  factory PermissionItem.fromJson(Map<String, dynamic> json) => PermissionItem(
        id: json['id'] as String,
        key: json['key'] as String,
        description: json['description'] as String,
      );
}

class AuditEventSummary {
  const AuditEventSummary({
    required this.id,
    required this.action,
    required this.entityType,
    required this.entityId,
    required this.occurredAt,
    this.reason,
    this.actorName,
  });

  final String id;
  final String action;
  final String entityType;
  final String entityId;
  final DateTime occurredAt;
  final String? reason;
  final String? actorName;

  factory AuditEventSummary.fromJson(Map<String, dynamic> json) {
    final actor = json['actor'] as Map<String, dynamic>?;
    return AuditEventSummary(
      id: json['id'] as String,
      action: json['action'] as String,
      entityType: json['entityType'] as String,
      entityId: json['entityId'] as String,
      occurredAt: DateTime.parse(json['occurredAt'] as String),
      reason: json['reason'] as String?,
      actorName: actor?['fullName'] as String?,
    );
  }
}

class AuditPage {
  const AuditPage({
    required this.items,
    required this.total,
    required this.page,
    required this.limit,
  });

  final List<AuditEventSummary> items;
  final int total;
  final int page;
  final int limit;

  bool get hasMore => page * limit < total;
}

class RealtimeEnvelope {
  const RealtimeEnvelope({
    required this.eventId,
    required this.eventType,
    required this.matchId,
    required this.tournamentId,
    required this.sequenceNo,
    required this.occurredAt,
    required this.payload,
  });

  final String eventId;
  final String eventType;
  final String matchId;
  final String tournamentId;
  final int sequenceNo;
  final DateTime occurredAt;
  final Map<String, dynamic> payload;

  factory RealtimeEnvelope.fromJson(Map<String, dynamic> json) => RealtimeEnvelope(
        eventId: json['eventId'] as String,
        eventType: json['eventType'] as String,
        matchId: json['matchId'] as String,
        tournamentId: json['tournamentId'] as String,
        sequenceNo: (json['sequenceNo'] as num).toInt(),
        occurredAt: DateTime.parse(json['occurredAt'] as String),
        payload: Map<String, dynamic>.from((json['payload'] as Map?) ?? const {}),
      );
}

/// Pure display formatter matching backend `O.B` overs format.
String formatOversFromBalls(int legalBalls) {
  final safe = legalBalls < 0 ? 0 : legalBalls;
  return '${safe ~/ 6}.${safe % 6}';
}
