// Curated design-sync entry: re-exports BetArena's presentational components only.
// Data-bound views (Firebase hooks, AuthContext) are intentionally excluded.
export { AvatarDisplay } from '../src/components/ui/AvatarDisplay';
// Textes des composants traduits (react-i18next)
import "../src/i18n";
export { ProgressBar } from '../src/components/ui/ProgressBar';
export { TeamLogo } from '../src/components/ui/TeamLogo';
export { ToastNotification } from '../src/components/ui/ToastNotification';
export { NotificationsOverlay } from '../src/components/ui/NotificationsOverlay';
export { OfflineBanner } from '../src/components/ui/OfflineBanner';
export { MaintenanceMode } from '../src/components/ui/MaintenanceMode';
export { FormIndicator } from '../src/components/standings/FormIndicator';
export { StandingsTable } from '../src/components/standings/StandingsTable';
export { MatchCard } from '../src/features/match/components/MatchCard';
export { MatchHeader } from '../src/features/match/components/matchHeader';
export { MatchTimeline } from '../src/features/match/components/matchTimeline';
export { TimelineEvent } from '../src/features/match/components/TimelineEvent';
export { SoccerPitch } from '../src/features/match/components/SoccerPitch';
export { PredictionTrends } from '../src/features/match/components/PredictionTrends';
export { Header } from '../src/components/layout/Header';
export { Leaderboard } from '../src/components/social/leaderboard';
export { Shop } from '../src/components/shop/Shop';
