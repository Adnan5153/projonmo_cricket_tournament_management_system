import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:pcl_api_client/pcl_api_client.dart';
import 'package:pcl_domain/pcl_domain.dart';
import 'package:test/test.dart';

void main() {
  test('RealtimeEventTracker deduplicates eventId and flags sequenceNo gaps', () {
    final tracker = RealtimeEventTracker();
    final e1 = RealtimeEnvelope(
      eventId: 'ev-1',
      eventType: 'delivery.recorded',
      matchId: 'm-1',
      tournamentId: 't-1',
      sequenceNo: 1,
      occurredAt: DateTime.utc(2026, 12, 26),
      payload: const {},
    );
    final e3 = RealtimeEnvelope(
      eventId: 'ev-3',
      eventType: 'wicket.recorded',
      matchId: 'm-1',
      tournamentId: 't-1',
      sequenceNo: 3,
      occurredAt: DateTime.utc(2026, 12, 26),
      payload: const {},
    );

    expect(tracker.process(e1), (accept: true, gapDetected: false));
    expect(tracker.process(e1), (accept: false, gapDetected: false)); // dup ignored
    expect(tracker.process(e3), (accept: true, gapDetected: true)); // gap 1 -> 3!
  });

  test('PclApiClient omits Authorization on public calls and refreshes on 401', () async {
    int calls = 0;
    final store = AuthTokenStore()
      ..accessToken = 'expired-access'
      ..refreshToken = 'valid-refresh';

    final mockClient = MockClient((req) async {
      calls += 1;
      if (req.url.path == '/api/v1/public/tournaments') {
        expect(req.headers['Authorization'], isNull);
        return http.Response(jsonEncode({'items': []}), 200);
      }
      if (req.url.path == '/api/v1/auth/refresh') {
        return http.Response(
          jsonEncode({
            'accessToken': 'fresh-access',
            'refreshToken': 'fresh-refresh',
            'expiresInSeconds': 900,
            'user': {
              'id': 'u-1',
              'email': 'sa@pcl.local',
              'fullName': 'SA',
              'role': 'SUPER_ADMIN',
            },
          }),
          200,
        );
      }
      if (req.headers['Authorization'] == 'Bearer expired-access') {
        return http.Response(jsonEncode({'message': 'expired'}), 401);
      }
      expect(req.headers['Authorization'], 'Bearer fresh-access');
      return http.Response(jsonEncode([]), 200);
    });

    final api = PclApiClient(
      baseUrl: 'http://localhost:3001',
      httpClient: mockClient,
      tokenStore: store,
    );

    await api.getJson('/api/v1/public/tournaments', authenticated: false);
    final tournaments = await api.listTournaments();
    expect(tournaments, isEmpty);
    expect(store.accessToken, 'fresh-access');
    expect(calls, 4); // public + 401 + refresh + retried 200
  });

  test('PclApiClient.setBaseUrl normalizes trailing slashes and routes requests', () async {
    Uri? requestedUri;
    final mockClient = MockClient((req) async {
      requestedUri = req.url;
      expect(req.headers['Authorization'], isNull);
      return http.Response(jsonEncode({'status': 'ok'}), 200);
    });

    final api = PclApiClient(
      baseUrl: 'http://localhost:3001///',
      httpClient: mockClient,
    );
    expect(api.baseUrl, 'http://localhost:3001');

    api.setBaseUrl('  https://api.pcl.example///  ');
    expect(api.baseUrl, 'https://api.pcl.example');

    final health = await api.checkHealth();
    expect(health['status'], 'ok');
    expect(requestedUri.toString(), 'https://api.pcl.example/api/v1/health');
  });

  test('PclApiClient invokes onSessionExpired after clearing tokens when refresh fails on 401',
      () async {
    var expiredCount = 0;
    final store = AuthTokenStore()
      ..accessToken = 'expired-access'
      ..refreshToken = 'expired-refresh';

    final mockClient = MockClient((req) async {
      if (req.url.path == '/api/v1/auth/refresh') {
        return http.Response(jsonEncode({'message': 'invalid refresh'}), 401);
      }
      return http.Response(jsonEncode({'message': 'unauthorized'}), 401);
    });

    final api = PclApiClient(
      baseUrl: 'http://localhost:3001',
      httpClient: mockClient,
      tokenStore: store,
      onSessionExpired: () => expiredCount += 1,
    );

    await expectLater(api.listTournaments(), throwsA(isA<PclApiException>()));
    expect(store.accessToken, isNull);
    expect(store.refreshToken, isNull);
    expect(expiredCount, 1);
  });

  test('createTournament and updateTournament send strictly whitelisted DTO keys', () async {
    final capturedRequests = <({String method, String path, Map<String, dynamic> body})>[];

    final mockClient = MockClient((req) async {
      final decoded = jsonDecode(req.body) as Map<String, dynamic>;
      capturedRequests.add((method: req.method, path: req.url.path, body: decoded));
      return http.Response(
        jsonEncode({
          'id': 't-1',
          'name': decoded['name'] ?? 'PCL Winter T20',
          'slug': 'pcl-winter-t20',
          'status': 'UPCOMING',
          'isPublic': false,
          'defaultOvers': decoded['defaultOvers'] ?? 20,
          'format': 'GROUP_KNOCKOUT_FINAL',
          'defaultInningsCount': 2,
          'venuesJson': ['Mirpur', 'Sylhet'],
          'startDate': '2027-01-15T00:00:00.000Z',
          'endDate': '2027-02-05T00:00:00.000Z',
          'rulesJson': {'powerplayOvers': 6},
          '_count': {'teams': 4, 'matches': 6, 'adminAssignments': 2},
        }),
        200,
      );
    });

    final api = PclApiClient(
      baseUrl: 'http://localhost:3001',
      httpClient: mockClient,
      tokenStore: AuthTokenStore()..accessToken = 'valid',
    );

    final created = await api.createTournament(
      name: 'PCL Winter T20',
      slug: 'pcl-winter-t20',
      organizerName: 'Projonmo',
      startDate: DateTime.utc(2027, 1, 15),
      endDate: DateTime.utc(2027, 2, 5),
      venues: const ['Mirpur', 'Sylhet'],
      format: 'GROUP_KNOCKOUT_FINAL',
      defaultOvers: 20,
      defaultInningsCount: 2,
      rulesJson: const {'powerplayOvers': 6},
    );

    expect(created.venues, ['Mirpur', 'Sylhet']);
    expect(created.startDate, DateTime.utc(2027, 1, 15));
    expect(created.assignedAdminCount, 2);
    expect(capturedRequests.first.method, 'POST');
    expect(capturedRequests.first.body['createDefaultStages'], isTrue);
    expect(capturedRequests.first.body['format'], 'GROUP_KNOCKOUT_FINAL');

    await api.updateTournament(
      tournamentId: 't-1',
      name: 'PCL Winter T20 Updated',
      description: '',
      logoUrl: 'https://cdn.pcl.local/logo.png',
      venues: const [],
      defaultOvers: 16,
    );

    final patchBody = capturedRequests.last.body;
    expect(capturedRequests.last.method, 'PATCH');
    expect(capturedRequests.last.path, '/api/v1/tournaments/t-1');
    expect(patchBody.keys, unorderedEquals(['name', 'logoUrl', 'defaultOvers']));
    expect(patchBody.containsKey('slug'), isFalse);
    expect(patchBody.containsKey('format'), isFalse);
    expect(patchBody.containsKey('defaultInningsCount'), isFalse);
    expect(patchBody.containsKey('description'), isFalse);
    expect(patchBody.containsKey('venues'), isFalse);
  });

  test('listAuditEventsPage and TournamentSummary.fromJson handle pagination and venuesJson',
      () async {
    final mockClient = MockClient((req) async {
      expect(req.url.path, '/api/v1/audit');
      expect(req.url.queryParameters['page'], '1');
      expect(req.url.queryParameters['limit'], '25');
      expect(req.url.queryParameters['tournamentId'], 't-9');
      return http.Response(
        jsonEncode({
          'items': [
            {
              'id': 'a-1',
              'action': 'TOURNAMENT_CREATED',
              'entityType': 'Tournament',
              'entityId': 't-9',
              'occurredAt': '2026-12-26T12:00:00.000Z',
              'reason': 'Initial setup',
              'actor': {'fullName': 'Super Admin'},
            }
          ],
          'total': 40,
          'page': 1,
          'limit': 25,
        }),
        200,
      );
    });

    final api = PclApiClient(
      baseUrl: 'http://localhost:3001',
      httpClient: mockClient,
      tokenStore: AuthTokenStore()..accessToken = 'valid',
    );

    final page = await api.listAuditEventsPage(page: 1, limit: 25, tournamentId: 't-9');
    expect(page.items, hasLength(1));
    expect(page.total, 40);
    expect(page.hasMore, isTrue);

    final summary = TournamentSummary.fromJson({
      'id': 't-2',
      'name': 'Cup',
      'slug': 'cup',
      'status': 'UPCOMING',
      'isPublic': false,
      'defaultOvers': 10,
      'venues': ['Chattogram'],
      'startDate': 'not-a-date',
    });
    expect(summary.venues, ['Chattogram']);
    expect(summary.startDate, isNull);
  });
}
