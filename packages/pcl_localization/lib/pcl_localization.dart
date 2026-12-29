import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

/// Centralized EN + BN strings shared across all three PCL Android apps.
/// Avoid hardcoding user-facing strings inside widgets.
class PclStrings {
  const PclStrings(this.languageCode);
  final String languageCode;

  bool get isBangla => languageCode == 'bn';

  String _pick(String en, String bn) => isBangla ? bn : en;

  // Common
  String get appTitle => _pick('Projonmo Cricket League', 'প্রজন্ম ক্রিকেট লিগ');
  String get retry => _pick('Retry', 'আবার চেষ্টা করুন');
  String get cancel => _pick('Cancel', 'বাতিল');
  String get save => _pick('Save', 'সংরক্ষণ করুন');
  String get create => _pick('Create', 'তৈরি করুন');
  String get back => _pick('Back', 'পেছনে');
  String get next => _pick('Next', 'পরবর্তী');
  String get loading => _pick('Loading...', 'লোড হচ্ছে...');
  String get logout => _pick('Log out', 'লগ আউট');
  String get settings => _pick('Settings', 'সেটিংস');
  String get language => _pick('Language', 'ভাষা');
  String get theme => _pick('Theme', 'থিম');
  String get lightMode => _pick('Light', 'লাইট');
  String get darkMode => _pick('Dark', 'ডার্ক');
  String get apiBaseUrl => _pick('Backend API URL', 'ব্যাকএন্ড API URL');
  String get public => _pick('Public', 'পাবলিক');
  String get privateLabel => _pick('Private', 'প্রাইভেট');

  // Auth
  String get email => _pick('Email', 'ইমেইল');
  String get password => _pick('Password', 'পাসওয়ার্ড');
  String get signIn => _pick('Sign in', 'সাইন ইন');
  String get superAdminTitle => _pick('PCL Super Admin', 'পিসিএল সুপার অ্যাডমিন');
  String get superAdminSubtitle => _pick(
        'Platform-wide tournament and administrator control',
        'প্ল্যাটফর্ম-ব্যাপী টুর্নামেন্ট ও অ্যাডমিনিস্ট্রেটর নিয়ন্ত্রণ',
      );
  String get invalidCredentials => _pick('Invalid credentials', 'ভুল ইমেইল বা পাসওয়ার্ড');

  // Super Admin 4-tab bottom navigation (ADR C-02)
  String get navOverview => _pick('Overview', 'সংক্ষিপ্ত');
  String get navTournaments => _pick('Tournaments', 'টুর্নামেন্ট');
  String get navAdmins => _pick('Admins', 'অ্যাডমিন');
  String get navMore => _pick('More', 'আরও');

  // Overview
  String get totalTournaments => _pick('Tournaments', 'টুর্নামেন্ট');
  String get ongoingTournaments => _pick('Ongoing', 'চলমান');
  String get administrators => _pick('Admins', 'অ্যাডমিন');
  String get recentActivity => _pick('Recent Activity', 'সাম্প্রতিক কার্যক্রম');
  String get noActivity => _pick('No activity recorded yet.', 'এখনও কোনো কার্যক্রম নেই।');
  String get createTournament => _pick('Create Tournament', 'টুর্নামেন্ট তৈরি');
  String get addAdmin => _pick('Add Admin', 'অ্যাডমিন যোগ করুন');

  // Tournaments
  String get noTournaments => _pick('No tournaments yet', 'এখনও কোনো টুর্নামেন্ট নেই');
  String get noTournamentsHint => _pick(
        'Create your first tournament using the 6-step wizard.',
        '৬-ধাপের উইজার্ড দিয়ে প্রথম টুর্নামেন্ট তৈরি করুন।',
      );
  String get tournamentName => _pick('Tournament Name', 'টুর্নামেন্টের নাম');
  String get slug => _pick('Slug', 'স্লাগ');
  String get organizer => _pick('Organizer', 'আয়োজক');
  String get defaultOvers => _pick('Default Overs', 'ডিফল্ট ওভার');
  String get publishTournament => _pick('Publish publicly', 'পাবলিকভাবে প্রকাশ করুন');
  String get archive => _pick('Archive', 'আর্কাইভ');

  // Admins & Permissions
  String get noAdmins => _pick('No administrators found', 'কোনো অ্যাডমিন পাওয়া যায়নি');
  String get fullName => _pick('Full Name', 'পূর্ণ নাম');
  String get active => _pick('Active', 'সক্রিয়');
  String get suspended => _pick('Suspended', 'স্থগিত');
  String get deactivated => _pick('Deactivated', 'নিষ্ক্রিয়');
  String get assignPermissions => _pick('Assign Permissions', 'অনুমতি নির্ধারণ');

  // More / Audit
  String get activityLogs => _pick('Activity Logs', 'কার্যক্রম লগ');
  String get platformSettings => _pick('Platform Settings', 'প্ল্যাটফর্ম সেটিংস');

  // Status Labels
  String get statusUpcoming => _pick('Upcoming', 'আসন্ন');
  String get statusOngoing => _pick('Ongoing', 'চলমান');
  String get statusCompleted => _pick('Completed', 'সম্পন্ন');
  String get statusArchived => _pick('Archived', 'আর্কাইভড');

  // Tournament Admin 4-tab bottom navigation (ADR C-01)
  String get tournamentAdminTitle => _pick('PCL Tournament Admin', 'পিসিএল টুর্নামেন্ট অ্যাডমিন');
  String get tournamentAdminSubtitle => _pick(
        'Operate assigned tournaments, fixtures, and live scoring',
        'নির্ধারিত টুর্নামেন্ট, ফিক্সচার ও লাইভ স্কোরিং পরিচালনা করুন',
      );
  String get navDashboard => _pick('Dashboard', 'ড্যাশবোর্ড');
  String get navMatches => _pick('Matches', 'ম্যাচ');
  String get navTeams => _pick('Teams', 'দল');
  String get switchTournament => _pick('Switch Tournament', 'টুর্নামেন্ট পরিবর্তন');
  String get noAssignedTournaments => _pick(
        'No assigned tournaments yet',
        'কোনো টুর্নামেন্ট নির্ধারিত হয়নি',
      );
  String get createFixture => _pick('Create Fixture', 'ফিক্সচার তৈরি');
  String get recordToss => _pick('Record Toss', 'টস রেকর্ড');
  String get startMatch => _pick('Start Match', 'ম্যাচ শুরু');
  String get liveScoring => _pick('Live Scoring', 'লাইভ স্কোরিং');
  String get correctDelivery => _pick('Correct Delivery', 'ডেলিভারি সংশোধন');
  String get manualUpdate => _pick('Manual Adjustment', 'ম্যানুয়াল সংশোধন');
  String get commentary => _pick('Commentary', 'ধারাভাষ্য');
  String get finalizeMatch => _pick('Finalize Result', 'ফলাফল চূড়ান্ত');
  String get createTeam => _pick('Create Team', 'দল তৈরি');
  String get addPlayer => _pick('Add Player', 'খেলোয়াড় যোগ');
  String get groupsAndQualification => _pick('Groups & Qualification', 'গ্রুপ ও কোয়ালিফিকেশন');
  String get live => _pick('LIVE', 'লাইভ');

  // Spectator 5-tab navigation (prepared for Phase 10)
  String get navHome => _pick('Home', 'হোম');
  String get navStats => _pick('Stats', 'পরিসংখ্যান');

  // Shared Global States & Dialogs
  String get confirm => _pick('Confirm', 'নিশ্চিত করুন');
  String get deleteLabel => _pick('Delete', 'মুছুন');
  String get dismiss => _pick('Dismiss', 'বন্ধ করুন');
  String get offline => _pick('Offline', 'অফলাইন');
  String get syncing => _pick('Syncing...', 'সিঙ্ক হচ্ছে...');
  String get synced => _pick('Up to date', 'আপ-টু-ডেট');
  String get syncFailed => _pick('Sync failed', 'সিঙ্ক ব্যর্থ হয়েছে');
  String get reconnect => _pick('Reconnect', 'পুনরায় সংযোগ');
  String get allow => _pick('Allow', 'অনুমতি দিন');
  String get dontAllow => _pick("Don't Allow", 'অনুমতি দেবেন না');
  String get seasonBadge => _pick('SEASON 2026', 'সিজন ২০২৬');
  String get splashTagline => _pick(
        'Every Run. Every Wicket. Every Moment.',
        'প্রতিটি রান। প্রতিটি উইকেট। প্রতিটি মুহূর্ত।',
      );
  String get splashFooter => _pick(
        'Live Scores · Broadcasts · Tournament Stats',
        'লাইভ স্কোর · সম্প্রচার · টুর্নামেন্ট পরিসংখ্যান',
      );
  String get enterMatchCenter => _pick('Enter Match Center', 'ম্যাচ সেন্টারে প্রবেশ করুন');
  String get search => _pick('Search', 'অনুসন্ধান');
  String get clearFilters => _pick('Clear filters', 'ফিল্টার মুছুন');
  String get all => _pick('All', 'সব');

  // Super Admin Login (`super_admin_login`)
  String get superAdminPortalBadge => _pick('SUPER ADMIN PORTAL', 'সুপার অ্যাডমিন পোর্টাল');
  String get platformControlTitle => _pick('PCL Platform Control', 'পিসিএল প্ল্যাটফর্ম কন্ট্রোল');
  String get signInToSuperAdmin => _pick('Sign In to Super Admin', 'সুপার অ্যাডমিনে সাইন ইন');
  String get immutableAuditNotice => _pick(
        'All Super Admin actions are recorded in the immutable Platform Activity Log.',
        'সকল সুপার অ্যাডমিন কার্যক্রম অপরিবর্তনীয় প্ল্যাটফর্ম অ্যাক্টিভিটি লগে সংরক্ষিত হয়।',
      );
  String get emailHint => _pick('admin@pcl.local', 'admin@pcl.local');
  String get passwordHint => _pick('Enter password', 'পাসওয়ার্ড লিখুন');
  String get superAdminOnlyError => _pick(
        'Only Super Admin accounts can sign in to this app.',
        'শুধুমাত্র সুপার অ্যাডমিন অ্যাকাউন্ট এই অ্যাপে সাইন ইন করতে পারবে।',
      );

  // Super Admin Dashboard / Overview (`super_admin_dashboard`)
  String get liveNow => _pick('LIVE NOW', 'এখন লাইভ');
  String get liveMatchesLabel => _pick('Live Matches', 'লাইভ ম্যাচ');
  String get acrossActiveTournaments => _pick('active tournaments', 'সক্রিয় টুর্নামেন্ট');
  String get viewAll => _pick('View All', 'সব দেখুন');
  String get activeTournaments => _pick('Active Tournaments', 'সক্রিয় টুর্নামেন্ট');
  String get totalTeams => _pick('Total Teams', 'মোট দল');
  String get totalPlayers => _pick('Total Players', 'মোট খেলোয়াড়');
  String get totalMatches => _pick('Total Matches', 'মোট ম্যাচ');
  String get platformControls => _pick('Platform Controls', 'প্ল্যাটফর্ম নিয়ন্ত্রণ');
  String get managePermissions => _pick('Permissions', 'অনুমতি');
  String get manageAdmins => _pick('Manage Admins', 'অ্যাডমিন পরিচালনা');
  String get allTournaments => _pick('All Tournaments', 'সকল টুর্নামেন্ট');
  String get recentPlatformActivity => _pick('Recent Platform Activity', 'সাম্প্রতিক প্ল্যাটফর্ম কার্যক্রম');
  String get fullLog => _pick('Full Log', 'সম্পূর্ণ লগ');
  String get platformTournaments => _pick('Platform Tournaments', 'প্ল্যাটফর্ম টুর্নামেন্ট');

  // Tournaments & 6-Step Wizard (`all_tournaments`, `create_tournament`, `super_admin_create_edit_tournament`)
  String get editTournament => _pick('Edit Tournament', 'টুর্নামেন্ট সম্পাদনা');
  String get manage => _pick('Manage', 'পরিচালনা');
  String get edit => _pick('Edit', 'সম্পাদনা');
  String get publish => _pick('Publish', 'প্রকাশ করুন');
  String get makePrivate => _pick('Make Private', 'প্রাইভেট করুন');
  String get teams => _pick('Teams', 'দল');
  String get matches => _pick('Matches', 'ম্যাচ');
  String get overs => _pick('Overs', 'ওভার');
  String get wizardStepInfo => _pick('Info', 'তথ্য');
  String get wizardStepBrand => _pick('Brand', 'ব্র্যান্ড');
  String get wizardStepFormat => _pick('Format', 'ফরম্যাট');
  String get wizardStepFormatAndRules => _pick('Format', 'ফরম্যাট ও নিয়ম');
  String get wizardStepRules => _pick('Rules', 'নিয়ম');
  String get wizardStepAdmins => _pick('Admins', 'অ্যাডমিন');
  String get wizardStepReview => _pick('Review', 'পর্যালোচনা');
  String get wizardStepInfoTitle => _pick('Basic Information', 'মৌলিক তথ্য');
  String get wizardStepBrandTitle => _pick('Branding & Media', 'ব্র্যান্ডিং ও মিডিয়া');
  String get wizardStepFormatTitle => _pick('Tournament Format', 'টুর্নামেন্ট ফরম্যাট');
  String get wizardStepFormatAndRulesTitle => _pick('Format & Rules', 'ফরম্যাট ও নিয়মাবলি');
  String get wizardStepRulesTitle => _pick('Match Rules', 'ম্যাচের নিয়মাবলি');
  String get wizardStepAdminsTitle => _pick('Assign Admins', 'অ্যাডমিন নির্ধারণ');
  String get wizardStepReviewTitle => _pick('Review & Submit', 'পর্যালোচনা ও জমা');
  String get previous => _pick('Previous', 'পূর্ববর্তী');
  String get nextStep => _pick('Next Step', 'পরবর্তী ধাপ');
  String get saveTournament => _pick('Save Tournament', 'টুর্নামেন্ট সংরক্ষণ');
  String get startDate => _pick('Start Date', 'শুরুর তারিখ');
  String get endDate => _pick('End Date', 'শেষের তারিখ');
  String get venues => _pick('Venues', 'ভেন্যু');
  String get venuesHint => _pick('Comma-separated stadium names', 'কমা দিয়ে আলাদা স্টেডিয়ামের নাম');
  String get logoUrl => _pick('Logo URL', 'লোগো URL');
  String get coverImageUrl => _pick('Cover Image URL', 'কভার ইমেজ URL');
  String get uploadLogo => _pick('Tournament Logo (PNG/JPG)', 'টুর্নামেন্ট লোগো (PNG/JPG)');
  String get uploadCoverImage => _pick('Cover Image (PNG/JPG)', 'কভার ইমেজ (PNG/JPG)');
  String get choosePngJpg => _pick('Choose PNG / JPG', 'PNG / JPG নির্বাচন করুন');
  String get removeImage => _pick('Remove', 'সরান');
  String get customOvers => _pick('Custom Overs per Innings (1-100)', 'প্রতি ইনিংসে কাস্টম ওভার (১-১০০)');
  String get formatLabel => _pick('Competition Structure', 'প্রতিযোগিতার কাঠামো');
  String get formatGroupKnockout => _pick('Group Stage + Knockouts', 'গ্রুপ স্টেজ + নকআউট');
  String get formatRoundRobin => _pick('Round Robin + Final', 'রাউন্ড রবিন + ফাইনাল');
  String get formatKnockout => _pick('Direct Knockout', 'সরাসরি নকআউট');
  String get inningsCount => _pick('Innings Count', 'ইনিংস সংখ্যা');
  String get powerplayOvers => _pick('Powerplay Overs', 'পাওয়ারপ্লে ওভার');
  String get maxOversPerBowler => _pick('Max Overs / Bowler', 'সর্বোচ্চ ওভার / বোলার');
  String get superOverOnTie => _pick('Enable Super Over on Tied Matches', 'টাই ম্যাচে সুপার ওভার চালু করুন');
  String get description => _pick('Description', 'বিবরণ');
  String get assignAdmins => _pick('Assign Admins', 'অ্যাডমিন নির্ধারণ করুন');
  String get noAdminsAssigned => _pick('No admins selected yet', 'কোনো অ্যাডমিন নির্বাচিত হয়নি');
  String get noMatchingTournaments => _pick('No matching tournaments', 'কোনো মিল পাওয়া যায়নি');

  // Administrators, Creation & Permissions (`administrator_management`, `tournament_admin_creation`, `permission_management`)
  String get tournamentAdmins => _pick('Tournament Admins', 'টুর্নামেন্ট অ্যাডমিন');
  String get superAdminRole => _pick('Super Admin', 'সুপার অ্যাডমিন');
  String get tournamentAdminRole => _pick('Tournament Admin', 'টুর্নামেন্ট অ্যাডমিন');
  String get details => _pick('Details', 'বিস্তারিত');
  String get assign => _pick('Assign', 'নির্ধারণ');
  String get suspend => _pick('Suspend', 'স্থগিত করুন');
  String get reactivate => _pick('Reactivate', 'পুনরায় সক্রিয় করুন');
  String get createAdministrator => _pick('Create Administrator', 'অ্যাডমিনিস্ট্রেটর তৈরি করুন');
  String get confirmPassword => _pick('Confirm Password', 'পাসওয়ার্ড নিশ্চিত করুন');
  String get passwordsDoNotMatch => _pick('Passwords do not match', 'পাসওয়ার্ড মেলেনি');
  String get passwordMinLength => _pick('Password must be at least 10 characters', 'পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হতে হবে');
  String get assignTournaments => _pick('Assign Tournaments', 'টুর্নামেন্ট নির্ধারণ করুন');
  String get initialPermissions => _pick('Initial Permissions', 'প্রাথমিক অনুমতিসমূহ');
  String get fullMatrix => _pick('Full Matrix', 'সম্পূর্ণ তালিকা');
  String get administrator => _pick('Administrator', 'অ্যাডমিনিস্ট্রেটর');
  String get tournament => _pick('Tournament', 'টুর্নামেন্ট');
  String get assignmentActive => _pick('Assignment Active', 'দায়িত্ব সক্রিয়');
  String get auditReason => _pick('Audit Reason', 'অডিট কারণ');
  String get auditReasonOptional => _pick('Reason for change (optional)', 'পরিবর্তনের কারণ (ঐচ্ছিক)');
  String get savePermissions => _pick('Save Permissions', 'অনুমতি সংরক্ষণ করুন');
  String get permissionsSaved => _pick('Permissions updated', 'অনুমতি হালনাগাদ হয়েছে');
  String get noTournamentAdminsFound => _pick(
        'No tournament admins available. Create one first.',
        'কোনো টুর্নামেন্ট অ্যাডমিন নেই। প্রথমে একজন তৈরি করুন।',
      );

  // Platform Activity Log (`platform_activity_log`)
  String get immutableAuditTrail => _pick('Immutable Audit Trail', 'অপরিবর্তনীয় অডিট ট্রেইল');
  String get liveBadge => _pick('Live', 'লাইভ');
  String get filterAllEvents => _pick('All Events', 'সব ঘটনা');
  String get filterTournaments => _pick('Tournaments', 'টুর্নামেন্ট');
  String get filterAdminsPerms => _pick('Admins & Perms', 'অ্যাডমিন ও অনুমতি');
  String get filterScoreEdits => _pick('Score Edits', 'স্কোর সম্পাদনা');
  String get filterMatches => _pick('Matches', 'ম্যাচ');
  String get loadMore => _pick('Load More', 'আরও দেখুন');
  String get actorLabel => _pick('Actor', 'কার্যসম্পাদক');
  String get reasonLabel => _pick('Reason', 'কারণ');

  // Platform Settings (`platform_settings`)
  String get globalConfiguration => _pick('Global PCL Configuration', 'গ্লোবাল পিসিএল কনফিগারেশন');
  String get applicationBranding => _pick('Application Branding', 'অ্যাপ্লিকেশন ব্র্যান্ডিং');
  String get platformName => _pick('Platform Name', 'প্ল্যাটফর্মের নাম');
  String get platformTagline => _pick('Platform Tagline', 'প্ল্যাটফর্ম ট্যাগলাইন');
  String get localizationAndAppearance => _pick('Localization & Appearance', 'ভাষা ও থিম');
  String get systemDefault => _pick('System', 'সিস্টেম');
  String get testConnection => _pick('Test Connection', 'সংযোগ পরীক্ষা');
  String get connectionHealthy => _pick('Connected to PCL API', 'পিসিএল API-এর সাথে সংযুক্ত');
  String get connectionFailed => _pick('Connection failed', 'সংযোগ ব্যর্থ হয়েছে');
  String get invalidUrl => _pick('Enter a valid http(s) URL', 'সঠিক http(s) URL লিখুন');
  String get notificationsAndSecurity => _pick('Notifications & Security', 'বিজ্ঞপ্তি ও নিরাপত্তা');
  String get securityPosture => _pick('Security Posture', 'নিরাপত্তা অবস্থান');
  String get backendTbd => _pick('Backend TBD', 'ব্যাকএন্ড নির্ধারিত নয়');
  String get signOut => _pick('Sign Out', 'সাইন আউট');
  String get platformInfo => _pick('PCL Platform', 'পিসিএল প্ল্যাটফর্ম');
  String get saved => _pick('Saved', 'সংরক্ষিত হয়েছে');

  static PclStrings of(BuildContext context) {
    return Localizations.of<PclStrings>(context, PclStrings) ?? const PclStrings('en');
  }
}

/// Backward-compatible alias for callers referring to `PclLocalizations`.
typedef PclLocalizations = PclStrings;

class PclLocalizationsDelegate extends LocalizationsDelegate<PclStrings> {
  const PclLocalizationsDelegate();

  static const List<Locale> supportedLocales = [Locale('en'), Locale('bn')];

  @override
  bool isSupported(Locale locale) => locale.languageCode == 'en' || locale.languageCode == 'bn';

  @override
  Future<PclStrings> load(Locale locale) => SynchronousFuture(PclStrings(locale.languageCode));

  @override
  bool shouldReload(covariant PclLocalizationsDelegate old) => false;
}
