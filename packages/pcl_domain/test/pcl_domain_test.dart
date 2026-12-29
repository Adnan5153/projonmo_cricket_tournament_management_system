import 'package:pcl_domain/pcl_domain.dart';
import 'package:test/test.dart';

void main() {
  test('formatOversFromBalls formats O.B accurately', () {
    expect(formatOversFromBalls(0), '0.0');
    expect(formatOversFromBalls(6), '1.0');
    expect(formatOversFromBalls(14), '2.2');
    expect(formatOversFromBalls(-3), '0.0');
  });

  test('AuthSession and TournamentSummary parse backend JSON safely', () {
    final session = AuthSession.fromJson({
      'accessToken': 'jwt-token',
      'refreshToken': 'refresh-token',
      'expiresInSeconds': 900,
      'user': {
        'id': 'u-1',
        'email': 'sa@pcl.local',
        'fullName': 'Super Admin',
        'role': 'SUPER_ADMIN',
      },
    });
    expect(session.user.role, UserRole.superAdmin);
    expect(session.expiresInSeconds, 900);

    final tournament = TournamentSummary.fromJson({
      'id': 't-1',
      'name': 'PCL 2026',
      'slug': 'pcl-2026',
      'status': 'ONGOING',
      'isPublic': true,
      'defaultOvers': 20,
      '_count': {'teams': 8, 'matches': 12},
    });
    expect(tournament.status, TournamentStatus.ongoing);
    expect(tournament.teamCount, 8);
    expect(tournament.matchCount, 12);
  });
}
