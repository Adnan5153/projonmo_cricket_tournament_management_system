import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pcl_design_system/pcl_design_system.dart';

double _channelLinear(double c) =>
    c <= 0.03928 ? c / 12.92 : math.pow((c + 0.055) / 1.055, 2.4).toDouble();

double _luminance(Color color) {
  final r = _channelLinear(color.r);
  final g = _channelLinear(color.g);
  final b = _channelLinear(color.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

Color _compositeOver(Color fg, Color bg) {
  final a = fg.a;
  return Color.from(
    alpha: 1.0,
    red: fg.r * a + bg.r * (1 - a),
    green: fg.g * a + bg.g * (1 - a),
    blue: fg.b * a + bg.b * (1 - a),
  );
}

double _contrastRatio(Color fg, Color bg) {
  final effectiveFg = fg.a < 1.0 ? _compositeOver(fg, bg) : fg;
  final l1 = _luminance(effectiveFg);
  final l2 = _luminance(bg);
  final bright = math.max(l1, l2);
  final dark = math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

void main() {
  group('PclTheme & Stepper contrast (R3.2)', () {
    testWidgets('Material Stepper step numbers 1-6 have >= 4.5:1 contrast in PclTheme.dark()',
        (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: PclTheme.dark(),
          home: Scaffold(
            body: SingleChildScrollView(
              child: Stepper(
                currentStep: 1,
                steps: [
                  for (var i = 0; i < 6; i++)
                    Step(
                      title: Text('Step ${i + 1}'),
                      isActive: i <= 1,
                      content: const SizedBox.shrink(),
                    ),
                ],
              ),
            ),
          ),
        ),
      );
      await tester.pump();

      for (var i = 1; i <= 6; i++) {
        final textFinder = find.text('$i');
        expect(textFinder, findsOneWidget);
        final textWidget = tester.widget<Text>(textFinder);
        final fg = textWidget.style?.color ?? Colors.white;

        final circleFinder = find.ancestor(
          of: textFinder,
          matching: find.byType(AnimatedContainer),
        );
        final container = tester.widget<AnimatedContainer>(circleFinder.first);
        final decoration = container.decoration! as BoxDecoration;
        final bg = decoration.color!;

        expect(
          _contrastRatio(fg, bg),
          greaterThanOrEqualTo(4.5),
          reason: 'Stepper badge $i fg=$fg on bg=$bg should have >= 4.5:1 contrast',
        );
      }
    });

    test('PclStepCircleBadge resolves >= 4.5:1 contrast in Light and Dark mode', () {
      for (final brightness in Brightness.values) {
        for (final state in [
          (active: true, completed: false),
          (active: false, completed: true),
          (active: false, completed: false),
        ]) {
          final colors = PclStepCircleBadge.resolveColors(
            brightness: brightness,
            active: state.active,
            completed: state.completed,
          );
          expect(
            _contrastRatio(colors.fg, colors.bg),
            greaterThanOrEqualTo(4.5),
            reason:
                '$brightness active=${state.active} completed=${state.completed} must have >= 4.5:1 contrast',
          );
        }
      }
    });

    testWidgets('PclWizardStepBar renders 6 steps and invokes onStepSelected',
        (tester) async {
      int? tappedIndex;
      await tester.pumpWidget(
        MaterialApp(
          theme: PclTheme.dark(),
          home: Scaffold(
            body: PclWizardStepBar(
              steps: const ['Info', 'Brand', 'Format', 'Rules', 'Admins', 'Review'],
              currentIndex: 2,
              onStepSelected: (i) => tappedIndex = i,
            ),
          ),
        ),
      );

      expect(find.text('1. Info'), findsOneWidget);
      expect(find.text('3. Format'), findsOneWidget);
      expect(find.text('6. Review'), findsOneWidget);

      await tester.tap(find.text('5. Admins'));
      await tester.pump();
      expect(tappedIndex, 4);
    });
  });

  group('PclSplashView', () {
    testWidgets('renders Stitch elements and triggers callbacks', (tester) async {
      var continued = false;
      var langToggled = false;
      var themeToggled = false;

      await tester.pumpWidget(
        MaterialApp(
          theme: PclTheme.dark(),
          home: PclSplashView(
            title: 'PCL',
            subtitle: 'Projonmo Cricket League',
            seasonBadge: 'Season 2026',
            tagline: 'Every Run. Every Wicket. Every Moment.',
            footerText: 'Live Scores · Broadcasts · Tournament Stats',
            continueLabel: 'Enter Match Center',
            onContinue: () => continued = true,
            isBangla: false,
            isDark: true,
            onToggleLanguage: () => langToggled = true,
            onToggleTheme: () => themeToggled = true,
          ),
        ),
      );

      expect(find.text('SEASON 2026'), findsOneWidget);
      expect(find.text('PCL'), findsOneWidget);
      expect(find.text('Projonmo Cricket League'), findsOneWidget);
      expect(find.text('Every Run. Every Wicket. Every Moment.'), findsOneWidget);
      expect(find.text('Live Scores · Broadcasts · Tournament Stats'), findsOneWidget);
      expect(find.text('EN'), findsOneWidget);

      await tester.tap(find.text('EN'));
      await tester.tap(find.byIcon(Icons.light_mode_outlined));
      await tester.tap(find.text('Enter Match Center'));
      await tester.pump();

      expect(langToggled, isTrue);
      expect(themeToggled, isTrue);
      expect(continued, isTrue);
    });
  });

  group('PclDialogs', () {
    testWidgets('confirm returns true on confirm tap and false on cancel tap',
        (tester) async {
      bool? result;
      await tester.pumpWidget(
        MaterialApp(
          theme: PclTheme.light(),
          home: Builder(
            builder: (context) => Scaffold(
              body: TextButton(
                onPressed: () async {
                  result = await PclDialogs.confirm(
                    context,
                    title: 'Archive Tournament?',
                    message: 'This hides it from public discovery.',
                    confirmLabel: 'Archive',
                    cancelLabel: 'Keep',
                    destructive: true,
                    icon: Icons.archive_outlined,
                  );
                },
                child: const Text('Open'),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('Open'));
      await tester.pumpAndSettle();
      expect(find.text('Archive Tournament?'), findsOneWidget);
      expect(find.byIcon(Icons.archive_outlined), findsOneWidget);

      await tester.tap(find.text('Archive'));
      await tester.pumpAndSettle();
      expect(result, isTrue);

      await tester.tap(find.text('Open'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Keep'));
      await tester.pumpAndSettle();
      expect(result, isFalse);
    });

    testWidgets('showPermissionPrompt renders Allow and Don\'t Allow callbacks',
        (tester) async {
      var allowed = false;
      var denied = false;
      await tester.pumpWidget(
        MaterialApp(
          theme: PclTheme.light(),
          home: Builder(
            builder: (context) => Scaffold(
              body: TextButton(
                onPressed: () {
                  PclDialogs.showPermissionPrompt(
                    context,
                    icon: Icons.photo_camera_outlined,
                    title: 'Camera Access Required',
                    description: 'Needed for Live Broadcast video stream',
                    buttonLabel: 'Allow Camera',
                    denyLabel: "Don't Allow",
                    onAllow: () => allowed = true,
                    onDeny: () => denied = true,
                  );
                },
                child: const Text('Prompt'),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('Prompt'));
      await tester.pumpAndSettle();
      expect(find.text('Camera Access Required'), findsOneWidget);
      await tester.tap(find.text('Allow Camera'));
      await tester.pumpAndSettle();
      expect(allowed, isTrue);

      await tester.tap(find.text('Prompt'));
      await tester.pumpAndSettle();
      await tester.tap(find.text("Don't Allow"));
      await tester.pumpAndSettle();
      expect(denied, isTrue);
    });
  });

  group('Global states (PclSyncBanner, PclSkeletonCard, PclEmptyState, PclErrorBanner)', () {
    testWidgets('PclSyncBanner renders all 5 states and handles retry', (tester) async {
      var retried = 0;
      await tester.pumpWidget(
        MaterialApp(
          theme: PclTheme.light(),
          home: Scaffold(
            body: Column(
              children: [
                PclSyncBanner(
                  status: PclSyncStatus.disconnected,
                  message: 'Network Disconnected',
                  onRetry: () => retried += 1,
                ),
                const PclSyncBanner(
                  status: PclSyncStatus.offlineQueued,
                  message: '4 balls saved locally',
                  trailingLabel: 'Queued',
                ),
                const PclSyncBanner(
                  status: PclSyncStatus.syncing,
                  message: 'Synchronization in progress',
                  trailingLabel: '75%',
                ),
                const PclSyncBanner(
                  status: PclSyncStatus.synced,
                  message: 'Synchronization completed',
                  trailingLabel: 'Up to date',
                ),
                PclSyncBanner(
                  status: PclSyncStatus.failed,
                  message: 'Synchronization failed',
                  onRetry: () => retried += 1,
                ),
              ],
            ),
          ),
        ),
      );

      expect(find.text('Network Disconnected'), findsOneWidget);
      expect(find.text('Queued'), findsOneWidget);
      expect(find.text('75%'), findsOneWidget);
      expect(find.text('Up to date'), findsOneWidget);
      expect(find.text('Synchronization failed'), findsOneWidget);

      await tester.tap(find.text('Retry').first);
      await tester.tap(find.text('Retry').last);
      await tester.pump();
      expect(retried, 2);
    });

    testWidgets('PclSkeletonCard renders with pump() and respects disableAnimations',
        (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: PclTheme.dark(),
          home: const MediaQuery(
            data: MediaQueryData(disableAnimations: false),
            child: Scaffold(
              body: Column(
                children: [
                  PclSkeletonCard(height: 60),
                  SizedBox(height: 8),
                  PclSkeletonCard(height: 110, structured: true),
                ],
              ),
            ),
          ),
        ),
      );
      await tester.pump(const Duration(milliseconds: 200));
      expect(find.byType(PclSkeletonCard), findsNWidgets(2));

      await tester.pumpWidget(
        MaterialApp(
          theme: PclTheme.dark(),
          home: const MediaQuery(
            data: MediaQueryData(disableAnimations: true),
            child: Scaffold(
              body: PclSkeletonCard(height: 110, structured: true),
            ),
          ),
        ),
      );
      await tester.pump();
      expect(find.byType(PclSkeletonCard), findsOneWidget);
    });

    testWidgets('PclEmptyState compact and PclErrorBanner titled render cleanly',
        (tester) async {
      var actionPressed = false;
      var retried = false;

      await tester.pumpWidget(
        MaterialApp(
          theme: PclTheme.light(),
          home: Scaffold(
            body: Column(
              children: [
                PclErrorBanner(
                  title: 'Broadcast Connection Error',
                  message: 'Uplink dropped (0.2 Mbps).',
                  icon: Icons.videocam_off_outlined,
                  retryLabel: 'Reconnect',
                  onRetry: () => retried = true,
                ),
                const SizedBox(height: 12),
                PclEmptyState(
                  icon: Icons.emoji_events_outlined,
                  title: 'Empty Tournament',
                  message: 'No tournaments created yet',
                  compact: true,
                  actionLabel: 'Create',
                  onAction: () => actionPressed = true,
                ),
              ],
            ),
          ),
        ),
      );

      expect(find.text('Broadcast Connection Error'), findsOneWidget);
      expect(find.text('Empty Tournament'), findsOneWidget);

      await tester.tap(find.text('Reconnect'));
      await tester.tap(find.text('Create'));
      await tester.pump();

      expect(retried, isTrue);
      expect(actionPressed, isTrue);
    });
  });
}
