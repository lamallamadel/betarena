// Composants de présentation actuels de BetArena, puis propositions de la critique design.
// Les vues liées à Firebase (hooks, AuthContext) restent exclues.
import '../src/i18n';
import { withRouter } from './withRouter';
import { StandingsTable as StandingsTableBase } from '../src/components/standings/StandingsTable';
import { LeagueList as LeagueListBase } from '../src/features/leagues/components/LeagueList';
import { ChoiceLinks as ChoiceLinksBase } from '../src/features/match/components/ChoiceLinks';
import { MarketRow as MarketRowBase } from '../src/features/fantasy/components/MarketRow';
import { PackRow as PackRowBase } from '../src/features/fantasy/components/PackRow';
import { MatchHero as MatchHeroBase } from '../src/features/match/components/MatchHero';
import { MatchRow as MatchRowBase } from '../src/features/match/components/MatchRow';

export const StandingsTable: typeof StandingsTableBase = withRouter(StandingsTableBase);
export const LeagueList: typeof LeagueListBase = withRouter(LeagueListBase);
export const ChoiceLinks: typeof ChoiceLinksBase = withRouter(ChoiceLinksBase);
export const MatchHero: typeof MatchHeroBase = withRouter(MatchHeroBase);
export const MatchRow: typeof MatchRowBase = withRouter(MatchRowBase);

export const MarketRow: typeof MarketRowBase = withRouter(MarketRowBase);
export const PackRow: typeof PackRowBase = withRouter(PackRowBase);

export { BudgetBar } from '../src/features/fantasy/components/BudgetBar';
export { PositionFilter } from '../src/features/fantasy/components/PositionFilter';
export { TransferPair } from '../src/features/fantasy/components/TransferPair';
export { PageHero } from '../src/components/layout/PageHero';
export { BannerHero } from '../src/components/ui/BannerHero';
export { PageTitle } from '../src/components/ui/PageTitle';
export { SectionTitle } from '../src/components/ui/SectionTitle';
export { TabStrip } from '../src/components/ui/TabStrip';
export { Notice } from '../src/components/ui/Notice';
export { Dialog } from '../src/components/ui/Dialog';
export { ToastNotification } from '../src/components/ui/ToastNotification';
export { NotificationsOverlay } from '../src/components/ui/NotificationsOverlay';
export { MaintenanceMode } from '../src/components/ui/MaintenanceMode';
export { PlayerInitials } from '../src/components/ui/PlayerInitials';
export { AvatarDisplay } from '../src/components/ui/AvatarDisplay';
export { ProgressBar } from '../src/components/ui/ProgressBar';
export { TeamLogo } from '../src/components/ui/TeamLogo';
export { FormIndicator } from '../src/components/standings/FormIndicator';
export { LeagueTable } from '../src/features/leagues/components/LeagueTable';
export { BetPanel } from '../src/features/match/components/BetPanel';
export { PredictionTrends } from '../src/features/match/components/PredictionTrends';
export { SoccerPitch } from '../src/features/match/components/SoccerPitch';
export { TimelineEvent } from '../src/features/match/components/TimelineEvent';

export { Button, MatchPick, ScorePicker } from './proposals';
