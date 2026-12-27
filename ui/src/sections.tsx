import type { ComponentType } from 'react';
import {
  CalendarCheck,
  ChefHat,
  GraduationCap,
  MessageCircle,
  NotebookText,
  Settings,
  Sprout,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import Chat from './components/Chat';
import CompletionLog from './components/CompletionLog';
import Credentials from './components/Credentials';
import Dashboard from './components/Dashboard';
import FinanceAssets from './components/FinanceAssets';
import FinanceCash from './components/FinanceCash';
import FinanceOverviewPane from './components/FinanceOverviewPane';
import Gear from './components/Gear';
import LearningPaths from './components/LearningPaths';
import Notes from './components/Notes';
import PlantCheckIns from './components/PlantCheckIns';
import PlantFinder from './components/PlantFinder';
import PlantLabels from './components/PlantLabels';
import Plants from './components/Plants';
import Projects from './components/Projects';
import RecipeHistory from './components/RecipeHistory';
import RecipeSearch from './components/RecipeSearch';
import RecipeWeekly from './components/RecipeWeekly';
import Recurrences from './components/Recurrences';
import SettingsForm from './components/SettingsForm';

export interface ViewProps {
  onUnauthorized: () => void;
}

export interface Section {
  /** The first part of the URL. */
  id: string;
  label: string;
  icon: LucideIcon;
  /** The first is where the section opens. One view means no switcher. */
  views: { id: string; label: string; component: ComponentType<ViewProps> }[];
}

/**
 * The whole app, and the one place a new scope gets added: an entry here gives
 * it a button in the rail, its URLs and its switcher.
 *
 * On a phone the first four are in the bottom bar and the rest are under More.
 * Keep `views` to three or so. Past that, it wants a list and a detail (see
 * ui/Split) rather than another view.
 */
export const SECTIONS: Section[] = [
  {
    id: 'today',
    label: 'Today',
    icon: CalendarCheck,
    views: [
      { id: 'board', label: 'Board', component: Dashboard },
      { id: 'recurring', label: 'Recurring', component: Recurrences },
      { id: 'log', label: 'Log', component: CompletionLog },
    ],
  },
  {
    id: 'recipes',
    label: 'Recipes',
    icon: ChefHat,
    views: [
      { id: 'week', label: 'This week', component: RecipeWeekly },
      { id: 'find', label: 'Find a dish', component: RecipeSearch },
      { id: 'library', label: 'Library', component: RecipeHistory },
    ],
  },
  {
    id: 'plants',
    label: 'Plants',
    icon: Sprout,
    views: [
      { id: 'all', label: 'All', component: Plants },
      { id: 'checkin', label: 'Check-in', component: PlantCheckIns },
      { id: 'labels', label: 'Labels', component: PlantLabels },
      { id: 'find', label: 'Find new', component: PlantFinder },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
    icon: Wallet,
    views: [
      { id: 'overview', label: 'Overview', component: FinanceOverviewPane },
      { id: 'cash', label: 'In and out', component: FinanceCash },
      { id: 'assets', label: 'Own and owe', component: FinanceAssets },
    ],
  },
  {
    id: 'gear',
    label: 'Gear',
    icon: Wrench,
    views: [
      { id: 'all', label: 'All', component: Gear },
      { id: 'projects', label: 'Projects', component: Projects },
    ],
  },
  {
    id: 'learning',
    label: 'Learning',
    icon: GraduationCap,
    views: [
      { id: 'paths', label: 'Paths', component: LearningPaths },
      { id: 'credentials', label: 'Credentials', component: Credentials },
    ],
  },
  {
    id: 'notes',
    label: 'Notes',
    icon: NotebookText,
    views: [{ id: 'all', label: 'All', component: Notes }],
  },
  {
    id: 'chat',
    label: 'Chat',
    icon: MessageCircle,
    views: [{ id: 'all', label: 'All', component: Chat }],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    views: [{ id: 'all', label: 'All', component: SettingsForm }],
  },
];
