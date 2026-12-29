import 'package:flutter/material.dart';
import 'theme.dart';
import 'tokens.dart';

class PclBrandCrest extends StatelessWidget {
  const PclBrandCrest({super.key, this.size = 28});
  final double size;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: PclColors.deepNavy,
        borderRadius: BorderRadius.circular(PclRadii.base),
        border: Border.all(color: PclColors.primaryGreen, width: 1.5),
      ),
      alignment: Alignment.center,
      child: Icon(
        Icons.sports_cricket_rounded,
        size: size * 0.6,
        color: PclColors.primaryGreen,
      ),
    );
  }
}

class PclStatusBadge extends StatelessWidget {
  const PclStatusBadge({
    super.key,
    required this.label,
    required this.color,
    this.showDot = false,
  });

  factory PclStatusBadge.live({String label = 'LIVE'}) => PclStatusBadge(
        label: label,
        color: PclColors.live,
        showDot: true,
      );

  factory PclStatusBadge.ongoing(String label) => PclStatusBadge(
        label: label,
        color: PclColors.primaryGreen,
        showDot: true,
      );

  factory PclStatusBadge.warning(String label) => PclStatusBadge(
        label: label,
        color: PclColors.warning,
      );

  factory PclStatusBadge.neutral(String label) => PclStatusBadge(
        label: label,
        color: PclColors.secondaryText,
      );

  final String label;
  final Color color;
  final bool showDot;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(PclRadii.full),
        border: Border.all(color: color.withValues(alpha: 0.4)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (showDot) ...[
            Container(
              width: 6,
              height: 6,
              decoration: BoxDecoration(color: color, shape: BoxShape.circle),
            ),
            const SizedBox(width: 6),
          ],
          Text(
            label.toUpperCase(),
            style: TextStyle(
              color: color,
              fontSize: 11,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.4,
            ),
          ),
        ],
      ),
    );
  }
}

class PclStatCard extends StatelessWidget {
  const PclStatCard({
    super.key,
    required this.label,
    required this.value,
    required this.icon,
    this.accent = PclColors.primaryGreen,
    this.valueColor,
    this.onTap,
  });

  final String label;
  final String value;
  final IconData icon;
  final Color accent;
  final Color? valueColor;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final body = Padding(
      padding: const EdgeInsets.all(PclSpacing.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 18, color: accent),
              const SizedBox(width: PclSpacing.sm),
              Expanded(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.labelMedium?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: PclSpacing.sm),
          Text(
            value,
            style: PclTheme.tabular(
              (theme.textTheme.headlineMedium ??
                      const TextStyle(fontSize: 24, fontWeight: FontWeight.w800))
                  .copyWith(
                fontWeight: FontWeight.w800,
                color: valueColor ?? theme.colorScheme.onSurface,
              ),
            ),
          ),
        ],
      ),
    );
    return Card(
      clipBehavior: Clip.antiAlias,
      child: onTap != null
          ? InkWell(
              borderRadius: BorderRadius.circular(PclRadii.md),
              onTap: onTap,
              child: body,
            )
          : body,
    );
  }
}

class PclEmptyState extends StatelessWidget {
  const PclEmptyState({
    super.key,
    required this.icon,
    required this.title,
    required this.message,
    this.actionLabel,
    this.onAction,
    this.compact = false,
  });

  final IconData icon;
  final String title;
  final String message;
  final String? actionLabel;
  final VoidCallback? onAction;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    if (compact) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(PclSpacing.md),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 24, color: theme.colorScheme.onSurfaceVariant),
              const SizedBox(height: 6),
              Text(
                title,
                style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 4),
              Text(
                message,
                style: theme.textTheme.labelSmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
                textAlign: TextAlign.center,
              ),
              if (actionLabel != null && onAction != null) ...[
                const SizedBox(height: PclSpacing.sm),
                TextButton(onPressed: onAction, child: Text(actionLabel!)),
              ],
            ],
          ),
        ),
      );
    }
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(PclSpacing.xl),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 48, color: theme.colorScheme.onSurfaceVariant),
            const SizedBox(height: PclSpacing.md),
            Text(title, style: theme.textTheme.titleMedium, textAlign: TextAlign.center),
            const SizedBox(height: PclSpacing.xs),
            Text(
              message,
              style: theme.textTheme.bodyMedium?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
              textAlign: TextAlign.center,
            ),
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: PclSpacing.lg),
              FilledButton(onPressed: onAction, child: Text(actionLabel!)),
            ],
          ],
        ),
      ),
    );
  }
}

class PclErrorBanner extends StatelessWidget {
  const PclErrorBanner({
    super.key,
    required this.message,
    this.title,
    this.icon = Icons.error_outline_rounded,
    this.onRetry,
    this.retryLabel = 'Retry',
  });

  final String message;
  final String? title;
  final IconData icon;
  final VoidCallback? onRetry;
  final String retryLabel;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    if (title != null) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.all(PclSpacing.md),
        decoration: BoxDecoration(
          color: scheme.errorContainer,
          borderRadius: BorderRadius.circular(PclRadii.lg),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.only(top: 2),
              child: Icon(icon, color: scheme.onErrorContainer, size: 22),
            ),
            const SizedBox(width: PclSpacing.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title!,
                    style: theme.textTheme.titleSmall?.copyWith(
                      color: scheme.onErrorContainer,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    message,
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: scheme.onErrorContainer,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
            if (onRetry != null) ...[
              const SizedBox(width: PclSpacing.sm),
              Material(
                color: scheme.surface,
                borderRadius: BorderRadius.circular(PclRadii.full),
                child: InkWell(
                  borderRadius: BorderRadius.circular(PclRadii.full),
                  onTap: onRetry,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    child: Text(
                      retryLabel,
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: scheme.onSurface,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ],
        ),
      );
    }

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(PclSpacing.md),
      decoration: BoxDecoration(
        color: PclColors.error.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(PclRadii.base),
        border: Border.all(color: PclColors.error.withValues(alpha: 0.4)),
      ),
      child: Row(
        children: [
          Icon(icon, color: PclColors.error, size: 20),
          const SizedBox(width: PclSpacing.sm),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(color: PclColors.error, fontSize: 13),
            ),
          ),
          if (onRetry != null)
            TextButton(onPressed: onRetry, child: Text(retryLabel)),
        ],
      ),
    );
  }
}
