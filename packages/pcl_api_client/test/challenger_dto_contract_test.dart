import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:pcl_api_client/pcl_api_client.dart';
import 'package:pcl_domain/pcl_domain.dart';
import 'package:test/test.dart';

void main() {
  test('NestJS ValidationPipe forbidNonWhitelisted DTO contract differential',
      () async {
    const createTournamentWhitelist = <String>{
      'name',
      'slug',
      'description',
      'organizerName',
      'startDate',
      'endDate',
      'venues',
      'format',
      'defaultOvers',
      'defaultInningsCount',
      'rulesJson',
      'createDefaultStages',
    };
    const updateTournamentWhitelist = <String>{
      'name',
      'description',
      'organizerName',
      'logoUrl',
      'coverImageUrl',
      'startDate',
      'endDate',
      'venues',
      'defaultOvers',
      'rulesJson',
    };
    const updateTournamentStatusWhitelist = <String>{'status', 'isPublic'};
    const createAdminWhitelist = <String>{'email', 'fullName', 'password'};
    const updateAdminStatusWhitelist = <String>{'status', 'reason'};
    const assignPermissionsWhitelist = <String>{
      'isActive',
      'permissionKeys',
      'reason',
    };

    final captured = <({String method, String path, Map<String, dynamic> body})>[];
    final client = PclApiClient(
      baseUrl: 'http://localhost:3001',
      tokenStore: AuthTokenStore()..accessToken = 'valid-token',
      httpClient: MockClient((req) async {
        final body = req.body.isEmpty
            ? <String, dynamic>{}
            : jsonDecode(req.body) as Map<String, dynamic>;
        captured.add((method: req.method, path: req.url.path, body: body));

        if (req.url.path == '/api/v1/admins' && req.method == 'POST') {
          return http.Response(
            jsonEncode({
              'id': 'adm-1',
              'email': body['email'],
              'fullName': body['fullName'],
              'role': 'TOURNAMENT_ADMIN',
              'status': 'ACTIVE',
            }),
            201,
          );
        }
        if (req.url.path.endsWith('/status') && req.url.path.contains('/admins/')) {
          return http.Response(
            jsonEncode({
              'id': 'adm-1',
              'email': 'a@pcl.local',
              'fullName': 'Admin',
              'role': 'TOURNAMENT_ADMIN',
              'status': body['status'],
            }),
            200,
          );
        }
        if (req.method == 'PUT') {
          return http.Response(jsonEncode({'ok': true}), 200);
        }
        return http.Response(
          jsonEncode({
            'id': 't-1',
            'name': body['name'] ?? 'League',
            'slug': body['slug'] ?? 'league',
            'status': body['status'] ?? 'UPCOMING',
            'isPublic': body['isPublic'] ?? false,
            'defaultOvers': body['defaultOvers'] ?? 20,
          }),
          200,
        );
      }),
    );

    await client.createTournament(
      name: 'PCL Cup',
      slug: 'pcl-cup',
      organizerName: '',
      description: '',
      defaultOvers: 20,
      venues: const [],
      format: 'GROUP_KNOCKOUT_FINAL',
      defaultInningsCount: 2,
    );
    await client.updateTournament(
      tournamentId: 't-1',
      name: 'PCL Cup 2',
      description: '',
      organizerName: '',
      logoUrl: '',
      coverImageUrl: '',
      venues: const [],
      defaultOvers: 15,
      rulesJson: const {'superOverOnTie': true},
    );
    await client.updateTournamentStatus(
      tournamentId: 't-1',
      status: TournamentStatus.ongoing,
      isPublic: true,
    );
    await client.createAdmin(
      email: 'ta@pcl.local',
      fullName: 'Tariq',
      password: 'StrongPassword123',
    );
    await client.updateAdminStatus(
      userId: 'adm-1',
      status: UserStatus.suspended,
      reason: '',
    );
    await client.assignTournamentPermissions(
      tournamentId: 't-1',
      userId: 'adm-1',
      isActive: true,
      permissionKeys: const ['scoring.record'],
      reason: '',
    );

    expect(captured, hasLength(6));
    expect(captured[0].body.keys.toSet().difference(createTournamentWhitelist), isEmpty);
    expect(captured[0].body.containsKey('organizerName'), isFalse);
    expect(captured[0].body.containsKey('description'), isFalse);
    expect(captured[0].body.containsKey('startDate'), isFalse);
    expect(captured[0].body.containsKey('endDate'), isFalse);

    expect(captured[1].body.keys.toSet().difference(updateTournamentWhitelist), isEmpty);
    expect(captured[1].body.containsKey('logoUrl'), isFalse);
    expect(captured[1].body.containsKey('coverImageUrl'), isFalse);
    expect(captured[1].body.containsKey('description'), isFalse);

    expect(captured[2].body.keys.toSet().difference(updateTournamentStatusWhitelist), isEmpty);
    expect(captured[3].body.keys.toSet().difference(createAdminWhitelist), isEmpty);
    expect(captured[4].body.keys.toSet().difference(updateAdminStatusWhitelist), isEmpty);
    expect(captured[4].body.containsKey('reason'), isFalse);
    expect(captured[5].body.keys.toSet().difference(assignPermissionsWhitelist), isEmpty);
    expect(captured[5].body.containsKey('reason'), isFalse);
  });
}
