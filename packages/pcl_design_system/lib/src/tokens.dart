import 'package:flutter/material.dart';

/// Canonical Modern Sports Hybrid color tokens from `pcl_design_system.md`.
abstract final class PclColors {
  static const Color primaryGreen = Color(0xFF16C784);
  static const Color primaryDarkGreen = Color(0xFF0D9F65);
  static const Color primary40 = Color(0xFF006C45);
  static const Color deepNavy = Color(0xFF101B2D);
  static const Color secondaryText = Color(0xFF8491A5);
  static const Color success = Color(0xFF16C784);
  static const Color warning = Color(0xFFF5A623);
  static const Color error = Color(0xFFF04452);
  static const Color live = Color(0xFFF04452);

  // Light Mode
  static const Color lightBackground = Color(0xFFF5F7FA);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightOnSurface = Color(0xFF172033);
  static const Color lightOnSurfaceVariant = Color(0xFF545F74);
  static const Color lightSurfaceContainer = Color(0xFFECF0FF);
  static const Color lightOutlineVariant = Color(0xFFD8E3FC);
  static const Color lightPrimaryContainer = Color(0xFFBFFFD8);
  static const Color lightOnPrimaryContainer = Color(0xFF002112);
  static const Color lightSecondaryContainer = Color(0xFFD8E3FC);
  static const Color lightOnSecondaryContainer = Color(0xFF101B2D);
  static const Color lightErrorContainer = Color(0xFFFFDAD9);
  static const Color lightOnErrorContainer = Color(0xFF410008);
  static const Color lightWarningContainer = Color(0xFFFFDDB4);
  static const Color lightOnWarningContainer = Color(0xFF291800);

  // Dark Mode
  static const Color darkBackground = Color(0xFF0B1220);
  static const Color darkSurface = Color(0xFF151F30);
  static const Color darkOnSurface = Color(0xFFF5F7FA);
  static const Color darkOnSurfaceVariant = Color(0xFFA1ABC3);
  static const Color darkSurfaceContainer = Color(0xFF101B2D);
  static const Color darkSurfaceContainerHigh = Color(0xFF263144);
  static const Color darkOutlineVariant = Color(0xFF263144);
  static const Color darkPrimaryContainer = Color(0xFF005233);
  static const Color darkOnPrimaryContainer = Color(0xFFBFFFD8);
  static const Color darkSecondaryContainer = Color(0xFF3C475B);
  static const Color darkOnSecondaryContainer = Color(0xFFF5F7FA);
  static const Color darkErrorContainer = Color(0xFF92001F);
  static const Color darkOnErrorContainer = Color(0xFFFFEDEC);
  static const Color darkWarningContainer = Color(0xFF291800);
  static const Color darkOnWarningContainer = Color(0xFFFFDDB4);
}

abstract final class PclSpacing {
  static const double xs = 4;
  static const double sm = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 24;
  static const double pageMargin = 16;
  static const double minTouchTarget = 48;
}

abstract final class PclRadii {
  static const double sm = 6;
  static const double base = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 20;
  static const double full = 9999;
}
