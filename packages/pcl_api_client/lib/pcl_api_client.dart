import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:pcl_domain/pcl_domain.dart';

class PclApiException implements Exception {
  const PclApiException({
    required this.statusCode,
    required this.message,
    this.requestId,
  });

  final int statusCode;
  final String message;
  final String? requestId;

  @override
  String toString() => 'PclApiException($statusCode): $message';
}

/// In-memory default token store. Apps inject secure persistent storage when approved.
class AuthTokenStore {
  String? accessToken;
  String? refreshToken;

  void save(AuthSession session) {
    accessToken = session.accessToken;
    refreshToken = session.refreshToken;
  }

  void clear() {
    accessToken = null;
    refreshToken = null;
  }
}

/// Typed HTTP client communicating strictly with the PCL NestJS backend.
/// Public endpoints NEVER send an Authorization header.
class PclApiClient {
  PclApiClient({
    required String baseUrl,
    http.Client? httpClient,
    AuthTokenStore? tokenStore,
    this.onSessionExpired,
  })  : baseUrl = baseUrl.trim().replaceAll(RegExp(r'/+$'), ''),
        _client = httpClient ?? http.Client(),
        tokens = tokenStore ?? AuthTokenStore();

  String baseUrl;
  final http.Client _client;
  final AuthTokenStore tokens;
  final void Function()? onSessionExpired;
  Future<bool>? _refreshInFlight;

  void setBaseUrl(String url) {
    baseUrl = url.trim().replaceAll(RegExp(r'/+$'), '');
  }

  Future<Map<String, dynamic>> checkHealth() =>
      getJson('/api/v1/health', authenticated: false);

  Future<Map<String, dynamic>> getJson(String path, {bool authenticated = false}) async {
    final res = await _send('GET', path, authenticated: authenticated);
    return _decodeObject(res);
  }

  Future<List<dynamic>> getList(String path, {bool authenticated = false}) async {
    final res = await _send('GET', path, authenticated: authenticated);
    return _decodeList(res);
  }

  Future<Map<String, dynamic>> postJson(
    String path, {
    Object? body,
    bool authenticated = false,
  }) async {
    final res = await _send('POST', path, body: body, authenticated: authenticated);
    return _decodeObject(res);
  }

  Future<Map<String, dynamic>> patchJson(
    String path, {
    Object? body,
    bool authenticated = true,
  }) async {
    final res = await _send('PATCH', path, body: body, authenticated: authenticated);
    return _decodeObject(res);
  }

  Future<Map<String, dynamic>> putJson(
    String path, {
    Object? body,
    bool authenticated = true,
  }) async {
    final res = await _send('PUT', path, body: body, authenticated: authenticated);
    return _decodeObject(res);
  }

  Future<void> deleteJson(
    String path, {
    bool authenticated = true,
  }) async {
    await _send('DELETE', path, authenticated: authenticated);
  }

  // --- Auth ---
  Future<AuthSession> login({required String email, required String password}) async {
    final json = await postJson(
      '/api/v1/auth/login',
      body: {'email': email, 'password': password},
      authenticated: false,
    );
    final session = AuthSession.fromJson(json);
    tokens.save(session);
    return session;
  }

  Future<void> logout() async {
    try {
      await postJson(
        '/api/v1/auth/logout',
        body: tokens.refreshToken != null ? {'refreshToken': tokens.refreshToken} : {},
        authenticated: true,
      );
    } finally {
      tokens.clear();
    }
  }

  Future<bool> _tryRefresh() {
    if (_refreshInFlight != null) return _refreshInFlight!;
    final currentRefresh = tokens.refreshToken;
    if (currentRefresh == null || currentRefresh.isEmpty) {
      return Future.value(false);
    }

    _refreshInFlight = () async {
      try {
        final uri = Uri.parse('$baseUrl/api/v1/auth/refresh');
        final res = await _client.post(
          uri,
          headers: const {'Content-Type': 'application/json'},
          body: jsonEncode({'refreshToken': currentRefresh}),
        );
        if (res.statusCode == 200) {
          tokens.save(AuthSession.fromJson(_decodeObject(res)));
          return true;
        }
        tokens.clear();
        return false;
      } catch (_) {
        tokens.clear();
        return false;
      } finally {
        _refreshInFlight = null;
      }
    }();
    return _refreshInFlight!;
  }

  Future<http.Response> _send(
    String method,
    String path, {
    Object? body,
    required bool authenticated,
    bool retriedAfterRefresh = false,
  }) async {
    final headers = <String, String>{'Accept': 'application/json'};
    if (body != null) headers['Content-Type'] = 'application/json';
    if (authenticated && tokens.accessToken != null) {
      headers['Authorization'] = 'Bearer ${tokens.accessToken}';
    }

    final uri = Uri.parse('$baseUrl$path');
    final encoded = body != null ? jsonEncode(body) : null;
    final response = switch (method) {
      'GET' => await _client.get(uri, headers: headers),
      'POST' => await _client.post(uri, headers: headers, body: encoded),
      'PATCH' => await _client.patch(uri, headers: headers, body: encoded),
      'PUT' => await _client.put(uri, headers: headers, body: encoded),
      'DELETE' => await _client.delete(uri, headers: headers),
      _ => throw UnsupportedError('HTTP method $method not supported'),
    };

    if (response.statusCode == 401 && authenticated && !retriedAfterRefresh) {
      final refreshed = await _tryRefresh();
      if (refreshed) {
        return _send(
          method,
          path,
          body: body,
          authenticated: authenticated,
          retriedAfterRefresh: true,
        );
      }
      tokens.clear();
      onSessionExpired?.call();
    }

    if (response.statusCode >= 400) {
      String message = 'Request failed (${response.statusCode})';
      String? requestId;
      try {
        final decoded = jsonDecode(response.body);
        if (decoded is Map<String, dynamic>) {
          final rawMsg = decoded['message'];
          if (rawMsg is String) {
            message = rawMsg;
          } else if (rawMsg is List) {
            message = rawMsg.join(', ');
          }
          requestId = decoded['requestId'] as String?;
        }
      } catch (_) {}
      throw PclApiException(
        statusCode: response.statusCode,
        message: message,
        requestId: requestId,
      );
    }

    return response;
  }

  Map<String, dynamic> _decodeObject(http.Response res) {
    final decoded = jsonDecode(res.body);
    if (decoded is Map<String, dynamic>) return decoded;
    throw PclApiException(statusCode: res.statusCode, message: 'Unexpected JSON object shape');
  }

  List<dynamic> _decodeList(http.Response res) {
    final decoded = jsonDecode(res.body);
    if (decoded is List<dynamic>) return decoded;
    throw PclApiException(statusCode: res.statusCode, message: 'Unexpected JSON array shape');
  }

  // --- Super Admin Convenience Methods ---
  Future<List<TournamentSummary>> listTournaments() async {
    final list = await getList('/api/v1/tournaments', authenticated: true);
    return list
        .map((e) => TournamentSummary.fromJson(e as Map<String, dynamic>))
        .toList(growable: false);
  }

  Future<Map<String, dynamic>> getTournament(String tournamentId) =>
      getJson('/api/v1/tournaments/$tournamentId', authenticated: true);

  Future<TournamentSummary> createTournament({
    required String name,
    required String slug,
    String? organizerName,
    String? description,
    int defaultOvers = 20,
    DateTime? startDate,
    DateTime? endDate,
    List<String>? venues,
    String? format,
    int? defaultInningsCount,
    Map<String, dynamic>? rulesJson,
  }) async {
    final json = await postJson(
      '/api/v1/tournaments',
      authenticated: true,
      body: {
        'name': name,
        'slug': slug,
        if (organizerName != null && organizerName.isNotEmpty) 'organizerName': organizerName,
        if (description != null && description.isNotEmpty) 'description': description,
        if (startDate != null) 'startDate': startDate.toUtc().toIso8601String(),
        if (endDate != null) 'endDate': endDate.toUtc().toIso8601String(),
        if (venues != null && venues.isNotEmpty) 'venues': venues,
        if (format != null && format.isNotEmpty) 'format': format,
        'defaultOvers': defaultOvers,
        if (defaultInningsCount != null) 'defaultInningsCount': defaultInningsCount,
        if (rulesJson != null && rulesJson.isNotEmpty) 'rulesJson': rulesJson,
        'createDefaultStages': true,
      },
    );
    return TournamentSummary.fromJson(json);
  }

  Future<TournamentSummary> updateTournament({
    required String tournamentId,
    String? name,
    String? description,
    String? organizerName,
    String? logoUrl,
    String? coverImageUrl,
    DateTime? startDate,
    DateTime? endDate,
    List<String>? venues,
    int? defaultOvers,
    Map<String, dynamic>? rulesJson,
  }) async {
    final body = <String, dynamic>{
      if (name != null && name.trim().isNotEmpty) 'name': name.trim(),
      if (description != null && description.trim().isNotEmpty)
        'description': description.trim(),
      if (organizerName != null && organizerName.trim().isNotEmpty)
        'organizerName': organizerName.trim(),
      if (logoUrl != null && logoUrl.trim().isNotEmpty) 'logoUrl': logoUrl.trim(),
      if (coverImageUrl != null && coverImageUrl.trim().isNotEmpty)
        'coverImageUrl': coverImageUrl.trim(),
      if (startDate != null) 'startDate': startDate.toUtc().toIso8601String(),
      if (endDate != null) 'endDate': endDate.toUtc().toIso8601String(),
      if (venues != null && venues.isNotEmpty) 'venues': venues,
      if (defaultOvers != null) 'defaultOvers': defaultOvers,
      if (rulesJson != null && rulesJson.isNotEmpty) 'rulesJson': rulesJson,
    };
    final json = await patchJson('/api/v1/tournaments/$tournamentId', body: body);
    return TournamentSummary.fromJson(json);
  }

  Future<TournamentSummary> updateTournamentStatus({
    required String tournamentId,
    required TournamentStatus status,
    required bool isPublic,
  }) async {
    final json = await patchJson(
      '/api/v1/tournaments/$tournamentId/status',
      body: {'status': status.wire, 'isPublic': isPublic},
    );
    return TournamentSummary.fromJson(json);
  }

  Future<TournamentSummary> uploadTournamentMedia({
    required String tournamentId,
    required String kind,
    required String mimeType,
    required String dataBase64,
  }) async {
    final json = await postJson(
      '/api/v1/tournaments/$tournamentId/media',
      authenticated: true,
      body: {
        'kind': kind,
        'mimeType': mimeType,
        'dataBase64': dataBase64,
      },
    );
    return TournamentSummary.fromJson(json);
  }

  Future<List<AdminSummary>> listAdmins() async {
    final list = await getList('/api/v1/admins', authenticated: true);
    return list
        .map((e) => AdminSummary.fromJson(e as Map<String, dynamic>))
        .toList(growable: false);
  }

  Future<AdminSummary> createAdmin({
    required String email,
    required String fullName,
    required String password,
  }) async {
    final json = await postJson(
      '/api/v1/admins',
      authenticated: true,
      body: {'email': email, 'fullName': fullName, 'password': password},
    );
    return AdminSummary.fromJson(json);
  }

  Future<AdminSummary> updateAdminStatus({
    required String userId,
    required UserStatus status,
    String? reason,
  }) async {
    final json = await patchJson(
      '/api/v1/admins/$userId/status',
      body: {'status': status.wire, if (reason != null && reason.isNotEmpty) 'reason': reason},
    );
    return AdminSummary.fromJson(json);
  }

  Future<List<PermissionItem>> listPermissions() async {
    final list = await getList('/api/v1/permissions', authenticated: true);
    return list
        .map((e) => PermissionItem.fromJson(e as Map<String, dynamic>))
        .toList(growable: false);
  }

  Future<void> assignTournamentPermissions({
    required String tournamentId,
    required String userId,
    required bool isActive,
    required List<String> permissionKeys,
    String? reason,
  }) async {
    await putJson(
      '/api/v1/tournaments/$tournamentId/admins/$userId',
      body: {
        'isActive': isActive,
        'permissionKeys': permissionKeys,
        if (reason != null && reason.isNotEmpty) 'reason': reason,
      },
    );
  }

  Future<AuditPage> listAuditEventsPage({
    int page = 1,
    int limit = 25,
    String? tournamentId,
    String? matchId,
  }) async {
    final query = <String, String>{
      'page': '$page',
      'limit': '$limit',
      if (tournamentId != null && tournamentId.isNotEmpty)
        'tournamentId': tournamentId,
      if (matchId != null && matchId.isNotEmpty) 'matchId': matchId,
    };
    final path = Uri(path: '/api/v1/audit', queryParameters: query).toString();
    final json = await getJson(path, authenticated: true);
    final rawItems = (json['items'] as List<dynamic>?) ?? const [];
    final items = rawItems
        .map((e) => AuditEventSummary.fromJson(e as Map<String, dynamic>))
        .toList(growable: false);
    return AuditPage(
      items: items,
      total: (json['total'] as num?)?.toInt() ?? items.length,
      page: (json['page'] as num?)?.toInt() ?? page,
      limit: (json['limit'] as num?)?.toInt() ?? limit,
    );
  }

  Future<List<AuditEventSummary>> listAuditEvents({int page = 1, int limit = 25}) async {
    final result = await listAuditEventsPage(page: page, limit: limit);
    return result.items;
  }

  // --- Tournament Admin Operations (Phase 9) ---
  Future<Map<String, dynamic>> getTournamentDetail(String tournamentId) =>
      getJson('/api/v1/tournaments/$tournamentId', authenticated: true);

  Future<List<dynamic>> listTournamentTeams(String tournamentId) =>
      getList('/api/v1/tournaments/$tournamentId/teams', authenticated: true);

  Future<Map<String, dynamic>> createTeam({
    required String tournamentId,
    required String name,
    required String shortName,
    String? description,
    String? accentColor,
  }) =>
      postJson(
        '/api/v1/tournaments/$tournamentId/teams',
        authenticated: true,
        body: {
          'name': name,
          'shortName': shortName,
          if (description != null && description.isNotEmpty) 'description': description,
          if (accentColor != null && accentColor.isNotEmpty) 'accentColor': accentColor,
        },
      );

  Future<Map<String, dynamic>> updateTeam({
    required String tournamentId,
    required String teamId,
    String? name,
    String? shortName,
    String? description,
    String? accentColor,
  }) =>
      patchJson(
        '/api/v1/tournaments/$tournamentId/teams/$teamId',
        body: {
          if (name != null && name.isNotEmpty) 'name': name,
          if (shortName != null && shortName.isNotEmpty) 'shortName': shortName,
          if (description != null) 'description': description,
          if (accentColor != null && accentColor.isNotEmpty) 'accentColor': accentColor,
        },
      );

  Future<Map<String, dynamic>> createPlayer({
    required String fullName,
    String? fullNameBn,
    String? battingStyle,
    String? bowlingStyle,
    required String playingRole,
  }) =>
      postJson(
        '/api/v1/players',
        authenticated: true,
        body: {
          'fullName': fullName,
          if (fullNameBn != null && fullNameBn.isNotEmpty) 'fullNameBn': fullNameBn,
          if (battingStyle != null && battingStyle.isNotEmpty) 'battingStyle': battingStyle,
          if (bowlingStyle != null && bowlingStyle.isNotEmpty) 'bowlingStyle': bowlingStyle,
          'playingRole': playingRole,
        },
      );

  Future<Map<String, dynamic>> updatePlayer({
    required String playerId,
    String? fullName,
    String? fullNameBn,
    String? battingStyle,
    String? bowlingStyle,
    String? playingRole,
  }) =>
      patchJson(
        '/api/v1/players/$playerId',
        body: {
          if (fullName != null && fullName.isNotEmpty) 'fullName': fullName,
          if (fullNameBn != null) 'fullNameBn': fullNameBn,
          if (battingStyle != null) 'battingStyle': battingStyle,
          if (bowlingStyle != null) 'bowlingStyle': bowlingStyle,
          if (playingRole != null) 'playingRole': playingRole,
        },
      );

  Future<Map<String, dynamic>> uploadPlayerPhoto({
    required String playerId,
    required String mimeType,
    required String dataBase64,
  }) =>
      postJson(
        '/api/v1/players/$playerId/photo',
        authenticated: true,
        body: {
          'mimeType': mimeType,
          'dataBase64': dataBase64,
        },
      );

  Future<void> removePlayerPhoto(String playerId) =>
      deleteJson('/api/v1/players/$playerId/photo');

  Future<Map<String, dynamic>> addRosterMember({
    required String tournamentId,
    required String teamId,
    required String playerId,
    int? jerseyNumber,
    bool isCaptain = false,
    bool isKeeper = false,
  }) =>
      postJson(
        '/api/v1/tournaments/$tournamentId/teams/$teamId/roster',
        authenticated: true,
        body: {
          'playerId': playerId,
          if (jerseyNumber != null) 'jerseyNumber': jerseyNumber,
          'isCaptain': isCaptain,
          'isKeeper': isKeeper,
        },
      );

  Future<void> removeRosterMember({
    required String tournamentId,
    required String teamId,
    required String playerId,
  }) =>
      deleteJson('/api/v1/tournaments/$tournamentId/teams/$teamId/roster/$playerId');

  Future<List<dynamic>> listTournamentMatches(String tournamentId) =>
      getList('/api/v1/tournaments/$tournamentId/matches', authenticated: true);

  Future<List<dynamic>> listTournamentGroups(String tournamentId) =>
      getList('/api/v1/tournaments/$tournamentId/groups', authenticated: true);

  Future<Map<String, dynamic>> createGroup({
    required String tournamentId,
    required String stageId,
    required String name,
    int displayOrder = 0,
  }) =>
      postJson(
        '/api/v1/tournaments/$tournamentId/groups',
        authenticated: true,
        body: {'stageId': stageId, 'name': name, 'displayOrder': displayOrder},
      );

  Future<Map<String, dynamic>> setGroupTeams({
    required String tournamentId,
    required String groupId,
    required List<String> teamIds,
  }) =>
      putJson(
        '/api/v1/tournaments/$tournamentId/groups/$groupId/teams',
        body: {'teamIds': teamIds},
      );

  Future<Map<String, dynamic>> setManualQualification({
    required String tournamentId,
    required String targetStageId,
    required List<String> teamIds,
    String? notes,
  }) =>
      putJson(
        '/api/v1/tournaments/$tournamentId/qualifications',
        body: {
          'targetStageId': targetStageId,
          'teamIds': teamIds,
          if (notes != null && notes.isNotEmpty) 'notes': notes,
        },
      );

  Future<Map<String, dynamic>> createFixture({
    required String tournamentId,
    required String stageId,
    String? groupId,
    required String teamAId,
    required String teamBId,
    int? matchNumber,
    required String venue,
    required DateTime scheduledAt,
    required int oversPerInnings,
    int inningsCount = 2,
    int? powerplayOvers,
  }) =>
      postJson(
        '/api/v1/tournaments/$tournamentId/matches',
        authenticated: true,
        body: {
          'stageId': stageId,
          if (groupId != null && groupId.isNotEmpty) 'groupId': groupId,
          'teamAId': teamAId,
          'teamBId': teamBId,
          if (matchNumber != null) 'matchNumber': matchNumber,
          'venue': venue,
          'scheduledAt': scheduledAt.toUtc().toIso8601String(),
          'oversPerInnings': oversPerInnings,
          'inningsCount': inningsCount,
          if (powerplayOvers != null) 'powerplayOvers': powerplayOvers,
        },
      );

  Future<Map<String, dynamic>> updateFixture({
    required String tournamentId,
    required String matchId,
    String? venue,
    DateTime? scheduledAt,
    int? oversPerInnings,
    int? powerplayOvers,
  }) =>
      patchJson(
        '/api/v1/tournaments/$tournamentId/matches/$matchId',
        body: {
          if (venue != null && venue.isNotEmpty) 'venue': venue,
          if (scheduledAt != null) 'scheduledAt': scheduledAt.toUtc().toIso8601String(),
          if (oversPerInnings != null) 'oversPerInnings': oversPerInnings,
          if (powerplayOvers != null) 'powerplayOvers': powerplayOvers,
        },
      );

  Future<Map<String, dynamic>> setPlayingXi({
    required String tournamentId,
    required String matchId,
    required String teamId,
    required List<Map<String, dynamic>> players,
  }) =>
      putJson(
        '/api/v1/tournaments/$tournamentId/matches/$matchId/playing-xi',
        body: {'teamId': teamId, 'players': players},
      );

  Future<Map<String, dynamic>> recordToss({
    required String tournamentId,
    required String matchId,
    required String winnerTeamId,
    required String decision,
  }) =>
      postJson(
        '/api/v1/tournaments/$tournamentId/matches/$matchId/toss',
        authenticated: true,
        body: {'winnerTeamId': winnerTeamId, 'decision': decision},
      );

  Future<Map<String, dynamic>> startMatch({
    required String tournamentId,
    required String matchId,
    required String openingBatter1Id,
    required String openingBatter2Id,
    required String openingBowlerId,
  }) =>
      postJson(
        '/api/v1/tournaments/$tournamentId/matches/$matchId/start',
        authenticated: true,
        body: {
          'openingBatter1Id': openingBatter1Id,
          'openingBatter2Id': openingBatter2Id,
          'openingBowlerId': openingBowlerId,
        },
      );

  Future<Map<String, dynamic>> startNextInnings({
    required String tournamentId,
    required String matchId,
    required String openingBatter1Id,
    required String openingBatter2Id,
    required String openingBowlerId,
    bool isSuperOver = false,
  }) =>
      postJson(
        '/api/v1/tournaments/$tournamentId/matches/$matchId/innings/next',
        authenticated: true,
        body: {
          'openingBatter1Id': openingBatter1Id,
          'openingBatter2Id': openingBatter2Id,
          'openingBowlerId': openingBowlerId,
          'isSuperOver': isSuperOver,
        },
      );

  Future<Map<String, dynamic>> getAdminScorecard({
    required String tournamentId,
    required String matchId,
  }) =>
      getJson(
        '/api/v1/tournaments/$tournamentId/matches/$matchId/scorecard',
        authenticated: true,
      );

  Future<Map<String, dynamic>> getInningsDeliveries({
    required String tournamentId,
    required String matchId,
    required String inningsId,
  }) =>
      getJson(
        '/api/v1/tournaments/$tournamentId/matches/$matchId/innings/$inningsId/deliveries',
        authenticated: true,
      );

  Future<Map<String, dynamic>> recordDelivery({
    required String tournamentId,
    required String matchId,
    required String inningsId,
    required String idempotencyKey,
    required String strikerId,
    required String nonStrikerId,
    required String bowlerId,
    required int runsOffBat,
    String? extraType,
    int extraRuns = 0,
    Map<String, dynamic>? wicket,
  }) =>
      postJson(
        '/api/v1/tournaments/$tournamentId/matches/$matchId/innings/$inningsId/deliveries',
        authenticated: true,
        body: {
          'idempotencyKey': idempotencyKey,
          'strikerId': strikerId,
          'nonStrikerId': nonStrikerId,
          'bowlerId': bowlerId,
          'runsOffBat': runsOffBat,
          if (extraType != null) 'extraType': extraType,
          'extraRuns': extraRuns,
          if (wicket != null) 'wicket': wicket,
        },
      );

  Future<Map<String, dynamic>> correctDelivery({
    required String tournamentId,
    required String matchId,
    required String inningsId,
    required String deliveryId,
    required String reason,
    int? runsOffBat,
    String? extraType,
    bool clearExtraType = false,
    int? extraRuns,
    bool? isVoided,
  }) =>
      patchJson(
        '/api/v1/tournaments/$tournamentId/matches/$matchId/innings/$inningsId/deliveries/$deliveryId',
        body: {
          'reason': reason,
          if (runsOffBat != null) 'runsOffBat': runsOffBat,
          if (clearExtraType) 'extraType': null else if (extraType != null) 'extraType': extraType,
          if (extraRuns != null) 'extraRuns': extraRuns,
          if (isVoided != null) 'isVoided': isVoided,
        },
      );

  Future<Map<String, dynamic>> addManualScoreAdjustment({
    required String tournamentId,
    required String matchId,
    required String inningsId,
    required int runsDelta,
    required int wicketsDelta,
    required int legalBallsDelta,
    required String reason,
  }) =>
      postJson(
        '/api/v1/tournaments/$tournamentId/matches/$matchId/innings/$inningsId/manual-adjustments',
        authenticated: true,
        body: {
          'runsDelta': runsDelta,
          'wicketsDelta': wicketsDelta,
          'legalBallsDelta': legalBallsDelta,
          'reason': reason,
        },
      );

  Future<Map<String, dynamic>> postCommentary({
    required String tournamentId,
    required String matchId,
    required String language,
    required String source,
    required String body,
    bool isPublished = true,
  }) =>
      postJson(
        '/api/v1/tournaments/$tournamentId/matches/$matchId/commentary',
        authenticated: true,
        body: {
          'language': language,
          'source': source,
          'body': body,
          'isPublished': isPublished,
        },
      );

  Future<Map<String, dynamic>> finalizeMatch({
    required String tournamentId,
    required String matchId,
    required String resultType,
    String? winnerTeamId,
    String? marginText,
  }) =>
      postJson(
        '/api/v1/tournaments/$tournamentId/matches/$matchId/finalize',
        authenticated: true,
        body: {
          'resultType': resultType,
          if (winnerTeamId != null) 'winnerTeamId': winnerTeamId,
          if (marginText != null) 'marginText': marginText,
        },
      );

  // --- Public Spectator Read-Only APIs (Phase 10 — NEVER sends Authorization header) ---
  Future<List<TournamentSummary>> listPublicTournaments({String? status}) async {
    final qs = status != null ? '?status=$status' : '';
    final json = await getJson('/api/v1/public/tournaments$qs', authenticated: false);
    final items = (json['items'] as List<dynamic>?) ?? const [];
    return items
        .map((e) => TournamentSummary.fromJson(e as Map<String, dynamic>))
        .toList(growable: false);
  }

  Future<Map<String, dynamic>> getPublicTournament(String tournamentId) =>
      getJson('/api/v1/public/tournaments/$tournamentId', authenticated: false);

  Future<List<dynamic>> listPublicMatches(String tournamentId, {String? status}) {
    final qs = status != null ? '?status=$status' : '';
    return getList('/api/v1/public/tournaments/$tournamentId/matches$qs', authenticated: false);
  }

  Future<Map<String, dynamic>> getPublicScorecard(String matchId) =>
      getJson('/api/v1/public/matches/$matchId/scorecard', authenticated: false);

  Future<List<dynamic>> getPublicCommentary(String matchId) =>
      getList('/api/v1/public/matches/$matchId/commentary', authenticated: false);

  Future<Map<String, dynamic>> getPublicStandings(String tournamentId) =>
      getJson('/api/v1/public/tournaments/$tournamentId/standings', authenticated: false);
}

/// Deduplicates WebSocket event envelopes by `eventId` and detects `sequenceNo` gaps
/// so apps fetch the authoritative REST snapshot after reconnect/missed events.
class RealtimeEventTracker {
  final Set<String> _seenEventIds = {};
  final Map<String, int> _lastSequenceByMatch = {};

  /// Returns `true` if event is new and should be applied, and sets `gapDetected`
  /// when a sequence gap requires refetching the REST snapshot.
  ({bool accept, bool gapDetected}) process(RealtimeEnvelope envelope) {
    if (_seenEventIds.contains(envelope.eventId)) {
      return (accept: false, gapDetected: false);
    }
    _seenEventIds.add(envelope.eventId);

    final prev = _lastSequenceByMatch[envelope.matchId];
    final gapDetected = prev != null && envelope.sequenceNo > prev + 1;
    if (prev == null || envelope.sequenceNo > prev) {
      _lastSequenceByMatch[envelope.matchId] = envelope.sequenceNo;
    }
    return (accept: true, gapDetected: gapDetected);
  }

  void reset() {
    _seenEventIds.clear();
    _lastSequenceByMatch.clear();
  }
}
