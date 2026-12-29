import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'theme.dart';
import 'tokens.dart';

/// Circular team crest avatar matching Stitch `DHS` / `CGR` badges.
class PclTeamAvatar extends StatelessWidget {
  const PclTeamAvatar({
    super.key,
    required this.code,
    this.size = 40,
    this.highlighted = false,
  });

  final String code;
  final double size;
  final bool highlighted;

  @override
  Widget build(BuildContext context) {
    final bg = highlighted ? PclColors.darkPrimaryContainer : PclColors.darkSurfaceContainerHigh;
    final fg = highlighted ? PclColors.darkOnPrimaryContainer : Colors.white;
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: bg,
        shape: BoxShape.circle,
        border: Border.all(
          color: highlighted ? PclColors.primaryGreen : PclColors.darkOutlineVariant,
          width: highlighted ? 1.5 : 1,
        ),
      ),
      alignment: Alignment.center,
      child: Text(
        code.length > 3 ? code.substring(0, 3).toUpperCase() : code.toUpperCase(),
        style: TextStyle(
          color: fg,
          fontSize: size * 0.28,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.3,
        ),
      ),
    );
  }
}

/// Circular ball-by-ball chip matching Stitch `1 4 0 W 6` strip.
class PclBallChip extends StatelessWidget {
  const PclBallChip({super.key, required this.token, this.size = 32});
  final String token;
  final double size;

  @override
  Widget build(BuildContext context) {
    final upper = token.toUpperCase();
    final isSix = upper == '6' || upper.endsWith('+6');
    final isFour = upper == '4' || upper.endsWith('+4');
    final isWicket = upper.contains('W') && upper != 'WD';
    final isExtra = upper.startsWith('WD') || upper.startsWith('NB') || upper.endsWith('B');

    final Color bg;
    final Color fg;
    if (isSix) {
      bg = PclColors.primaryGreen;
      fg = PclColors.darkBackground;
    } else if (isFour) {
      bg = PclColors.primaryGreen.withValues(alpha: 0.18);
      fg = PclColors.primaryDarkGreen;
    } else if (isWicket) {
      bg = PclColors.error.withValues(alpha: 0.18);
      fg = PclColors.error;
    } else if (isExtra) {
      bg = PclColors.warning.withValues(alpha: 0.20);
      fg = const Color(0xFFB46900);
    } else {
      bg = Theme.of(context).colorScheme.outlineVariant.withValues(alpha: 0.45);
      fg = Theme.of(context).colorScheme.onSurface;
    }

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          constraints: BoxConstraints(minWidth: size, minHeight: size),
          padding: const EdgeInsets.symmetric(horizontal: 6),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(PclRadii.full),
          ),
          alignment: Alignment.center,
          child: Text(
            token,
            style: PclTheme.tabular(
              TextStyle(color: fg, fontSize: 12, fontWeight: FontWeight.w800),
            ),
          ),
        ),
      ],
    );
  }
}

/// Dark navy broadcast-grade scoreboard hero matching Stitch `live_match_center` / `live_scoring`.
class PclScoreHeroCard extends StatelessWidget {
  const PclScoreHeroCard({
    super.key,
    required this.headerLabel,
    required this.battingTeamCode,
    required this.battingTeamName,
    required this.scoreText,
    required this.oversText,
    required this.bowlingTeamCode,
    required this.bowlingTeamName,
    required this.bowlingSummary,
    required this.statusLine,
    this.metaRight,
    this.onTap,
  });

  final String headerLabel;
  final String battingTeamCode;
  final String battingTeamName;
  final String scoreText;
  final String oversText;
  final String bowlingTeamCode;
  final String bowlingTeamName;
  final String bowlingSummary;
  final String statusLine;
  final String? metaRight;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: PclColors.deepNavy,
      borderRadius: BorderRadius.circular(PclRadii.lg),
      child: InkWell(
        borderRadius: BorderRadius.circular(PclRadii.lg),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(PclSpacing.lg),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(PclRadii.lg),
            border: Border.all(color: PclColors.darkOutlineVariant),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      headerLabel.toUpperCase(),
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: PclColors.darkOnSurfaceVariant,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.4,
                      ),
                    ),
                  ),
                  if (metaRight != null)
                    Text(
                      metaRight!,
                      style: PclTheme.tabular(
                        const TextStyle(color: PclColors.darkOnSurfaceVariant, fontSize: 11, fontWeight: FontWeight.w700),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: PclSpacing.md),
              Row(
                children: [
                  PclTeamAvatar(code: battingTeamCode, size: 42, highlighted: true),
                  const SizedBox(width: PclSpacing.md),
                  Expanded(
                    child: Text(
                      battingTeamName,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700),
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        scoreText,
                        style: PclTheme.tabular(
                          const TextStyle(color: Colors.white, fontSize: 30, fontWeight: FontWeight.w800, height: 1.05),
                        ),
                      ),
                      Text(
                        oversText,
                        style: PclTheme.tabular(
                          const TextStyle(color: PclColors.darkOnSurfaceVariant, fontSize: 12, fontWeight: FontWeight.w600),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: PclSpacing.sm),
              const Divider(color: PclColors.darkOutlineVariant, height: 1),
              const SizedBox(height: PclSpacing.sm),
              Row(
                children: [
                  PclTeamAvatar(code: bowlingTeamCode, size: 24),
                  const SizedBox(width: PclSpacing.sm),
                  Expanded(
                    child: Text(
                      bowlingTeamName,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(color: PclColors.darkOnSurfaceVariant, fontSize: 13),
                    ),
                  ),
                  Text(
                    bowlingSummary,
                    style: PclTheme.tabular(
                      const TextStyle(color: PclColors.darkOnSurfaceVariant, fontSize: 13, fontWeight: FontWeight.w600),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: PclSpacing.sm),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(horizontal: PclSpacing.md, vertical: PclSpacing.sm),
                decoration: BoxDecoration(
                  color: PclColors.darkBackground.withValues(alpha: 0.6),
                  borderRadius: BorderRadius.circular(PclRadii.base),
                ),
                child: Text(
                  statusLine,
                  style: const TextStyle(color: PclColors.primaryGreen, fontSize: 12, fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Top AppBar matching Stitch `PCL` header with `EN/BN` pill & theme icon.
class PclHeaderActions extends StatelessWidget {
  const PclHeaderActions({
    super.key,
    required this.isBangla,
    required this.isDark,
    required this.onToggleLanguage,
    required this.onToggleTheme,
  });

  final bool isBangla;
  final bool isDark;
  final VoidCallback onToggleLanguage;
  final VoidCallback onToggleTheme;

  @override
  Widget build(BuildContext context) {
    final border = Theme.of(context).colorScheme.outlineVariant;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        InkWell(
          borderRadius: BorderRadius.circular(PclRadii.full),
          onTap: onToggleLanguage,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(PclRadii.full),
              border: Border.all(color: border),
            ),
            child: Text(
              isBangla ? 'BN' : 'EN',
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
            ),
          ),
        ),
        const SizedBox(width: 6),
        IconButton(
          onPressed: onToggleTheme,
          icon: Icon(isDark ? Icons.light_mode_outlined : Icons.dark_mode_outlined, size: 20),
          tooltip: isDark ? 'Light mode' : 'Dark mode',
        ),
        const SizedBox(width: 4),
      ],
    );
  }
}

/// Shared Stitch screen: `pcl_splash_screen`.
class PclSplashView extends StatelessWidget {
  const PclSplashView({
    super.key,
    required this.title,
    required this.subtitle,
    this.seasonBadge,
    this.tagline,
    this.footerText,
    this.showSpinner = true,
    this.continueLabel,
    this.onContinue,
    this.isBangla,
    this.isDark,
    this.onToggleLanguage,
    this.onToggleTheme,
  });

  final String title;
  final String subtitle;
  final String? seasonBadge;
  final String? tagline;
  final String? footerText;
  final bool showSpinner;
  final String? continueLabel;
  final VoidCallback? onContinue;
  final bool? isBangla;
  final bool? isDark;
  final VoidCallback? onToggleLanguage;
  final VoidCallback? onToggleTheme;

  @override
  Widget build(BuildContext context) {
    final dark = isDark ?? true;
    final bg = dark ? PclColors.darkBackground : PclColors.lightBackground;
    final surface = dark ? PclColors.darkSurface : PclColors.lightSurface;
    final crestBg = dark ? PclColors.darkSurface : PclColors.deepNavy;
    final border = dark ? PclColors.darkOutlineVariant : PclColors.lightOutlineVariant;
    final titleColor = dark ? PclColors.darkOnSurface : PclColors.lightOnSurface;
    final subtitleColor =
        dark ? PclColors.darkOnSurfaceVariant : PclColors.lightOnSurfaceVariant;
    final pillBg =
        dark ? PclColors.darkPrimaryContainer : PclColors.lightPrimaryContainer;
    final pillFg =
        dark ? PclColors.darkOnPrimaryContainer : PclColors.lightOnPrimaryContainer;
    final hasTopBar =
        seasonBadge != null || onToggleLanguage != null || onToggleTheme != null;

    return Scaffold(
      backgroundColor: bg,
      body: Stack(
        children: [
          Positioned.fill(
            child: IgnorePointer(
              child: CustomPaint(
                painter: _PitchStadiumPainter(
                  pitchColor: PclColors.primaryGreen.withValues(alpha: 0.16),
                  ringColor: PclColors.secondaryText.withValues(alpha: 0.16),
                ),
              ),
            ),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: PclSpacing.pageMargin,
                vertical: PclSpacing.xl,
              ),
              child: Column(
                children: [
                  if (hasTopBar)
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        if (seasonBadge != null)
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 5,
                            ),
                            decoration: BoxDecoration(
                              color: dark
                                  ? PclColors.darkSurface
                                  : PclColors.lightSurfaceContainer,
                              borderRadius: BorderRadius.circular(PclRadii.full),
                              border: Border.all(color: border),
                            ),
                            child: Text(
                              seasonBadge!.toUpperCase(),
                              style: TextStyle(
                                color: subtitleColor,
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 0.4,
                              ),
                            ),
                          )
                        else
                          const SizedBox.shrink(),
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            if (onToggleLanguage != null)
                              InkWell(
                                borderRadius: BorderRadius.circular(PclRadii.full),
                                onTap: onToggleLanguage,
                                child: Container(
                                  constraints: const BoxConstraints(minHeight: 36),
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                    vertical: 8,
                                  ),
                                  decoration: BoxDecoration(
                                    color: surface,
                                    borderRadius: BorderRadius.circular(PclRadii.full),
                                    border: Border.all(color: border),
                                  ),
                                  child: Text(
                                    (isBangla ?? false) ? 'BN' : 'EN',
                                    style: TextStyle(
                                      color: titleColor,
                                      fontSize: 12,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ),
                            if (onToggleLanguage != null && onToggleTheme != null)
                              const SizedBox(width: PclSpacing.sm),
                            if (onToggleTheme != null)
                              InkWell(
                                borderRadius: BorderRadius.circular(PclRadii.full),
                                onTap: onToggleTheme,
                                child: Container(
                                  width: 36,
                                  height: 36,
                                  decoration: BoxDecoration(
                                    color: surface,
                                    shape: BoxShape.circle,
                                    border: Border.all(color: border),
                                  ),
                                  alignment: Alignment.center,
                                  child: Icon(
                                    dark
                                        ? Icons.light_mode_outlined
                                        : Icons.dark_mode_outlined,
                                    size: 18,
                                    color: titleColor,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                  const Spacer(),
                  Container(
                    width: 96,
                    height: 96,
                    decoration: BoxDecoration(
                      color: crestBg,
                      borderRadius: BorderRadius.circular(PclRadii.xl),
                      border: Border.all(color: border, width: 1.5),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: dark ? 0.35 : 0.08),
                          blurRadius: 18,
                          offset: const Offset(0, 8),
                        ),
                      ],
                    ),
                    alignment: Alignment.center,
                    child: const SizedBox(
                      width: 56,
                      height: 56,
                      child: CustomPaint(painter: _ShieldStumpsPainter()),
                    ),
                  ),
                  const SizedBox(height: PclSpacing.lg),
                  Text(
                    title,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: titleColor,
                      fontSize: 34,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.75,
                    ),
                  ),
                  const SizedBox(height: PclSpacing.xs),
                  Text(
                    subtitle,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: subtitleColor,
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  if (tagline != null) ...[
                    const SizedBox(height: PclSpacing.lg),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color: pillBg,
                        borderRadius: BorderRadius.circular(PclRadii.full),
                      ),
                      child: Text(
                        tagline!,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: pillFg,
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                  const Spacer(),
                  if (continueLabel != null && onContinue != null)
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton(
                        onPressed: onContinue,
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(continueLabel!),
                            const SizedBox(width: PclSpacing.sm),
                            const Icon(Icons.arrow_forward_rounded, size: 20),
                          ],
                        ),
                      ),
                    )
                  else if (showSpinner)
                    const SizedBox(
                      width: 28,
                      height: 28,
                      child: CircularProgressIndicator(
                        color: PclColors.primaryGreen,
                        strokeWidth: 2.5,
                      ),
                    ),
                  if (footerText != null) ...[
                    const SizedBox(height: PclSpacing.md),
                    Text(
                      footerText!,
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: subtitleColor,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        letterSpacing: 0.2,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PitchStadiumPainter extends CustomPainter {
  const _PitchStadiumPainter({
    required this.pitchColor,
    required this.ringColor,
  });

  final Color pitchColor;
  final Color ringColor;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final outerRadius = math.min(size.width, size.height) * 0.62;
    final innerRadius = outerRadius * 0.62;

    // Dashed outer boundary
    final dashedPaint = Paint()
      ..color = pitchColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2;
    const dashCount = 48;
    const step = (2 * math.pi) / dashCount;
    for (int i = 0; i < dashCount; i += 2) {
      canvas.drawArc(
        Rect.fromCircle(center: center, radius: outerRadius),
        i * step,
        step * 0.65,
        false,
        dashedPaint,
      );
    }

    // Inner 30-yard circle
    final ringPaint = Paint()
      ..color = ringColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    canvas.drawCircle(center, innerRadius, ringPaint);

    // Center pitch rectangle & crease lines
    final pitchW = math.min(64.0, size.width * 0.18);
    final pitchH = math.min(264.0, size.height * 0.34);
    final pitchRect = Rect.fromCenter(center: center, width: pitchW, height: pitchH);
    canvas.drawRRect(
      RRect.fromRectAndRadius(pitchRect, const Radius.circular(4)),
      dashedPaint,
    );
    final creaseHalfW = pitchW * 0.78;
    canvas.drawLine(
      Offset(center.dx - creaseHalfW, pitchRect.top + 32),
      Offset(center.dx + creaseHalfW, pitchRect.top + 32),
      ringPaint,
    );
    canvas.drawLine(
      Offset(center.dx - creaseHalfW, pitchRect.bottom - 32),
      Offset(center.dx + creaseHalfW, pitchRect.bottom - 32),
      ringPaint,
    );
  }

  @override
  bool shouldRepaint(covariant _PitchStadiumPainter oldDelegate) =>
      oldDelegate.pitchColor != pitchColor || oldDelegate.ringColor != ringColor;
}

class _ShieldStumpsPainter extends CustomPainter {
  const _ShieldStumpsPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final shieldPath = Path()
      ..moveTo(w * 0.5, h * 0.08)
      ..lineTo(w * 0.16, h * 0.23)
      ..lineTo(w * 0.16, h * 0.48)
      ..cubicTo(w * 0.16, h * 0.70, w * 0.31, h * 0.88, w * 0.5, h * 0.94)
      ..cubicTo(w * 0.69, h * 0.88, w * 0.84, h * 0.70, w * 0.84, h * 0.48)
      ..lineTo(w * 0.84, h * 0.23)
      ..close();

    canvas.drawPath(
      shieldPath,
      Paint()
        ..color = PclColors.primaryGreen
        ..style = PaintingStyle.fill,
    );

    final stumpPaint = Paint()
      ..color = PclColors.darkBackground
      ..style = PaintingStyle.fill;

    // Bail
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(w * 0.33, h * 0.26, w * 0.34, h * 0.055),
        const Radius.circular(2),
      ),
      stumpPaint,
    );
    // 3 stumps
    for (final x in [0.355, 0.467, 0.579]) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(w * x, h * 0.30, w * 0.066, h * 0.38),
          const Radius.circular(2),
        ),
        stumpPaint,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _ShieldStumpsPainter oldDelegate) => false;
}

/// Shared Stitch screen components: `global_empty_offline_sync_states`.
class PclSkeletonCard extends StatefulWidget {
  const PclSkeletonCard({
    super.key,
    this.height = 88,
    this.structured = false,
  });

  final double height;
  final bool structured;

  @override
  State<PclSkeletonCard> createState() => _PclSkeletonCardState();
}

class _PclSkeletonCardState extends State<PclSkeletonCard>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
      value: 0.65,
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final disableAnimations = MediaQuery.disableAnimationsOf(context);
    if (disableAnimations) {
      _controller.stop();
      _controller.value = 0.65;
    } else if (!_controller.isAnimating) {
      _controller.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final fill = scheme.surfaceContainerHigh.withValues(alpha: 0.75);

    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        final opacity = MediaQuery.disableAnimationsOf(context)
            ? 0.65
            : 0.45 + (_controller.value * 0.45);
        return Opacity(opacity: opacity, child: child);
      },
      child: widget.structured
          ? Container(
              width: double.infinity,
              constraints: BoxConstraints(minHeight: widget.height),
              padding: const EdgeInsets.all(PclSpacing.md),
              decoration: BoxDecoration(
                color: scheme.surface,
                borderRadius: BorderRadius.circular(PclRadii.lg),
                border: Border.all(color: scheme.outlineVariant),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(
                        width: 96,
                        height: 12,
                        decoration: BoxDecoration(
                          color: fill,
                          borderRadius: BorderRadius.circular(PclRadii.sm),
                        ),
                      ),
                      Container(
                        width: 48,
                        height: 16,
                        decoration: BoxDecoration(
                          color: fill,
                          borderRadius: BorderRadius.circular(PclRadii.full),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: PclSpacing.md),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 32,
                            height: 32,
                            decoration: BoxDecoration(
                              color: fill,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: PclSpacing.sm),
                          Container(
                            width: 112,
                            height: 16,
                            decoration: BoxDecoration(
                              color: fill,
                              borderRadius: BorderRadius.circular(PclRadii.sm),
                            ),
                          ),
                        ],
                      ),
                      Container(
                        width: 64,
                        height: 20,
                        decoration: BoxDecoration(
                          color: fill,
                          borderRadius: BorderRadius.circular(PclRadii.sm),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: PclSpacing.md),
                  Container(
                    width: 160,
                    height: 12,
                    decoration: BoxDecoration(
                      color: fill,
                      borderRadius: BorderRadius.circular(PclRadii.sm),
                    ),
                  ),
                ],
              ),
            )
          : Container(
              height: widget.height,
              width: double.infinity,
              decoration: BoxDecoration(
                color: scheme.outlineVariant.withValues(alpha: 0.35),
                borderRadius: BorderRadius.circular(PclRadii.md),
              ),
            ),
    );
  }
}

class PclOfflineBanner extends StatelessWidget {
  const PclOfflineBanner({
    super.key,
    required this.message,
    this.onRetry,
    this.retryLabel = 'Retry',
    this.icon = Icons.wifi_off_rounded,
    this.isError = false,
  });

  final String message;
  final VoidCallback? onRetry;
  final String retryLabel;
  final IconData icon;
  final bool isError;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = scheme.brightness == Brightness.dark;
    final bg = isError
        ? scheme.errorContainer
        : (isDark
            ? PclColors.darkWarningContainer
            : PclColors.lightWarningContainer);
    final fg = isError
        ? scheme.onErrorContainer
        : (isDark
            ? PclColors.darkOnWarningContainer
            : PclColors.lightOnWarningContainer);
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(
        horizontal: PclSpacing.md,
        vertical: PclSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(PclRadii.md),
        border: isError
            ? null
            : Border.all(color: PclColors.warning.withValues(alpha: 0.45)),
      ),
      child: Row(
        children: [
          Icon(icon, color: isError ? fg : PclColors.warning, size: 18),
          const SizedBox(width: PclSpacing.sm),
          Expanded(
            child: Text(
              message,
              style: TextStyle(
                color: fg,
                fontSize: 12,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          if (onRetry != null)
            TextButton(
              onPressed: onRetry,
              style: TextButton.styleFrom(
                foregroundColor: fg,
                minimumSize: const Size(0, 32),
                padding: const EdgeInsets.symmetric(horizontal: 8),
              ),
              child: Text(retryLabel),
            ),
        ],
      ),
    );
  }
}

enum PclSyncStatus {
  disconnected,
  offlineQueued,
  syncing,
  synced,
  failed,
}

class PclSyncBanner extends StatelessWidget {
  const PclSyncBanner({
    super.key,
    required this.status,
    required this.message,
    this.trailingLabel,
    this.onRetry,
    this.retryLabel = 'Retry',
  });

  final PclSyncStatus status;
  final String message;
  final String? trailingLabel;
  final VoidCallback? onRetry;
  final String retryLabel;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = scheme.brightness == Brightness.dark;

    final Color bg;
    final Color fg;
    final IconData icon;
    Color? borderColor;
    Color? trailingColor;

    switch (status) {
      case PclSyncStatus.disconnected:
        bg = scheme.errorContainer;
        fg = scheme.onErrorContainer;
        icon = Icons.wifi_off_rounded;
      case PclSyncStatus.offlineQueued:
        bg = isDark
            ? PclColors.darkSurfaceContainerHigh
            : PclColors.lightWarningContainer;
        fg = isDark
            ? PclColors.warning
            : PclColors.lightOnWarningContainer;
        icon = Icons.cloud_off_rounded;
      case PclSyncStatus.syncing:
        bg = scheme.surfaceContainer;
        fg = scheme.onSurface;
        borderColor = scheme.outlineVariant;
        icon = Icons.sync_rounded;
        trailingColor = isDark ? PclColors.primaryGreen : PclColors.primary40;
      case PclSyncStatus.synced:
        bg = scheme.primaryContainer;
        fg = scheme.onPrimaryContainer;
        icon = Icons.cloud_done_rounded;
      case PclSyncStatus.failed:
        bg = scheme.errorContainer;
        fg = scheme.onErrorContainer;
        icon = Icons.sync_problem_rounded;
    }

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(PclRadii.md),
        border: borderColor != null ? Border.all(color: borderColor) : null,
      ),
      child: Row(
        children: [
          Icon(
            icon,
            size: 18,
            color: status == PclSyncStatus.syncing
                ? (isDark ? PclColors.primaryGreen : PclColors.primary40)
                : fg,
          ),
          const SizedBox(width: PclSpacing.sm),
          Expanded(
            child: Text(
              message,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: fg,
                fontSize: 12,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          if (onRetry != null &&
              (status == PclSyncStatus.disconnected ||
                  status == PclSyncStatus.failed)) ...[
            const SizedBox(width: PclSpacing.sm),
            if (status == PclSyncStatus.failed)
              Material(
                color: scheme.surface,
                borderRadius: BorderRadius.circular(PclRadii.full),
                child: InkWell(
                  borderRadius: BorderRadius.circular(PclRadii.full),
                  onTap: onRetry,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    child: Text(
                      retryLabel,
                      style: TextStyle(
                        color: scheme.onSurface,
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              )
            else
              InkWell(
                onTap: onRetry,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                  child: Text(
                    retryLabel,
                    style: TextStyle(
                      color: fg,
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      decoration: TextDecoration.underline,
                      decorationColor: fg,
                    ),
                  ),
                ),
              ),
          ] else if (trailingLabel != null) ...[
            const SizedBox(width: PclSpacing.sm),
            Text(
              trailingLabel!,
              style: PclTheme.tabular(
                TextStyle(
                  color: trailingColor ?? fg,
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// High-contrast step badge for Material `Stepper.stepIconBuilder` or custom wizards.
class PclStepCircleBadge extends StatelessWidget {
  const PclStepCircleBadge({
    super.key,
    required this.stepNumber,
    required this.active,
    required this.completed,
    this.size = 28,
  });

  final int stepNumber;
  final bool active;
  final bool completed;
  final double size;

  static ({Color bg, Color fg, Color? border}) resolveColors({
    required Brightness brightness,
    required bool active,
    required bool completed,
  }) {
    final isDark = brightness == Brightness.dark;
    if (active) {
      return (
        bg: isDark ? PclColors.primaryGreen : PclColors.deepNavy,
        fg: isDark ? PclColors.darkBackground : Colors.white,
        border: null,
      );
    }
    if (completed) {
      return (
        bg: isDark
            ? PclColors.darkPrimaryContainer
            : PclColors.lightPrimaryContainer,
        fg: isDark
            ? PclColors.darkOnPrimaryContainer
            : PclColors.lightOnPrimaryContainer,
        border: null,
      );
    }
    return (
      bg: isDark ? PclColors.darkSurface : PclColors.lightSurface,
      fg: isDark ? PclColors.darkOnSurface : PclColors.lightOnSurfaceVariant,
      border: isDark
          ? PclColors.darkOutlineVariant
          : PclColors.lightOutlineVariant,
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = resolveColors(
      brightness: Theme.of(context).brightness,
      active: active,
      completed: completed,
    );

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: colors.bg,
        shape: BoxShape.circle,
        border: colors.border != null ? Border.all(color: colors.border!) : null,
      ),
      alignment: Alignment.center,
      child: completed && !active
          ? Icon(Icons.check_rounded, size: size * 0.58, color: colors.fg)
          : Text(
              '$stepNumber',
              style: PclTheme.tabular(
                TextStyle(
                  color: colors.fg,
                  fontSize: size * 0.44,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
    );
  }
}

/// Stitch 6-step horizontal wizard bar with progress indicator & high-contrast pills.
class PclWizardStepBar extends StatelessWidget {
  const PclWizardStepBar({
    super.key,
    required this.steps,
    required this.currentIndex,
    this.onStepSelected,
  });

  final List<String> steps;
  final int currentIndex;
  final ValueChanged<int>? onStepSelected;

  @override
  Widget build(BuildContext context) {
    if (steps.isEmpty) return const SizedBox.shrink();
    final scheme = Theme.of(context).colorScheme;
    final clampedIndex = currentIndex.clamp(0, steps.length - 1);
    final progress = (clampedIndex + 1) / steps.length;

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(PclRadii.full),
          child: LinearProgressIndicator(
            value: progress,
            minHeight: 8,
            backgroundColor: scheme.surfaceContainerHigh,
            valueColor: const AlwaysStoppedAnimation<Color>(PclColors.primaryGreen),
          ),
        ),
        const SizedBox(height: PclSpacing.sm),
        Row(
          children: [
            for (int i = 0; i < steps.length; i++) ...[
              if (i > 0) const SizedBox(width: 4),
              Expanded(
                child: _WizardPill(
                  stepNumber: i + 1,
                  label: steps[i],
                  active: i == clampedIndex,
                  completed: i < clampedIndex,
                  onTap: onStepSelected != null ? () => onStepSelected!(i) : null,
                ),
              ),
            ],
          ],
        ),
      ],
    );
  }
}

class _WizardPill extends StatelessWidget {
  const _WizardPill({
    required this.stepNumber,
    required this.label,
    required this.active,
    required this.completed,
    this.onTap,
  });

  final int stepNumber;
  final String label;
  final bool active;
  final bool completed;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final colors = PclStepCircleBadge.resolveColors(
      brightness: Theme.of(context).brightness,
      active: active,
      completed: completed,
    );

    return Material(
      color: colors.bg,
      borderRadius: BorderRadius.circular(PclRadii.sm),
      child: InkWell(
        borderRadius: BorderRadius.circular(PclRadii.sm),
        onTap: onTap,
        child: Container(
          constraints: const BoxConstraints(minHeight: 36),
          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 6),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(PclRadii.sm),
            border: colors.border != null ? Border.all(color: colors.border!) : null,
          ),
          alignment: Alignment.center,
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              '$stepNumber. $label',
              maxLines: 1,
              style: PclTheme.tabular(
                TextStyle(
                  color: colors.fg,
                  fontSize: 11.5,
                  fontWeight: active ? FontWeight.w700 : FontWeight.w600,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Shared Stitch screen components: `global_dialogs_errors_permissions`.
abstract final class PclDialogs {
  static Future<bool> confirm(
    BuildContext context, {
    required String title,
    required String message,
    String confirmLabel = 'Confirm',
    String cancelLabel = 'Cancel',
    bool destructive = false,
    IconData? icon,
    Color? iconColor,
  }) async {
    final result = await showDialog<bool>(
      context: context,
      builder: (ctx) {
        final theme = Theme.of(ctx);
        final scheme = theme.colorScheme;
        final effectiveIcon =
            icon ?? (destructive ? Icons.warning_amber_rounded : Icons.help_outline_rounded);
        final effectiveIconColor =
            iconColor ?? (destructive ? PclColors.error : PclColors.primaryGreen);

        return Dialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(PclRadii.lg),
            side: BorderSide(color: scheme.outlineVariant),
          ),
          child: Padding(
            padding: const EdgeInsets.all(PclSpacing.lg),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(effectiveIcon, color: effectiveIconColor, size: 22),
                    const SizedBox(width: PclSpacing.sm),
                    Expanded(
                      child: Text(
                        title,
                        style: theme.textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: PclSpacing.sm),
                Text(
                  message,
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: PclSpacing.lg),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () => Navigator.pop(ctx, false),
                        child: Text(cancelLabel),
                      ),
                    ),
                    const SizedBox(width: PclSpacing.sm),
                    Expanded(
                      child: FilledButton(
                        style: destructive
                            ? FilledButton.styleFrom(
                                backgroundColor: scheme.errorContainer,
                                foregroundColor: scheme.onErrorContainer,
                              )
                            : null,
                        onPressed: () => Navigator.pop(ctx, true),
                        child: Text(confirmLabel),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
    return result == true;
  }

  static Future<void> showPermissionPrompt(
    BuildContext context, {
    required IconData icon,
    required String title,
    required String description,
    String buttonLabel = 'OK',
    String? denyLabel,
    VoidCallback? onAllow,
    VoidCallback? onDeny,
  }) {
    return showModalBottomSheet<void>(
      context: context,
      builder: (ctx) {
        final theme = Theme.of(ctx);
        final scheme = theme.colorScheme;
        return Padding(
          padding: const EdgeInsets.all(PclSpacing.xl),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: scheme.primaryContainer,
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: Icon(icon, size: 24, color: scheme.onPrimaryContainer),
              ),
              const SizedBox(height: PclSpacing.md),
              Text(
                title,
                style: theme.textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: PclSpacing.xs),
              Text(
                description,
                style: theme.textTheme.bodyMedium?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: PclSpacing.lg),
              if (denyLabel != null)
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () {
                          Navigator.pop(ctx);
                          onDeny?.call();
                        },
                        child: Text(denyLabel),
                      ),
                    ),
                    const SizedBox(width: PclSpacing.sm),
                    Expanded(
                      child: FilledButton(
                        onPressed: () {
                          Navigator.pop(ctx);
                          onAllow?.call();
                        },
                        child: Text(buttonLabel),
                      ),
                    ),
                  ],
                )
              else
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: () {
                      Navigator.pop(ctx);
                      onAllow?.call();
                    },
                    child: Text(buttonLabel),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}
