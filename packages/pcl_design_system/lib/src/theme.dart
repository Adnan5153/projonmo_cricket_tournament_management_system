import 'package:flutter/material.dart';
import 'tokens.dart';

/// Builds PCL Light & Dark Material 3 themes aligned with Modern Sports Hybrid.
/// Uses tabular numerals for scores/overs/NRR and safe fallback font families.
abstract final class PclTheme {
  static ThemeData light({String? fontFamily}) {
    const scheme = ColorScheme.light(
      primary: PclColors.primaryGreen,
      onPrimary: PclColors.darkBackground,
      primaryContainer: PclColors.lightPrimaryContainer,
      onPrimaryContainer: PclColors.lightOnPrimaryContainer,
      secondary: PclColors.deepNavy,
      onSecondary: Colors.white,
      secondaryContainer: PclColors.lightSecondaryContainer,
      onSecondaryContainer: PclColors.lightOnSecondaryContainer,
      surface: PclColors.lightSurface,
      onSurface: PclColors.lightOnSurface,
      onSurfaceVariant: PclColors.lightOnSurfaceVariant,
      surfaceContainerLowest: PclColors.lightSurface,
      surfaceContainerLow: PclColors.lightBackground,
      surfaceContainer: PclColors.lightSurfaceContainer,
      surfaceContainerHigh: PclColors.lightOutlineVariant,
      surfaceContainerHighest: PclColors.lightOutlineVariant,
      error: PclColors.error,
      onError: Colors.white,
      errorContainer: PclColors.lightErrorContainer,
      onErrorContainer: PclColors.lightOnErrorContainer,
      outline: PclColors.secondaryText,
      outlineVariant: PclColors.lightOutlineVariant,
    );
    return _base(
      scheme: scheme,
      scaffoldBg: PclColors.lightBackground,
      cardColor: PclColors.lightSurface,
      borderColor: PclColors.lightOutlineVariant,
      navBg: PclColors.lightSurface,
      canvasColor: PclColors.lightSurface,
      disabledColor: PclColors.lightOnSurfaceVariant,
      fontFamily: fontFamily,
    );
  }

  static ThemeData dark({String? fontFamily}) {
    // `secondary` uses bright primaryGreen with dark onSecondary so Material
    // `Stepper` active badges (which draw black text on `colorScheme.secondary`
    // in dark mode) preserve >= 4.5:1 contrast.
    const scheme = ColorScheme.dark(
      primary: PclColors.primaryGreen,
      onPrimary: PclColors.darkBackground,
      primaryContainer: PclColors.darkPrimaryContainer,
      onPrimaryContainer: PclColors.darkOnPrimaryContainer,
      secondary: PclColors.primaryGreen,
      onSecondary: PclColors.darkBackground,
      secondaryContainer: PclColors.darkSecondaryContainer,
      onSecondaryContainer: PclColors.darkOnSecondaryContainer,
      surface: PclColors.darkSurface,
      onSurface: PclColors.darkOnSurface,
      onSurfaceVariant: PclColors.darkOnSurfaceVariant,
      surfaceContainerLowest: PclColors.darkBackground,
      surfaceContainerLow: PclColors.darkBackground,
      surfaceContainer: PclColors.darkSurfaceContainer,
      surfaceContainerHigh: PclColors.darkSurfaceContainerHigh,
      surfaceContainerHighest: PclColors.darkSurfaceContainerHigh,
      error: PclColors.error,
      onError: Colors.white,
      errorContainer: PclColors.darkErrorContainer,
      onErrorContainer: PclColors.darkOnErrorContainer,
      outline: PclColors.secondaryText,
      outlineVariant: PclColors.darkOutlineVariant,
    );
    return _base(
      scheme: scheme,
      scaffoldBg: PclColors.darkBackground,
      cardColor: PclColors.darkSurface,
      borderColor: PclColors.darkOutlineVariant,
      navBg: PclColors.darkSurfaceContainer,
      canvasColor: PclColors.darkSurface,
      disabledColor: PclColors.darkOnSurfaceVariant,
      fontFamily: fontFamily,
    );
  }

  static ThemeData _base({
    required ColorScheme scheme,
    required Color scaffoldBg,
    required Color cardColor,
    required Color borderColor,
    required Color navBg,
    required Color canvasColor,
    required Color disabledColor,
    String? fontFamily,
  }) {
    final textTheme = ThemeData(
      brightness: scheme.brightness,
      fontFamily: fontFamily,
    ).textTheme.apply(
          bodyColor: scheme.onSurface,
          displayColor: scheme.onSurface,
        );

    return ThemeData(
      useMaterial3: true,
      brightness: scheme.brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: scaffoldBg,
      canvasColor: canvasColor,
      disabledColor: disabledColor,
      textTheme: textTheme,
      appBarTheme: AppBarTheme(
        backgroundColor: scaffoldBg,
        foregroundColor: scheme.onSurface,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        color: cardColor,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(PclRadii.md),
          side: BorderSide(color: borderColor, width: 1),
        ),
        margin: EdgeInsets.zero,
      ),
      dividerTheme: DividerThemeData(
        color: borderColor,
        thickness: 1,
        space: 1,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: navBg,
        indicatorColor: PclColors.primaryGreen.withValues(alpha: 0.16),
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        height: 68,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: PclColors.primaryGreen,
          foregroundColor: PclColors.darkBackground,
          minimumSize: const Size(0, PclSpacing.minTouchTarget),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(PclRadii.base),
          ),
          textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: scheme.onSurface,
          side: BorderSide(color: borderColor),
          minimumSize: const Size(0, PclSpacing.minTouchTarget),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(PclRadii.base),
          ),
          textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: scheme.brightness == Brightness.dark
              ? PclColors.primaryGreen
              : PclColors.primary40,
          textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: cardColor,
        selectedColor: scheme.primaryContainer,
        labelStyle: TextStyle(
          color: scheme.onSurface,
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
        secondaryLabelStyle: TextStyle(
          color: scheme.onPrimaryContainer,
          fontSize: 12,
          fontWeight: FontWeight.w700,
        ),
        side: BorderSide(color: borderColor),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(PclRadii.full),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: cardColor,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(PclRadii.lg),
          side: BorderSide(color: borderColor),
        ),
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: cardColor,
        surfaceTintColor: Colors.transparent,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(PclRadii.xl)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: cardColor,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(PclRadii.base),
          borderSide: BorderSide(color: borderColor),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(PclRadii.base),
          borderSide: BorderSide(color: borderColor),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(PclRadii.base),
          borderSide: const BorderSide(color: PclColors.primaryGreen, width: 1.5),
        ),
      ),
    );
  }

  /// Tabular numeric style for scores, overs, strike rates, and NRR.
  static TextStyle tabular(TextStyle base) => base.copyWith(
        fontFeatures: const [FontFeature.tabularFigures()],
      );
}
